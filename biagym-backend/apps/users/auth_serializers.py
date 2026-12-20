from dj_rest_auth.serializers import LoginSerializer as DjRestAuthLoginSerializer
from rest_framework import serializers
from django.contrib.auth import authenticate

from .models import User
from .serializers import assert_account_active


class StatusAwareLoginSerializer(DjRestAuthLoginSerializer):
    """dj-rest-auth login that also enforces User.status (not only is_active)."""

    otp = serializers.CharField(required=False, allow_blank=True, max_length=6)
    email = serializers.CharField(required=True)

    def validate(self, attrs):
        identifier = (attrs.get('email') or '').strip()
        password = attrs.get('password') or ''
        invalid = 'Login ou senha inválidos.'

        try:
            user = User.objects.get(email__iexact=identifier)
        except User.DoesNotExist:
            raise serializers.ValidationError(invalid)

        authenticated_user = authenticate(
            request=self.context.get('request'),
            username=user.email,
            password=password,
        )
        if authenticated_user is None:
            raise serializers.ValidationError(invalid)

        user = authenticated_user
        try:
            assert_account_active(user)
        except serializers.ValidationError as exc:
            raise serializers.ValidationError(exc.detail)
        if user.role != User.Role.ADMIN:
            raise serializers.ValidationError(
                'Esta área é exclusiva para administradores.'
            )
        if (
            user.role == User.Role.STUDENT
            and getattr(user, 'must_set_password', False)
        ):
            raise serializers.ValidationError(
                'Crie sua senha com o código do treinador.'
            )
        from django.conf import settings
        if user.role == User.Role.ADMIN and settings.ADMIN_TOTP_KEYS:
            from apps.commercial.models import OtpUse
            from django.db import transaction
            import pyotp, time
            secret = settings.ADMIN_TOTP_KEYS.get(user.email.lower())
            step = int(time.time()) // 30
            code = attrs.get('otp', '')
            if not secret or not code.isascii() or not pyotp.TOTP(secret).verify(code, for_time=step*30):
                raise serializers.ValidationError({'otp':'Informe o código atual do autenticador.'})
            with transaction.atomic():
                used, _ = OtpUse.objects.select_for_update().get_or_create(user=user)
                if used.step >= step:
                    raise serializers.ValidationError({'otp':'Aguarde o próximo código.'})
                used.step = step
                used.save()
        attrs['user'] = user
        return attrs
