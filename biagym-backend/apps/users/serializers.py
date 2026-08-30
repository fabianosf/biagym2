from django.utils import timezone
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from .models import AccessCode

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'name',
            'role', 'status', 'avatar_url', 'phone', 'birth_date',
            'weight', 'height', 'fitness_goal',
            'current_streak', 'longest_streak',
            'has_seen_onboarding', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'role', 'current_streak', 'longest_streak', 'created_at', 'updated_at']

    def get_name(self, obj):
        return obj.get_full_name()


class UserCreateSerializer(serializers.ModelSerializer):
    name = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)
    access_code = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = [
            'email', 'name', 'password', 'password_confirm',
            'access_code', 'phone', 'birth_date',
        ]

    def validate_access_code(self, value):
        try:
            code_obj = AccessCode.objects.select_related('user').get(code=value)
            if code_obj.is_used:
                raise serializers.ValidationError("Este código já foi utilizado.")
            if code_obj.user:
                raise serializers.ValidationError("Este código já está vinculado a um usuário.")
            # Check expiry
            if code_obj.expires_at and code_obj.expires_at < timezone.now():
                raise serializers.ValidationError("Este código de acesso expirou.")
            return value
        except AccessCode.DoesNotExist:
            raise serializers.ValidationError("Código de acesso inválido.")

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({"password": "As senhas não conferem."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        access_code_value = validated_data.pop('access_code')
        name = validated_data.pop('name')

        # Split name into first/last
        parts = name.split(' ', 1)
        validated_data['first_name'] = parts[0]
        validated_data['last_name'] = parts[1] if len(parts) > 1 else ''

        # Create user using our custom manager
        user = User.objects.create_user(**validated_data)

        # Link AccessCode object → user, and also store code on user for fast lookup
        code_obj = AccessCode.objects.get(code=access_code_value)
        code_obj.user = user
        code_obj.is_used = True
        code_obj.used_at = timezone.now()
        code_obj.save()

        # Store the raw code string on the user so LoginSerializer can compare it
        user.access_code = access_code_value
        user.save(update_fields=['access_code'])

        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    name = serializers.CharField(required=False)

    class Meta:
        model = User
        fields = [
            'first_name', 'last_name', 'name',
            'avatar_url', 'phone', 'birth_date',
            'weight', 'height', 'fitness_goal',
            'has_seen_onboarding',
        ]

    def update(self, instance, validated_data):
        if 'name' in validated_data:
            name = validated_data.pop('name')
            parts = name.split(' ', 1)
            validated_data['first_name'] = parts[0]
            validated_data['last_name'] = parts[1] if len(parts) > 1 else ''
        return super().update(instance, validated_data)


class AccessCodeSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    user_email = serializers.SerializerMethodField()

    class Meta:
        model = AccessCode
        fields = [
            'id', 'code', 'user', 'user_email', 'created_by',
            'created_by_name', 'is_used', 'expires_at',
            'created_at', 'used_at',
        ]
        read_only_fields = ['id', 'code', 'created_at', 'used_at']

    def get_created_by_name(self, obj):
        return obj.created_by.get_full_name() if obj.created_by else None

    def get_user_email(self, obj):
        return obj.user.email if obj.user else None


class AccessCodeGenerateSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=100, default=1)
    # Accept either an ISO datetime or number of days
    expires_at = serializers.DateTimeField(required=False, allow_null=True)
    expires_days = serializers.IntegerField(min_value=1, max_value=365, required=False, allow_null=True)

    def create(self, validated_data):
        import random
        import string
        from datetime import timedelta

        quantity = validated_data['quantity']
        created_by = self.context['request'].user

        # Resolve expiry: explicit datetime takes priority, else days
        expires_at = validated_data.get('expires_at')
        if not expires_at:
            days = validated_data.get('expires_days')
            if days:
                expires_at = timezone.now() + timedelta(days=days)

        codes = []
        for _ in range(quantity):
            # Generate unique 8-char code
            while True:
                code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
                if not AccessCode.objects.filter(code=code).exists():
                    break
            code_obj = AccessCode.objects.create(
                code=code,
                created_by=created_by,
                expires_at=expires_at,
            )
            codes.append(code_obj)

        return codes


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    access_code = serializers.CharField(required=True)

    def validate(self, attrs):
        email = attrs.get('email')
        access_code = (attrs.get('access_code') or '').strip().upper()

        try:
            user = User.objects.get(email__iexact=email)

            if user.status != User.Status.ACTIVE:
                if user.status == User.Status.PENDING:
                    raise serializers.ValidationError(
                        "Sua conta ainda não foi ativada. Peça ao seu treinador para liberar o acesso."
                    )
                elif user.status == User.Status.BLOCKED:
                    raise serializers.ValidationError(
                        "Sua conta está bloqueada. Fale com seu treinador."
                    )
                raise serializers.ValidationError(
                    "Sua conta não está ativa. Fale com seu treinador."
                )

            stored = (user.access_code or '').strip().upper()
            if stored != access_code:
                raise serializers.ValidationError("Código de acesso inválido.")

            attrs['user'] = user
            attrs['access_code'] = access_code
            return attrs

        except User.DoesNotExist:
            raise serializers.ValidationError(
                "E-mail ou código de acesso inválidos. Verifique os dados ou fale com seu treinador."
            )
