import secrets
import string
from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from .models import AccessCode

User = get_user_model()


def student_password_errors(password):
    errors = []
    if len(password) < 10:
        errors.append('A senha precisa ter no mínimo 10 caracteres.')
    if not any(char.isupper() for char in password):
        errors.append('A senha precisa ter uma letra maiúscula.')
    if not any(char.islower() for char in password):
        errors.append('A senha precisa ter uma letra minúscula.')
    if not any(char.isdigit() for char in password):
        errors.append('A senha precisa ter um número.')
    return errors


def fresh_access_code():
    alphabet = string.ascii_uppercase + string.digits
    while True:
        code = ''.join(secrets.choice(alphabet) for _ in range(8))
        if AccessCode.objects.filter(code=code).exists():
            continue
        if User.objects.filter(access_code=code).exists():
            continue
        return code


def reject_expired_code(code):
    row = AccessCode.objects.filter(code=code).first()
    if row and row.expires_at and row.expires_at < timezone.now():
        raise serializers.ValidationError('Este código de acesso expirou.')


def assert_account_active(user):
    """Conta liberada para login com senha: status ACTIVE (+ is_active)."""
    if not user.is_active or user.status != User.Status.ACTIVE:
        if user.status == User.Status.PENDING:
            raise serializers.ValidationError(
                'Crie sua senha com o código do treinador antes de entrar.'
            )
        if user.status == User.Status.BLOCKED or not user.is_active:
            raise serializers.ValidationError(
                'Sua conta está bloqueada. Fale com seu treinador.'
            )
        raise serializers.ValidationError(
            'Sua conta não está ativa. Fale com seu treinador.'
        )


def assert_student_can_use_code(user):
    """Primeiro acesso / reset: PENDING ou ACTIVE, nunca bloqueada."""
    if user.status == User.Status.BLOCKED or not user.is_active:
        raise serializers.ValidationError(
            'Sua conta está bloqueada. Fale com seu treinador.'
        )
    if user.status not in (User.Status.PENDING, User.Status.ACTIVE):
        raise serializers.ValidationError(
            'Sua conta não está ativa. Fale com seu treinador.'
        )


def active_student_for_code(email, access_code):
    access_code = (access_code or '').strip().upper()
    try:
        user = User.objects.get(email__iexact=email)
    except User.DoesNotExist:
        raise serializers.ValidationError(
            'E-mail ou código de acesso inválidos. Verifique os dados ou fale com seu treinador.'
        )

    if user.role != User.Role.STUDENT:
        raise serializers.ValidationError(
            'E-mail ou código de acesso inválidos. Verifique os dados ou fale com seu treinador.'
        )

    assert_student_can_use_code(user)

    stored = (user.access_code or '').strip().upper()
    if not stored or stored != access_code:
        raise serializers.ValidationError('Código de acesso inválido.')

    reject_expired_code(access_code)
    return user, access_code


@transaction.atomic
def issue_student_code(user, created_by):
    if user.role != User.Role.STUDENT:
        raise serializers.ValidationError('Só uma aluna recebe código de acesso.')

    code = fresh_access_code()
    expires_at = timezone.now() + timedelta(days=30)
    try:
        access = user.access_code_obj
    except AccessCode.DoesNotExist:
        access = None

    if access is None:
        AccessCode.objects.create(
            code=code,
            user=user,
            created_by=created_by,
            # issued, not redeemed yet — redeemed when password is set
            is_used=False,
            used_at=None,
            expires_at=expires_at,
        )
    else:
        access.code = code
        access.created_by = created_by
        access.is_used = False
        access.used_at = None
        access.expires_at = expires_at
        access.save()

    user.access_code = code
    user.must_set_password = True
    user.save(update_fields=['access_code', 'must_set_password'])
    return code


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
        read_only_fields = ['id', 'email', 'status', 'role', 'current_streak', 'longest_streak', 'created_at', 'updated_at']

    def get_name(self, obj) -> str:
        return obj.get_full_name()


class UserCreateSerializer(serializers.ModelSerializer):
    name = serializers.CharField(write_only=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    password_confirm = serializers.CharField(write_only=True, required=False, allow_blank=True)
    access_code = serializers.CharField(write_only=True, required=False, allow_blank=True)
    issued_code = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'name', 'password', 'password_confirm',
            'access_code', 'issued_code', 'phone', 'birth_date',
        ]
        read_only_fields = ['id', 'issued_code']

    def get_issued_code(self, obj) -> str | None:
        return getattr(obj, '_issued_access_code', None)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Já existe uma conta com este e-mail.')
        return value

    def validate_access_code(self, value):
        value = (value or '').strip().upper()
        if not value:
            return ''
        try:
            code_obj = AccessCode.objects.select_related('user').get(code=value)
            if code_obj.is_used:
                raise serializers.ValidationError("Este código já foi utilizado.")
            if code_obj.user:
                raise serializers.ValidationError("Este código já está vinculado a um usuário.")
            if code_obj.expires_at and code_obj.expires_at < timezone.now():
                raise serializers.ValidationError("Este código de acesso expirou.")
            return value
        except AccessCode.DoesNotExist:
            raise serializers.ValidationError("Código de acesso inválido.")

    def validate(self, attrs):
        password = attrs.get('password') or ''
        confirm = attrs.get('password_confirm') or ''
        if password or confirm:
            if password != confirm:
                raise serializers.ValidationError({"password": "As senhas não conferem."})
            validate_password(password)
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop('password_confirm', None)
        access_code_value = (validated_data.pop('access_code', '') or '').strip().upper()
        password = validated_data.pop('password', None) or secrets.token_urlsafe(18)
        name = validated_data.pop('name')

        parts = name.split(' ', 1)
        validated_data['first_name'] = parts[0]
        validated_data['last_name'] = parts[1] if len(parts) > 1 else ''
        validated_data['role'] = User.Role.STUDENT
        validated_data['status'] = User.Status.PENDING
        validated_data['must_set_password'] = True
        validated_data['is_active'] = True

        request = self.context.get('request')
        created_by = request.user if request and request.user.is_authenticated else None
        expires_at = timezone.now() + timedelta(days=30)
        if not access_code_value:
            access_code_value = fresh_access_code()
            AccessCode.objects.create(
                code=access_code_value,
                created_by=created_by,
                expires_at=expires_at,
            )

        email = validated_data.pop('email')
        user = User.objects.create_user(email, password, **validated_data)

        code_obj = AccessCode.objects.select_for_update().get(code=access_code_value)
        if code_obj.user_id or code_obj.is_used:
            raise serializers.ValidationError({'access_code': 'Código indisponível.'})
        code_obj.user = user
        # Issued until the student sets a password (then redeemed / is_used=True)
        code_obj.is_used = False
        code_obj.used_at = None
        if not code_obj.expires_at:
            code_obj.expires_at = expires_at
        code_obj.save()

        user.access_code = access_code_value
        user._issued_access_code = access_code_value
        user.save(update_fields=['access_code'])

        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    name = serializers.CharField(required=False)

    class Meta:
        model = User
        fields = [
            'email', 'first_name', 'last_name', 'name',
            'avatar_url', 'phone', 'birth_date',
            'weight', 'height', 'fitness_goal',
            'has_seen_onboarding',
        ]
        extra_kwargs = {
            'email': {'required': False},
            'phone': {'allow_blank': True, 'allow_null': True, 'required': False},
            'birth_date': {'allow_null': True, 'required': False},
            'weight': {'allow_null': True, 'required': False},
            'height': {'allow_null': True, 'required': False},
            'fitness_goal': {'allow_blank': True, 'allow_null': True, 'required': False},
        }

    def get_fields(self):
        fields = super().get_fields()
        email = fields.get('email')
        request = self.context.get('request')
        if email is not None:
            # Students cannot change their login email (admin can still correct typos)
            if not request or getattr(request.user, 'role', None) != User.Role.ADMIN:
                email.read_only = True
            email.validators = [
                validator for validator in email.validators
                if validator.__class__.__name__ != 'UniqueValidator'
            ]
        return fields

    def to_internal_value(self, data):
        if hasattr(data, 'copy'):
            data = data.copy()
        else:
            data = dict(data)
        for key in ('phone', 'fitness_goal', 'birth_date', 'weight', 'height'):
            if data.get(key) == '':
                data[key] = None
        return super().to_internal_value(data)

    def validate_email(self, value):
        email = User.objects.normalize_email(value)
        taken = User.objects.filter(email__iexact=email)
        if self.instance is not None:
            taken = taken.exclude(pk=self.instance.pk)
        if taken.exists():
            raise serializers.ValidationError('Este e-mail já está em uso.')
        return email

    def validate_weight(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('O peso precisa ser maior que zero.')
        return value

    def validate_height(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('A altura precisa ser maior que zero.')
        return value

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

    def get_created_by_name(self, obj) -> str | None:
        return obj.created_by.get_full_name() if obj.created_by else None

    def get_user_email(self, obj) -> str | None:
        return obj.user.email if obj.user else None


class AccessCodeGenerateSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=100, default=1)
    # Accept either an ISO datetime or number of days
    expires_at = serializers.DateTimeField(required=False, allow_null=True)
    expires_days = serializers.IntegerField(min_value=1, max_value=365, required=False, allow_null=True)

    def create(self, validated_data):
        quantity = validated_data['quantity']
        created_by = self.context['request'].user

        # Resolve expiry: explicit datetime takes priority, else days (default 30)
        expires_at = validated_data.get('expires_at')
        if not expires_at:
            days = validated_data.get('expires_days') or 30
            expires_at = timezone.now() + timedelta(days=days)

        codes = []
        for _ in range(quantity):
            code = fresh_access_code()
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
        user, access_code = active_student_for_code(attrs.get('email'), attrs.get('access_code'))
        attrs['user'] = user
        attrs['access_code'] = access_code
        return attrs


class SetPasswordWithCodeSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    access_code = serializers.CharField(required=True)
    password = serializers.CharField(required=True, trim_whitespace=False)
    password_confirm = serializers.CharField(required=True, trim_whitespace=False)

    def validate(self, attrs):
        user, access_code = active_student_for_code(attrs.get('email'), attrs.get('access_code'))
        if not user.must_set_password:
            raise serializers.ValidationError(
                'Peça um código novo ao treinador para criar outra senha.'
            )

        password = attrs.get('password') or ''
        confirm = attrs.get('password_confirm') or ''
        errors = {}
        rule_errors = student_password_errors(password)
        if rule_errors:
            errors['password'] = rule_errors
        if password != confirm:
            errors['password_confirm'] = 'As senhas não conferem.'
        if errors:
            raise serializers.ValidationError(errors)

        attrs['user'] = user
        attrs['access_code'] = access_code
        attrs['password'] = password
        return attrs

    @transaction.atomic
    def save(self):
        user = User.objects.select_for_update().get(pk=self.validated_data['user'].pk)
        code = self.validated_data['access_code']
        assert_student_can_use_code(user)
        if not user.must_set_password or user.access_code != code:
            raise serializers.ValidationError('Solicite um novo código.')
        reject_expired_code(code)
        user.set_password(self.validated_data['password'])
        user.must_set_password = False
        user.access_code = None
        user.status = User.Status.ACTIVE
        user.is_active = True
        user.save(update_fields=['password', 'must_set_password', 'access_code', 'status', 'is_active'])
        AccessCode.objects.filter(code=code).update(
            is_used=True,
            used_at=timezone.now(),
        )
        return user


class LoginWithPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(required=True, trim_whitespace=False)

    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password') or ''
        invalid = 'E-mail ou senha inválidos.'
        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            raise serializers.ValidationError(invalid)

        if user.role != User.Role.STUDENT:
            raise serializers.ValidationError(
                'Esta área é só para alunas. Treinadora: entre em /login.'
            )

        assert_account_active(user)

        if user.must_set_password:
            raise serializers.ValidationError(
                'Crie sua senha com o código do treinador.'
            )

        if not user.check_password(password):
            raise serializers.ValidationError(invalid)

        attrs['user'] = user
        return attrs
