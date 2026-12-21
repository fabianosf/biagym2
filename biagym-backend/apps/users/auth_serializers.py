from dj_rest_auth.serializers import LoginSerializer as DjRestAuthLoginSerializer
from rest_framework import serializers

from .models import User
from .serializers import assert_account_active


class StatusAwareLoginSerializer(DjRestAuthLoginSerializer):
    """dj-rest-auth login that also enforces User.status (not only is_active)."""

    password = serializers.CharField(trim_whitespace=False, write_only=True)

    def validate_email(self, value):
        # Preserve exact matches if legacy accounts differ only by case.
        matches = User.objects.filter(email__iexact=value).values_list('email', flat=True)[:2]
        return matches[0] if len(matches) == 1 else value

    def get_auth_user(self, username, email, password):
        user = super().get_auth_user(username, email, password)
        if user is None:
            raise serializers.ValidationError(
                'E-mail ou senha inválidos. Confira os dados ou use “Esqueci minha senha”.'
            )
        return user

    def validate(self, attrs):
        attrs = super().validate(attrs)
        user = attrs['user']
        try:
            assert_account_active(user)
        except serializers.ValidationError as exc:
            raise serializers.ValidationError(exc.detail)
        if (
            user.role == User.Role.STUDENT
            and getattr(user, 'must_set_password', False)
        ):
            raise serializers.ValidationError(
                'Crie sua senha com o código do treinador.'
            )
        return attrs
