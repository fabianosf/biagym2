from io import BytesIO
from uuid import uuid4
from urllib.parse import urlsplit
from django.conf import settings
from django.db import transaction
from django.db.models import Count, Sum, Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import serializers as f
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from apps.users.permissions import IsAdminUser, IsStudentUser
from apps.users.models import User, AccessCode
from apps.users.jwt_cookies import clear_session_cookies
from apps.progress.models import WorkoutProgress, Favorite
from apps.notifications.models import Notification
from .access import HasCommercialAccess, student_workouts
from .models import (Entry, Photo, Ticket, Invoice, Content, Incident, WebhookReceipt, PushDevice,
                     AdminAudit, HabitCheck, WeeklyGoal, Measurement, WorkoutResume)


class JournalInput(f.Serializer):
    kind = f.ChoiceField(choices=['favorite','shopping','challenge','exercise','calendar'])
    content = f.IntegerField(required=False, min_value=1)
    workout = f.UUIDField(required=False)
    value = f.CharField(required=False, max_length=200)
    day = f.DateField(required=False)


@api_view(['GET','POST','DELETE'])
@permission_classes([IsAuthenticated, IsStudentUser, HasCommercialAccess])
def journal(request):
    rows = Entry.objects.filter(user=request.user)
    if request.method == 'DELETE':
        rows.filter(pk=f.IntegerField(min_value=1).run_validation(request.query_params.get('id'))).delete()
    elif request.method == 'POST':
        form = JournalInput(data=request.data)
        form.is_valid(raise_exception=True)
        data = form.validated_data
        kind = data['kind']
        day = timezone.localdate()
        item = None
        value = data.get('value','')
        if kind == 'calendar':
            workout = student_workouts(request.user).filter(pk=data.get('workout')).first()
            if not workout or not data.get('day'):
                raise f.ValidationError('Informe o treino e a data.')
            day = data['day']
            key, label = f'{day}:{workout.pk}', workout.title
        elif kind == 'shopping':
            if not value:
                raise f.ValidationError('Informe um ingrediente.')
            key, label = value.casefold()[:160], value
        else:
            item = Content.visible().filter(pk=data.get('content'), kind='recipe' if kind=='favorite' else kind).first()
            if not item:
                raise f.ValidationError('Conteúdo indisponível.')
            key = str(item.pk) if kind=='favorite' else f'{item.pk}:{day}'
            label = item.title
        rows.update_or_create(user=request.user,kind=kind,key=key,
            defaults=dict(day=day,label=label,value=value,content=item))
    return Response(list(rows.values('id','kind','key','content_id','day','label','value')))


@api_view(['GET','POST','DELETE'])
@permission_classes([IsAuthenticated, IsStudentUser])
def photos(request, pk=None):
    from PIL import Image, ImageOps
    rows = Photo.objects.filter(user=request.user)
    if pk:
        photo = rows.filter(pk=pk).first()
        if not photo:
            return Response(status=404)
        if request.method == 'GET':
            return HttpResponse(bytes(photo.data),content_type='image/jpeg')
        if request.method != 'DELETE':
            return Response(status=405)
        photo.delete()
    elif request.method == 'POST':
        upload = request.FILES.get('file')
        if not upload or upload.size > 8*1024**2 or request.data.get('consent') != 'yes' or rows.count() >= 24:
            raise f.ValidationError('Confirme o uso de fotos. Limites de 8 MB e 24 imagens.')
        try:
            with Image.open(upload, formats=['JPEG','PNG','WEBP']) as im:
                if im.width*im.height > 25000000:
                    raise ValueError()
                im.thumbnail((1280,1280))
                out = BytesIO()
                ImageOps.exif_transpose(im).convert('RGB').save(out, format='JPEG',quality=82)
        except (OSError, ValueError, Image.DecompressionBombError):
            raise f.ValidationError('Imagem inválida.')
        Photo.objects.create(user=request.user,data=out.getvalue())
    return Response(list(rows.order_by('-created').values('id','created')))


@api_view(['GET','POST'])
@permission_classes([IsAuthenticated])
def tickets(request):
    admin = request.user.role == 'admin'
    rows = Ticket.objects.select_related('user').order_by('-id')
    if not admin:
        rows = rows.filter(user=request.user)
    if request.method == 'POST':
        message = f.CharField(max_length=1500).run_validation(request.data.get('message'))
        if admin:
            pk = f.IntegerField(min_value=1).run_validation(request.data.get('id'))
            if not rows.filter(pk=pk).update(answer=message):
                return Response(status=404)
            AdminAudit.objects.create(actor=request.user,action='support.reply',target=str(pk))
        else:
            Ticket.objects.create(user=request.user,question=message)
    fields = ['id','question','answer','created'] + (['user__email'] if admin else [])
    return Response(list(rows.values(*fields)[:200]))


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsStudentUser])
@transaction.atomic
def close_account(request):
    user = User.objects.select_for_update().get(pk=request.user.pk)
    password = f.CharField(max_length=128, trim_whitespace=False).run_validation(request.data.get('password'))
    if not user.check_password(password) or request.data.get('confirm') != 'EXCLUIR':
        raise f.ValidationError('Verifique a senha e a confirmação.')
    if user.commercial_subscriptions.filter(auto_renew=True, revoked_at=None).exists():
        raise f.ValidationError('Desative a renovação na Hubla antes de excluir. Em caso de divergência, abra um chamado.')
    for model in (Photo,Entry,Ticket,PushDevice,Measurement,WeeklyGoal,WorkoutProgress,Favorite,
                  Notification,HabitCheck,WorkoutResume,AccessCode):
        model.objects.filter(user=user).delete()
    from apps.assignments.models import StudentAssignment
    StudentAssignment.objects.filter(user=user).delete()
    from rest_framework_simplejwt.token_blacklist.models import OutstandingToken
    OutstandingToken.objects.filter(user=user).delete()
    user.groups.clear()
    user.set_unusable_password()
    user.is_active = False
    user.status = 'blocked'
    user.email = f'{uuid4().hex}@removed.invalid'
    user.first_name = user.last_name = ''
    user.access_code = user.phone = user.birth_date = user.avatar_url = None
    user.weight = user.height = user.fitness_goal = user.last_login = None
    user.current_streak = user.longest_streak = 0
    user.save()
    return clear_session_cookies(Response({'detail':'Conta encerrada.'}))


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def finance(request):
    year = f.IntegerField(min_value=2000,max_value=2099).run_validation(request.query_params.get('year',timezone.localdate().year))
    from django.db.models.functions import Coalesce, ExtractMonth
    rows = Invoice.objects.annotate(date=Coalesce('paid_at','updated_at')).filter(date__year=year)
    query = request.query_params.get('email','').strip()[:254]
    if query:
        rows = rows.filter(subscription__user__email__icontains=query)
    rows = rows.order_by('-date','-id')
    if request.query_params.get('export') == 'xlsx':
        from openpyxl import Workbook
        doc = Workbook(write_only=True)
        ws = doc.create_sheet('Faturas')
        ws.append(['Data','Aluna','Status','Moeda','Valor'])
        for row in rows.select_related('subscription__user').iterator():
            email = row.subscription.user.email
            ws.append([timezone.localtime(row.date).date(), "'"+email if email.startswith(('=','+','-','@')) else email,
                       row.status, row.currency if row.currency.isalpha() else '', row.amount_cents/100 if row.amount_cents is not None else None])
        out = BytesIO()
        doc.save(out)
        return HttpResponse(out.getvalue(),content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                            headers={'Content-Disposition':f'attachment; filename="faturas-{year}.xlsx"'})
    monthly = rows.order_by().annotate(month=ExtractMonth('date')).values('month','currency','status').annotate(
        count=Count('pk'), total=Sum('amount_cents'), missing=Count('pk',filter=Q(amount_cents=None))).order_by('month')
    page = f.IntegerField(min_value=1,max_value=1000000).run_validation(request.query_params.get('page',1))
    return Response({'year':year,'monthly':list(monthly),'count':rows.count(),
        'invoices':list(rows.values('date','subscription__user__email','status','currency','amount_cents')[(page-1)*25:page*25]),
        'hooks': list(WebhookReceipt.objects.order_by('-received_at').values('kind','received_at')[:20]),
        'errors':list(Incident.objects.order_by('-created').values('created','area','code')[:20])})


@api_view(['POST','DELETE'])
@permission_classes([IsAuthenticated, IsStudentUser])
def push(request):
    if request.method=='DELETE':
        PushDevice.objects.filter(user=request.user).delete()
        return Response(status=204)
    endpoint = f.URLField(max_length=2048).run_validation(request.data.get('endpoint'))
    url = urlsplit(endpoint)
    if url.scheme!='https' or url.netloc not in ('fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com') or not url.path.startswith('/'):
        raise f.ValidationError('Serviço de notificações não suportado.')
    keys = f.DictField(child=f.RegexField(r'^[\w-]{12,150}$')).run_validation(request.data.get('keys'))
    if set(keys) != {'auth','p256dh'}:
        raise f.ValidationError('Chaves inválidas.')
    PushDevice.objects.update_or_create(endpoint=endpoint,defaults={'user':request.user,'keys':keys,'pending_since':None})
    return Response(status=204)


EDITOR_KINDS = {'Treinadora': ['exercise','challenge','habit','education'],
                'Nutricionista': ['recipe','nutrition']}


@api_view(['GET','POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def team(request):
    from django.contrib.auth.models import Group
    users = User.objects.filter(role='student',is_active=True,status='active')
    if request.method=='POST':
        email = f.EmailField().run_validation(request.data.get('email'))
        role = f.ChoiceField(choices=[*EDITOR_KINDS,'Remover']).run_validation(request.data.get('role'))
        matches = list(users.filter(email__iexact=email)[:2])
        if len(matches)!=1:
            raise f.ValidationError('Use o e-mail de uma conta ativa da área da aluna.')
        member = matches[0]
        with transaction.atomic():
            member.groups.remove(*member.groups.filter(name__in=EDITOR_KINDS))
            if role!='Remover':
                member.groups.add(Group.objects.get_or_create(name=role)[0])
            AdminAudit.objects.create(actor=request.user,action='team.'+role,target=str(member.pk))
    return Response(list(users.filter(groups__name__in=EDITOR_KINDS).values('email','groups__name')))


@api_view(['GET','POST','DELETE'])
@permission_classes([IsAuthenticated, IsStudentUser])
def editorial(request):
    from .views import ContentSerializer
    roles = request.user.groups.filter(name__in=EDITOR_KINDS).values_list('name',flat=True)
    kinds = [kind for role in roles for kind in EDITOR_KINDS[role]]
    rows = Content.objects.filter(kind__in=kinds)
    if request.method!='GET':
        if not kinds or request.user.status!='active':
            return Response(status=403)
        pk = request.query_params.get('id')
        item = rows.filter(pk=f.IntegerField(min_value=1).run_validation(pk)).first() if pk else None
        if pk and not item:
            return Response(status=404)
        if request.method=='DELETE':
            if not item:
                return Response(status=400)
            item.delete()
            action='delete'
        else:
            form=ContentSerializer(item,data=request.data,partial=bool(item))
            form.is_valid(raise_exception=True)
            if form.validated_data.get('kind',getattr(item,'kind',None)) not in kinds:
                return Response(status=403)
            if any(k in form.validated_data for k in ('video_url','image','workout')):
                raise f.ValidationError('A vinculação de mídia e treinos é feita pela administradora.')
            pk = form.save().pk
            action='write'
        AdminAudit.objects.create(actor=request.user,action='editor.'+action,target=str(pk))
    return Response({'kinds':kinds,'items':ContentSerializer(rows,many=True).data})
