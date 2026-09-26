from dj_rest_auth.serializers import LoginSerializer as DjRestAuthLoginSerializer
from rest_framework import serializers

from .models import User
from .serializers import assert_account_active


class StatusAwareLoginSerializer(DjRestAuthLoginSerializer):
    """dj-rest-auth login that also enforces User.status (not only is_active)."""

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
