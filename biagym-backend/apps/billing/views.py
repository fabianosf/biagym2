from django.conf import settings
from django.db.models import Count, F, Sum, Q
from django.db.models.functions import Coalesce, ExtractMonth
from django.utils import timezone
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes, authentication_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.users.permissions import IsAdminUser, IsStudentUser
from .access import valid_invoices, courtesy
from .welcome import whatsapp_available
from .models import Invoice, WebhookReceipt


def config():
    return {'whatsapp': whatsapp_available(), 'enabled': settings.HUBLA_ENABLED, 'sandbox': settings.HUBLA_SANDBOX,
            'checkout': settings.HUBLA_CHECKOUT_URL if settings.HUBLA_ENABLED else '',
            'portal': settings.HUBLA_PORTAL_URL if settings.HUBLA_ENABLED else ''}


@never_cache
@api_view(['GET'])
@authentication_classes([])
@permission_classes([AllowAny])
def checkout(request):
    return Response(config())


def invoices():
    return Invoice.objects.filter(subscription__sandbox=settings.HUBLA_SANDBOX).annotate(
        date=Coalesce('paid_at', 'due_at', 'updated_at')).order_by('-date', '-id')


FIELDS = ('date', 'status', 'currency', 'amount_cents', 'paid_until', 'due_at')


@never_cache
@api_view(['GET'])
@permission_classes([IsStudentUser])
def membership(request):
    current = valid_invoices().filter(subscription__user=request.user).select_related(
        'subscription').order_by('-paid_until').first()
    grant = courtesy(request.user)
    history = invoices().filter(subscription__user=request.user)
    return Response({**config(), 'active': bool(current or grant), 'courtesy_until': grant.until if grant else None, 'paid_until': current.paid_until if current else None,
                     'auto_renew': current.subscription.auto_renew if current else False,
                     'invoices': list(history.values(*FIELDS))})


@never_cache
@api_view(['GET'])
@permission_classes([IsAdminUser])
def report(request):
    year = serializers.IntegerField(min_value=2000, max_value=2099).run_validation(
        request.query_params.get('year', timezone.localdate().year))
    page = serializers.IntegerField(min_value=1, max_value=1000000).run_validation(request.query_params.get('page', 1))
    rows = invoices().filter(date__year=year)
    email = request.query_params.get('email', '').strip()[:254]
    if email:
        rows = rows.filter(subscription__user__email__icontains=email)
    monthly = rows.order_by().annotate(month=ExtractMonth('date')).values(
        'month', 'currency', 'status').annotate(count=Count('pk'), total=Sum('amount_cents'),
        missing=Count('pk', filter=Q(amount_cents=None))).order_by('-month', 'currency', 'status')
    active = valid_invoices().values('subscription__user_id').distinct()
    overdue = rows.filter(Q(status__in=['expired','failed']) | Q(status='unpaid', due_at__lt=timezone.now()))
    overdue = overdue.exclude(subscription__user_id__in=active)
    return Response({**config(), 'count': rows.count(), 'monthly': list(monthly), 'active': active.count(),
                     'attention': overdue.values('subscription__user_id').distinct().count(),
                     'last_event': WebhookReceipt.objects.order_by('-received_at').values('kind','received_at').first(),
                     'invoices': list(rows.values(*FIELDS, email=F('subscription__user__email'))[(page-1)*25:page*25])})
