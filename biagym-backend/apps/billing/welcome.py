"""Transactional first access. Password links are generated only when sending email."""
import re
from datetime import timedelta

import requests
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from django.utils.crypto import salted_hmac

from apps.assignments.models import StudentAssignment
from apps.programs.models import Program
from .access import valid_invoices
from .models import Welcome, WhatsAppOptIn


def whatsapp_available():
    return settings.HUBLA_ENABLED and not settings.HUBLA_SANDBOX and settings.WHATSAPP_ENABLED


def normalize_phone(value):
    if not isinstance(value, str) or not re.fullmatch(r'[+0-9 ().-]{10,30}', value):
        return ''
    digits = re.sub('[^0-9]', '', value)
    if len(digits) in (10, 11):
        digits = '55' + digits
    return digits if re.fullmatch(r'55[1-9][0-9][2-9][0-9]{7,8}', digits) else ''


def fingerprint(email, phone):
    return salted_hmac('welcome-v1', email.strip().lower() + ':' + phone,
                       algorithm='sha256').hexdigest()


def onboard(user, phone=None, invite=None):
    # Caller holds the student row lock and an atomic transaction.
    if not user.is_active or user.status == 'blocked':
        return
    if user.status == 'pending' and user.must_set_password:
        user.status = 'active'
        user.save(update_fields=['status'])
    if user.status != 'active':
        return
    for program in Program.objects.filter(pk__in=settings.HUBLA_PROGRAM_IDS, is_active=True):
        StudentAssignment.objects.get_or_create(user=user, program=program,
                                                defaults={'notes': 'Cortesia' if invite else 'Hubla'})
    now = timezone.now()
    scope = f'invite-{invite.pk}' if invite else f'purchase-{settings.HUBLA_SANDBOX}-{user.pk}'
    defaults = dict(user=user, sandbox=settings.HUBLA_SANDBOX, next_try=now, invite=invite)
    email, created = Welcome.objects.get_or_create(key=scope+'-email', defaults={**defaults, 'channel':'email'})
    if not created and email.status in ('canceled', 'failed') and user.must_set_password:
        Welcome.objects.filter(pk=email.pk).update(status='queued', attempts=0, next_try=now)
    number = normalize_phone(phone)
    if invite or not created or not number or not whatsapp_available():
        return
    consent = WhatsAppOptIn.objects.select_for_update().filter(
        fingerprint=fingerprint(user.email, number), accepted_at__gte=now-timedelta(hours=24),
        used_at=None).first()
    if consent:
        consent.used_at = now
        consent.save(update_fields=['used_at'])
        Welcome.objects.create(**defaults, key=scope+'-wa', channel='whatsapp', phone=number, consent=consent)


def email_welcome(job):
    user = job.user
    message = 'Sua cortesia está disponível.' if job.invite_id else 'Pagamento confirmado.'
    origin = settings.WEB_ORIGIN
    if user.must_set_password:
        url = f'{origin}/aluno/recuperar#uid={user.pk}&token={default_token_generator.make_token(user)}'
        message += f' Crie sua senha em até 30 minutos.\n{url}\n\nSe o prazo acabar, peça outro link em {origin}/aluno/recuperar'
    else:
        message += f' Entre com a senha que você já usa.\n{origin}/aluno'
    message += f'\n\nPara instalar no Android ou iPhone, abra {origin}/instalar'
    if send_mail('Boas-vindas ao Mãe Atleta', message, settings.DEFAULT_FROM_EMAIL, [user.email]) != 1:
        raise RuntimeError('Email refused')


def whatsapp_welcome(job):
    # Approved static template only. Never include credentials, identifiers or a password reset link.
    url = f'https://graph.facebook.com/{settings.WHATSAPP_GRAPH_VERSION}/{settings.WHATSAPP_PHONE_ID}/messages'
    result = requests.post(url, timeout=(3, 8), allow_redirects=False,
        headers={'Authorization':'Bearer '+settings.WHATSAPP_TOKEN},
        json={'messaging_product':'whatsapp','to':job.phone,'type':'template',
              'template':{'name':settings.WHATSAPP_TEMPLATE,'language':{'code':'pt_BR'}}})
    if result.status_code != 200 or not result.json()['messages'][0]['id']:
        raise RuntimeError('Template refused')


def eligible(job):
    user = job.user
    if not settings.HUBLA_ENABLED or not user.is_active or user.status != 'active' or user.role != 'student':
        return False
    if job.invite_id:
        return not job.invite.revoked_at and job.invite.until > timezone.now()
    if job.channel == 'whatsapp' and not (whatsapp_available() and job.consent_id
            and job.consent.fingerprint == fingerprint(user.email, job.phone)
            and job.consent.accepted_at >= timezone.now()-timedelta(hours=24)):
        return False
    return valid_invoices().filter(subscription__user=user).exists()


def deliver(pk):
    now = timezone.now()
    with transaction.atomic():
        job = Welcome.objects.select_for_update().filter(
            pk=pk, sandbox=settings.HUBLA_SANDBOX, status__in=['queued','sending'], next_try__lte=now).first()
        if not job:
            return
        if not eligible(job):
            Welcome.objects.filter(pk=pk).update(status='canceled', phone='')
            return
        job.attempts += 1
        job.status = 'sending'
        job.next_try = now + timedelta(minutes=10)
        job.save(update_fields=['status','attempts','next_try'])
    # Do not hold database locks across an external request.
    claimed = Welcome.objects.filter(pk=pk, status='sending', attempts=job.attempts)
    try:
        (email_welcome if job.channel == 'email' else whatsapp_welcome)(job)
    except Exception:
        if job.attempts >= 4:
            claimed.update(status='failed', phone='')
        else:
            claimed.update(status='queued', next_try=now+timedelta(minutes=3**(job.attempts-1)))
    else:
        claimed.update(status='sent', phone='')
