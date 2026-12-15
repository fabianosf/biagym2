"""Optional, repeatable demo for the local development database only."""
import json
import os
import secrets
import shutil
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.assignments.models import StudentAssignment
from apps.programs.models import Program
from apps.users.models import User
from apps.workouts.models import Workout

CLIPS = [
    ('marcha', 'Marcha leve', 'Alterne os pés no seu ritmo.', 'cardio'),
    ('bracos', 'Braços laterais', 'Eleve e abaixe os braços sem pesos.', 'mobilidade'),
    ('passos', 'Passos ao lado', 'Passos curtos de um lado para o outro, sem saltar.', 'casa'),
]
PROFILES = {
    'admin': ('treinadora@example.test', 'Clara'),
    'student': ('aluna@example.test', 'Lia'),
}


class Command(BaseCommand):
    help = 'Cria duas contas fictícias e um programa local com três vídeos animados.'

    def add_arguments(self, parser):
        parser.add_argument('--credentials-file', type=Path, default=settings.BASE_DIR / '.demo-credentials')

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG or settings.ENVIRONMENT != 'development':
            raise CommandError('Demonstração disponível apenas em desenvolvimento com DEBUG=True.')
        output = options['credentials_file']
        if not output.exists():
            if User.objects.filter(email__in=[p[0] for p in PROFILES.values()]).exists():
                raise CommandError('Contas já existentes. Use o arquivo original ou um banco de demonstração novo.')
            credentials = {role: {'email': email, 'password': secrets.token_urlsafe(24)}
                           for role, (email, _) in PROFILES.items()}
            with os.fdopen(os.open(output, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), 'w') as stream:
                json.dump(credentials, stream, indent=2)
        else:
            credentials = json.loads(output.read_text())
        accounts = {}
        for role, (email, first_name) in PROFILES.items():
            item = credentials.get(role, {})
            password = item.get('password')
            if item.get('email') != email or not password or len(password) < 20:
                raise CommandError('Arquivo de demonstração inválido.')
            user = User.objects.filter(email__iexact=email).first()
            if user is None:
                user = User.objects.create_user(email, password, first_name=first_name, last_name='Demo',
                                                role=role, status=User.Status.ACTIVE)
            elif user.role != role or not user.check_password(password):
                raise CommandError('Já existe outra conta. Nenhuma senha foi alterada.')
            accounts[role] = user

        admin = accounts['admin']
        folder = settings.MEDIA_ROOT / 'demo'
        folder.mkdir(parents=True, exist_ok=True)
        program, _ = Program.objects.update_or_create(
            created_by=admin, title='Movimento em casa',
            defaults={'description': 'Três demonstrações animadas de um minuto.',
                      'duration_weeks': 1, 'cover_image': '/media/demo/marcha.jpg', 'is_active': True},
        )
        for index, (slug, title, description, category) in enumerate(CLIPS, start=1):
            for suffix in ('.mp4', '.jpg'):
                name = slug + suffix
                shutil.copyfile(settings.BASE_DIR / 'demo_assets' / name, folder / name)
            Workout.objects.update_or_create(
                created_by=admin, program=program, title=title,
                defaults={'description': description, 'duration_minutes': 1, 'type': category,
                          'video_url': f'/media/demo/{slug}.mp4', 'is_active': True,
                          'thumbnail_url': f'/media/demo/{slug}.jpg', 'order': index},
            )
        StudentAssignment.objects.update_or_create(
            user=accounts['student'], program=program,
            defaults={'assigned_by': admin, 'status': StudentAssignment.Status.ACTIVE},
        )
        self.stdout.write(self.style.SUCCESS(f'Demo pronta. Credenciais locais: {output}'))
