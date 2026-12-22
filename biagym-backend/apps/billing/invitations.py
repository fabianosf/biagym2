from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.cache import never_cache
from rest_framework import serializers
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import api_view, authentication_classes, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.users.models import User
from apps.users.permissions import IsAdminUser
from apps.users.throttles import AuthAnonThrottle
from .models import Courtesy, Welcome, WhatsAppOptIn
from .welcome import fingerprint, normalize_phone, onboard, whatsapp_available


@api_view(['POST'])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([AuthAnonThrottle])
def opt_in(request):
    SessionAuthentication().enforce_csrf(request)
    if not whatsapp_available() or request.data.get('accepted') is not True:
        raise serializers.ValidationError('É necessário autorizar a mensagem de boas-vindas.')
    email = serializers.EmailField(max_length=254).run_validation(request.data.get('email'))
    number = normalize_phone(request.data.get('phone'))
    if not number:
        raise serializers.ValidationError('Informe seu WhatsApp brasileiro com DDD.')
    WhatsAppOptIn.objects.update_or_create(fingerprint=fingerprint(email, number),
        defaults={'accepted_at':timezone.now(), 'used_at':None})
    return Response(status=204)


@never_cache
@api_view(['GET','POST'])
@permission_classes([IsAdminUser])
@transaction.atomic
def invitations(request, pk):
    if not settings.HUBLA_ENABLED:
        return Response({'enabled': False})
    students = User.objects.filter(role='student')
    if request.method == 'POST':
        if request.COOKIES and not request.headers.get('Authorization'):
            SessionAuthentication().enforce_csrf(request)
        students = students.select_for_update()
    user = get_object_or_404(students, pk=pk)
    now = timezone.now()
    grants = user.courtesies.filter(sandbox=settings.HUBLA_SANDBOX, revoked_at=None, until__gt=now)
    jobs = Welcome.objects.filter(user=user, sandbox=settings.HUBLA_SANDBOX)
    if request.method == 'POST':
        action = request.data.get('action')
        if action == 'grant':
            if not user.is_active or user.status == 'blocked':
                raise serializers.ValidationError('Conta bloqueada.')
            if grants.exists():
                raise serializers.ValidationError('Já existe uma cortesia ativa.')
            days = serializers.IntegerField(min_value=1, max_value=365).run_validation(request.data.get('days'))
            grant = Courtesy.objects.create(student=user, actor=request.user, until=now+timedelta(days=days),
                                             sandbox=settings.HUBLA_SANDBOX)
            onboard(user, invite=grant)
        elif action == 'revoke':
            grants.update(revoked_by=request.user, revoked_at=now)
        elif action == 'retry':
            jobs.filter(channel='email',status='failed').update(status='queued', next_try=now, attempts=0)
        else:
            raise serializers.ValidationError('Ação inválida.')
    return Response({'enabled':True, 'until':grants.values_list('until',flat=True).first(),
                     'messages':list(jobs.order_by('-created_at').values('channel','status','created_at')[:5])})
