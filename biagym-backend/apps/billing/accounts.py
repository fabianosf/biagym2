import logging
from django.conf import settings
from django.core.mail import send_mail
from django.contrib.auth.tokens import default_token_generator
from rest_framework import serializers
from apps.users.models import User


def send_password_link(user):
    if not user.is_active or user.status != User.Status.ACTIVE:
        return
    link = f'{settings.WEB_ORIGIN}/aluno/recuperar#uid={user.pk}&token={default_token_generator.make_token(user)}'
    try:
        send_mail('Mãe Atleta • Primeiro acesso',
                  f'Pagamento confirmado. Crie sua senha em até 30 minutos.\n{link}\n'
                  'Se o prazo acabar, use Esqueci minha senha no aplicativo.',
                  settings.DEFAULT_FROM_EMAIL, [user.email])
    except Exception:
        logging.getLogger(__name__).error('Falha no e-mail de primeiro acesso. Use a recuperação de senha.')


def get_or_create_student(email, name):
    matches = list(User.objects.select_for_update().filter(email__iexact=email)[:2])
    if len(matches) > 1 or (matches and matches[0].role != User.Role.STUDENT):
        raise serializers.ValidationError('Conta não elegível. Confira o cadastro.')
    if matches:
        return matches[0], False
    user, created = User.objects.get_or_create(email=email, defaults={
        'role': User.Role.STUDENT, 'first_name': name[:150], 'must_set_password': True,
        'status': User.Status.ACTIVE, 'is_active': True,
    })
    if user.role != User.Role.STUDENT:
        raise serializers.ValidationError('Conta não elegível.')
    if created:
        user.set_unusable_password()
        user.save(update_fields=['password'])
    return user, created
