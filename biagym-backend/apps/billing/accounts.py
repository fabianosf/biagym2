from rest_framework import serializers
from apps.users.models import User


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
