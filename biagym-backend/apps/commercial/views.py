from datetime import timedelta
from django.conf import settings
from django.db import transaction
from django.db.models import Count, OuterRef, Subquery, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.decorators import api_view, permission_classes, throttle_classes, authentication_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from apps.users.models import User
from apps.users.permissions import IsAdminUser, IsStudentUser
from apps.users.throttles import AuthAnonThrottle
from apps.progress.models import WorkoutProgress
from apps.notifications.models import Notification
from .access import HasCommercialAccess, access_invoice, eligible_invoices, has_access
from .accounts import EmailRequest, ResetRequest, find_student, get_or_create_student, send_password_link
from .models import Content, HabitCheck, Measurement, WeeklyGoal, Subscription, Invoice, AdminAudit


def _checkout():
    url = settings.HUBLA_CHECKOUT_URL
    return url if url.startswith('https://') else ''


@api_view(['GET'])
@permission_classes([AllowAny])
@authentication_classes([])
def public_config(request):
    return Response({'vapid':settings.VAPID_PUBLIC_KEY if settings.VAPID_PRIVATE_KEY and settings.VAPID_CONTACT else '', 'contact':settings.PRIVACY_CONTACT,'commercial_mode': settings.COMMERCIAL_MODE, 'checkout_url': _checkout()})


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsStudentUser])
def membership(request):
    invoice = access_invoice(request.user)
    sub = invoice.subscription if invoice else request.user.commercial_subscriptions.order_by('-updated_at').first()
    return Response({
        'commercial_mode': settings.COMMERCIAL_MODE,
        'has_access': has_access(request.user),
        'paid_until': invoice.paid_until if invoice else None,
        'auto_renew': sub.auto_renew if sub else None,
        'checkout_url': _checkout(),
        'status': 'active' if invoice else 'inactive',
    })


@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([])
@throttle_classes([AuthAnonThrottle])
def register(request):
    if not settings.COMMERCIAL_MODE:
        raise PermissionDenied('Cadastro aberto indisponível.')
    data = EmailRequest(data=request.data)
    data.is_valid(raise_exception=True)
    if not settings.PUBLIC_APP_URL:
        return Response({'detail': 'Confirmação de e-mail ainda não configurada.'}, status=503)
    try:
        with transaction.atomic():
            user, _ = get_or_create_student(data.validated_data['email'], data.validated_data.get('name', ''))
        send_password_link(user)
    except serializers.ValidationError:
        pass  # Do not disclose whether this address belongs to an administrator.
    return Response({'detail': 'Se o e-mail puder receber acesso, enviaremos um link.'})


@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([])
@throttle_classes([AuthAnonThrottle])
def recover(request):
    data = EmailRequest(data=request.data)
    data.is_valid(raise_exception=True)
    if not settings.PUBLIC_APP_URL:
        return Response({'detail': 'Recuperação por e-mail ainda não configurada.'}, status=503)
    try:
        user = find_student(data.validated_data['email'])
        if user:
            send_password_link(user)
    except serializers.ValidationError:
        pass
    return Response({'detail': 'Se houver uma conta elegível, enviaremos um link.'})


@api_view(['POST'])
@permission_classes([AllowAny])
@authentication_classes([])
@throttle_classes([AuthAnonThrottle])
def reset(request):
    data = ResetRequest(data=request.data)
    data.is_valid(raise_exception=True)
    data.save()
    return Response({'detail': 'Senha definida. Entre com seu e-mail e nova senha.'})


class ContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Content
        fields = ['id', 'kind', 'title', 'body', 'video_url', 'published', 'updated_at', 'image', 'category', 'ingredients', 'steps', 'minutes', 'servings', 'target', 'publish_at', 'expires_at', 'sets', 'reps', 'rest', 'workout']
        read_only_fields = ['id', 'updated_at']

    def validate(self, attrs):
        start, end = [attrs.get(k, getattr(self.instance, k, None)) for k in ('publish_at','expires_at')]
        if start and end and end <= start:
            raise serializers.ValidationError('O encerramento deve ocorrer depois da publicação.')
        return attrs

    def validate_image(self, value):
        return self.validate_video_url(value)

    def validate_video_url(self, value):
        if value and not (value.startswith('https://') or (settings.DEBUG and value.startswith(('http://localhost:', 'http://127.0.0.1:')))):
            raise serializers.ValidationError('Use URL HTTPS para o vídeo.')
        return value


class ContentViewSet(viewsets.ModelViewSet):
    serializer_class = ContentSerializer
    pagination_class = None

    def get_permissions(self):
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [IsAuthenticated(), HasCommercialAccess()]
        return [IsAuthenticated(), IsAdminUser()]

    def perform_create(self, serializer):
        with transaction.atomic():
            row = serializer.save()
            AdminAudit.objects.create(actor=self.request.user, action="content.create", target=str(row.pk))

    def perform_update(self, serializer):
        with transaction.atomic():
            row = serializer.save()
            AdminAudit.objects.create(actor=self.request.user, action="content.update", target=str(row.pk))

    def perform_destroy(self, instance):
        with transaction.atomic():
            AdminAudit.objects.create(actor=self.request.user, action="content.delete", target=str(instance.pk))
            instance.delete()

    def get_queryset(self):
        qs = Content.objects.all()
        if self.request.user.role != User.Role.ADMIN:
            qs = Content.visible()
        return qs


class MeasurementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Measurement
        fields = ['id', 'day', 'weight_kg', 'waist_cm', 'hip_cm']
        read_only_fields = ['id']
        validators = []

    def validate(self, attrs):
        if attrs.get('day', timezone.localdate()) > timezone.localdate():
            raise serializers.ValidationError('Use uma data de hoje ou anterior.')
        if not any(
            attrs.get(field, getattr(self.instance, field, None)) is not None
            for field in ('weight_kg', 'waist_cm', 'hip_cm')
        ):
            raise serializers.ValidationError('Informe pelo menos uma medida.')
        return attrs


class HabitRequest(serializers.Serializer):
    habit = serializers.IntegerField(min_value=1)
    checked = serializers.BooleanField()


class GoalRequest(serializers.Serializer):
    sessions = serializers.IntegerField(min_value=1, max_value=21)


@api_view(['GET', 'POST', 'PATCH', 'DELETE'])
@permission_classes([IsAuthenticated, IsStudentUser, HasCommercialAccess])
def wellness(request):
    user = request.user
    today = timezone.localdate()
    if request.method == 'POST':
        kind = request.data.get('kind')
        if kind == 'habit':
            data = HabitRequest(data=request.data)
            data.is_valid(raise_exception=True)
            habit = Content.visible().filter(id=data.validated_data['habit'], kind=Content.Kind.HABIT, published=True).first()
            if not habit:
                raise serializers.ValidationError('Hábito indisponível.')
            if data.validated_data['checked']:
                HabitCheck.objects.get_or_create(user=user, habit=habit, day=today)
            else:
                HabitCheck.objects.filter(user=user, habit=habit, day=today).delete()
        elif kind == 'measurement':
            data = MeasurementSerializer(data={**request.data, 'day': request.data.get('day', today)})
            data.is_valid(raise_exception=True)
            fields = dict(data.validated_data)
            day = fields.pop('day')
            Measurement.objects.update_or_create(user=user, day=day, defaults=fields)
        elif kind == 'goal':
            data = GoalRequest(data=request.data)
            data.is_valid(raise_exception=True)
            WeeklyGoal.objects.update_or_create(user=user, defaults=data.validated_data)
        else:
            raise serializers.ValidationError('Operação inválida.')
    elif request.method == 'PATCH':
        pk = serializers.IntegerField(min_value=1).run_validation(request.query_params.get('measurement'))
        measurement = get_object_or_404(Measurement, user=user, pk=pk)
        if 'day' in request.data:
            raise serializers.ValidationError('A data da medida não pode ser alterada.')
        data = MeasurementSerializer(measurement, data=request.data, partial=True)
        data.is_valid(raise_exception=True)
        data.save()
    elif request.method == 'DELETE':
        pk = serializers.IntegerField(min_value=1).run_validation(request.query_params.get('measurement'))
        Measurement.objects.filter(user=user, pk=pk).delete()

    week_start = today - timedelta(days=today.weekday())
    sessions = WorkoutProgress.objects.filter(user=user, completed_at__date__gte=week_start,
                                             completed_at__date__lte=today).count()
    goal = WeeklyGoal.objects.filter(user=user).values_list('sessions', flat=True).first()
    return Response({
        'day': today, 'week_start': week_start, 'sessions': sessions, 'goal': goal,
        'weekly_percent': min(100, round(sessions * 100 / goal)) if goal else None,
        'habit_history': list(HabitCheck.objects.filter(user=user, day__gte=today-timedelta(days=365)).values('day','habit__title').order_by('-day')),
        'checked_habits': list(HabitCheck.objects.filter(user=user, day=today).values_list('habit_id', flat=True)),
        'measurements': MeasurementSerializer(Measurement.objects.filter(user=user)[:365], many=True).data,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def subscribers(request):
    users = User.objects.filter(role=User.Role.STUDENT)
    paid = eligible_invoices().filter(subscription__user_id=OuterRef('pk')).order_by('-paid_until')
    subscriptions = Subscription.objects.filter(user_id=OuterRef('pk')).order_by('-updated_at', '-id')
    invoices = Invoice.objects.filter(subscription__user_id=OuterRef('pk')).order_by('-updated_at', '-id')
    active_count = users.filter(id__in=eligible_invoices().values('subscription__user_id'),
                                status=User.Status.ACTIVE, is_active=True).count()
    total = users.count()
    users = users.annotate(paid_until=Subquery(paid.values('paid_until')[:1]),
                           renewal=Subquery(subscriptions.values('auto_renew')[:1]),
                           payment=Subquery(invoices.values('status')[:1]))
    search = request.query_params.get('search', '').strip()[:200]
    if search:
        users = users.filter(Q(email__icontains=search) | Q(first_name__icontains=search) | Q(last_name__icontains=search))
    state = request.query_params.get('access')
    if state == 'active':
        users = users.filter(paid_until__isnull=False, status=User.Status.ACTIVE, is_active=True)
    elif state == 'inactive':
        users = users.exclude(paid_until__isnull=False, status=User.Status.ACTIVE, is_active=True)
    try:
        page = max(1, int(request.query_params.get('page', 1)))
    except ValueError:
        raise serializers.ValidationError('Página inválida.')
    size = 25
    filtered = users.count()
    page = min(page, max(1, (filtered + size - 1) // size))
    data = [{'id': str(user.pk), 'name': user.get_full_name(), 'email': user.email,
             'account_status': user.status, 'paid_until': user.paid_until,
             'auto_renew': user.renewal, 'payment_status': user.payment or 'none',
             'has_paid_access': bool(user.paid_until and user.status == User.Status.ACTIVE and user.is_active)}
            for user in users.order_by('-created_at', 'pk')[(page-1)*size:page*size]]
    week = timezone.now() - timedelta(days=7)
    activity = WorkoutProgress.objects.filter(completed_at__gte=week, user__role=User.Role.STUDENT)
    return Response({'total': total, 'active': active_count, 'shown': len(data),
                     'filtered': filtered, 'page': page, 'page_size': size,
                     'workout_sessions_7d': activity.count(),
                     'engaged_7d': activity.values('user_id').distinct().count(), 'subscribers': data})


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsStudentUser])
def privacy_export(request):
    user = request.user
    from .models import Entry, Ticket, Photo
    return Response({
        'journal': list(Entry.objects.filter(user=user).values('kind','day','label','value')),
        'tickets': list(Ticket.objects.filter(user=user).values('question','answer','created')),
        'photos': list(Photo.objects.filter(user=user).values('id','created')),
        'profile': {'id': str(user.pk), 'email': user.email, 'first_name': user.first_name,
                    'last_name': user.last_name, 'status': user.status},
        'workouts': list(WorkoutProgress.objects.filter(user=user).values(
            'workout_id', 'duration_seconds', 'completed_at')),
        'measurements': MeasurementSerializer(Measurement.objects.filter(user=user), many=True).data,
        'habits': list(HabitCheck.objects.filter(user=user).values('habit__title', 'day')),
        'goal': WeeklyGoal.objects.filter(user=user).values_list('sessions', flat=True).first(),
        'invoices': list(Invoice.objects.filter(subscription__user=user).values('status', 'paid_at', 'paid_until')),
    })


class BroadcastRequest(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    message = serializers.CharField(max_length=2500)


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def broadcast(request):
    data = BroadcastRequest(data=request.data)
    data.is_valid(raise_exception=True)
    users = User.objects.filter(role=User.Role.STUDENT, is_active=True, status=User.Status.ACTIVE)
    if settings.COMMERCIAL_MODE:
        users = users.filter(id__in=eligible_invoices().values('subscription__user_id'))
    rows = [Notification(user=u, type=Notification.Type.SYSTEM, **data.validated_data) for u in users.iterator()]
    with transaction.atomic():
        Notification.objects.bulk_create(rows, batch_size=500)
        AdminAudit.objects.create(actor=request.user, action='notification.broadcast', target=str(len(rows)))
        if settings.VAPID_PRIVATE_KEY and settings.VAPID_CONTACT:
            from .models import PushDevice
            PushDevice.objects.filter(user__in=users).update(pending_since=timezone.now())
    return Response({'sent': len(rows)})
