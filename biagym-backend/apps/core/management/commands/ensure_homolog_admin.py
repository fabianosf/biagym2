import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

# Senhas gravadas em seed_users.py — não podem ser o acesso da homologação.
_SEED_PASSWORDS = frozenset({'260281xx', '123qwe'})


class Command(BaseCommand):
    help = 'Cria ou atualiza o admin da homologação com a senha do ambiente'

    def handle(self, *args, **options):
        email = (os.environ.get('HOMOLOG_ADMIN_EMAIL') or '').strip()
        password = os.environ.get('HOMOLOG_ADMIN_PASSWORD') or ''

        if not email or not password:
            raise CommandError('Defina HOMOLOG_ADMIN_EMAIL e HOMOLOG_ADMIN_PASSWORD.')
        if password in _SEED_PASSWORDS or len(password) < 12:
            raise CommandError(
                'A senha de homologação tem de ser nova (12+ caracteres) e diferente da senha do seed.'
            )

        User = get_user_model()
        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            user = User.objects.create_superuser(
                email=email,
                password=password,
                first_name='Homolog',
                last_name='Admin',
            )
            self.stdout.write(self.style.SUCCESS(f'Admin de homologação criado: {email}'))
            return

        user.email = email
        user.set_password(password)
        user.role = User.Role.ADMIN
        user.status = User.Status.ACTIVE
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        user.save()
        self.stdout.write(self.style.SUCCESS(f'Admin de homologação atualizado: {email}'))
