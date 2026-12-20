import logging
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from apps.users.models import User, AccessCode
from apps.users.serializers import student_password_errors

logger = logging.getLogger(__name__)


def find_student(email):
    # Do not link an ambiguous email or an administrator to ecommerce events.
    matches = list(User.objects.filter(email__iexact=email)[:2])
    if len(matches) > 1 or (matches and matches[0].role != User.Role.STUDENT):
        raise serializers.ValidationError('Conta não elegível para este fluxo.')
    return matches[0] if matches else None


def send_password_link(user):
    if not settings.PUBLIC_APP_URL or not user.is_active or user.status == User.Status.BLOCKED:
        return
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    url = f'{settings.PUBLIC_APP_URL.rstrip("/")}/aluno/redefinir?uid={uid}&token={token}'
    try:
        send_mail('Mãe Atleta | Defina sua senha',
                  f'Use este link para confirmar seu e-mail e definir uma nova senha: {url}\n'
                  'Se você não solicitou, ignore esta mensagem.',
                  settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
    except Exception:
        # A compra continua registrada; a aluna pode pedir um novo link.
        logger.error('Falha no envio de confirmação/recuperação de senha Mãe Atleta.')


def get_or_create_student(email, name=''):
    user = find_student(email)
    if user:
        return user, False
    # No usable password until ownership of the purchase email is proven.
    user, created = User.objects.get_or_create(email=email.lower(), defaults={
        'role': User.Role.STUDENT, 'status': User.Status.PENDING,
        'first_name': name[:150], 'is_active': True, 'must_set_password': True,
    })
    if created:
        user.set_unusable_password()
        user.save(update_fields=['password'])
    elif user.role != User.Role.STUDENT:
        raise serializers.ValidationError('Conta não elegível.')
    return user, created


class EmailRequest(serializers.Serializer):
    email = serializers.EmailField(max_length=254)
    name = serializers.CharField(max_length=150, required=False, allow_blank=True)


class ResetRequest(serializers.Serializer):
    uid = serializers.CharField(max_length=100)
    token = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=128, trim_whitespace=False, write_only=True)

    @transaction.atomic
    def save(self, **kwargs):
        try:
            uid = urlsafe_base64_decode(self.validated_data['uid']).decode()
            user = User.objects.select_for_update().get(pk=uid, role=User.Role.STUDENT)
        except (ValueError, OverflowError, UnicodeError, User.DoesNotExist, DjangoValidationError):
            raise serializers.ValidationError('Link inválido ou expirado.')
        if not user.is_active or user.status == User.Status.BLOCKED or not default_token_generator.check_token(user, self.validated_data['token']):
            raise serializers.ValidationError('Link inválido ou expirado.')
        password = self.validated_data['password']
        errors = student_password_errors(password)
        try:
            validate_password(password, user=user)
        except DjangoValidationError as exc:
            errors += exc.messages
        if errors:
            raise serializers.ValidationError({'password': errors})
        user.set_password(password)
        user.must_set_password = False
        user.status = User.Status.ACTIVE
        user.access_code = None
        user.save(update_fields=['password', 'must_set_password', 'status', 'access_code'])
        AccessCode.objects.filter(user=user).update(is_used=True, used_at=timezone.now())
        # Revoke all outstanding refresh tokens; short-lived access expires normally.
        from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken
        for token in OutstandingToken.objects.filter(user=user):
            BlacklistedToken.objects.get_or_create(token=token)
        return user
