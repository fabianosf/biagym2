"""Executed by manage.py shell with a locally generated password on stdin."""
import shutil
import sys
from django.conf import settings
from django.db import transaction
from apps.core.management.commands.seed_demo import CLIPS
from apps.assignments.models import StudentAssignment
from apps.programs.models import Program
from apps.users.models import User
from apps.workouts.models import Workout

if settings.DATABASES['default']['HOST'] != 'postgres_local':
    raise RuntimeError('Somente na instalação local.')
password = sys.stdin.readline().strip()
if len(password) < 24:
    raise RuntimeError('Senha de demonstração inválida.')
with transaction.atomic():
    admin = User.objects.filter(is_superuser=True).first()
    email = 'aluna@example.test'
    student = User.objects.filter(email=email).first()
    if student is None:
        student = User.objects.create_user(email, password, first_name='Lia', last_name='Demo',
                                           role='student', status='active')
        folder = settings.MEDIA_ROOT / 'localpg-demo'
        folder.mkdir(exist_ok=True)
        for asset in (settings.BASE_DIR / 'demo_assets').glob('*'):
            shutil.copyfile(asset, folder / asset.name)
        plan = Program.objects.create(created_by=admin, title='Movimento em casa', duration_weeks=1,
                                      description='Demonstrações animadas', is_active=True,
                                      cover_image='/media/localpg-demo/marcha.jpg')
        for order, (slug, title, description, category) in enumerate(CLIPS, 1):
            Workout.objects.create(created_by=admin, program=plan, title=title, description=description,
                                   duration_minutes=1, type=category, is_active=True, order=order,
                                   video_url=f'/media/localpg-demo/{slug}.mp4',
                                   thumbnail_url=f'/media/localpg-demo/{slug}.jpg')
        StudentAssignment.objects.create(user=student, program=plan, assigned_by=admin, status='active')
    elif student.role != 'student' or not student.check_password(password):
        raise RuntimeError('Conta já existente. Nenhuma senha foi alterada.')
