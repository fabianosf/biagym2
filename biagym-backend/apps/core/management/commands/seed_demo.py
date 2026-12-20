import json
from datetime import timedelta
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.core.validators import URLValidator
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone
from apps.programs.models import Program
from apps.workouts.models import Workout
from apps.assignments.models import StudentAssignment
from apps.progress.models import WorkoutProgress

User = get_user_model()
NAMES = [
    ('Mariana', 'Costa', 'Condicionamento'),
    ('Camila', 'Almeida', 'Força'),
    ('Juliana', 'Ribeiro', 'Mobilidade'),
    ('Fernanda', 'Lima', 'Resistência'),
    ('Patricia', 'Souza', 'Condicionamento'),
    ('Renata', 'Martins', 'Força'),
    ('Larissa', 'Rocha', 'Mobilidade'),
    ('Beatriz', 'Dias', 'Resistência'),
    ('Carolina', 'Mendes', 'Força'),
    ('Isabela', 'Gomes', 'Condicionamento'),
]
EXERCISES = [
    ('Agachamento', ['Halteres']),
    ('Leg press', ['Leg press']),
    ('Elevação pélvica', ['Banco']),
    ('Remada baixa', ['Polia']),
    ('Supino com halteres', ['Halteres']),
    ('Rosca bíceps', ['Halteres']),
    ('Prancha abdominal', ['Colchonete']),
    ('Bicicleta ergométrica', ['Bicicleta']),
]

class Command(BaseCommand):
    help = 'Cria dados fictícios locais, sem acesso real; vídeos opcionais via JSON.'

    def add_arguments(self, parser):
        parser.add_argument('--videos', help='JSON com oito URLs HTTPS de vídeos autorizados, na ordem documentada.')

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('Permitido apenas em ambiente de desenvolvimento com DEBUG=True.')
        admin = User.objects.filter(role=User.Role.ADMIN, is_active=True).first()
        if not admin:
            raise CommandError('Crie um administrador antes de executar o seed.')
        urls = [f'{settings.WEB_ORIGIN}/demo/video{i}.mp4' for i in (1,2)]
        if options['videos']:
            try:
                with open(options['videos'], encoding='utf-8') as source:
                    urls = json.load(source)
                if not isinstance(urls, list) or len(urls) != len(EXERCISES):
                    raise ValueError('Informe oito URLs.')
                for url in urls:
                    URLValidator(schemes=['https'])(url)
            except (OSError, ValueError, TypeError, ValidationError) as exc:
                raise CommandError(f'Arquivo de vídeos inválido: {exc}')
        students = []
        for i, (first, last, goal) in enumerate(NAMES, 1):
            email = f'mae-atleta-demo-{i:02d}@example.invalid'
            student, created = User.objects.get_or_create(email=email, defaults={
                'first_name': first, 'last_name': last + ' (Demo)',
                'role': User.Role.STUDENT, 'status': User.Status.ACTIVE,
                'fitness_goal': goal, 'current_streak': i % 4,
                'longest_streak': i % 7 + 4, 'is_active': False,
            })
            if not created and (student.role != User.Role.STUDENT or student.is_active or not student.last_name.endswith(' (Demo)')):
                raise CommandError(f'Conflito com conta existente: {email}')
            if created:
                student.set_unusable_password()
                student.save(update_fields=['password'])
            students.append(student)
        if urls:
            program, _ = Program.objects.get_or_create(title='[DEMO] Academia - demonstrações', created_by=admin, defaults={
                'description': 'Conteúdo fictício de apresentação; não é prescrição de treino.',
                'duration_weeks': 4, 'is_active': False,
            })
            for i, ((title, equipment), url) in enumerate(zip(EXERCISES, urls)):
                workout, _ = Workout.objects.get_or_create(program=program, title='[DEMO] ' + title, defaults={
                    'description': 'Demonstração de movimento. Vídeo ilustrativo.',
                    'thumbnail_url': None if options['videos'] else url.replace('.mp4', '.jpg'), 'video_url': url, 'duration_minutes': 1, 'equipment': equipment,
                    'created_by': admin, 'type': Workout.Type.GYM, 'is_active': False, 'order': i,
                })
                for j, student in enumerate(students):
                    StudentAssignment.objects.get_or_create(user=student, workout=workout, defaults={'assigned_by': admin})
                    if i < j % 5:
                        WorkoutProgress.objects.get_or_create(user=student, workout=workout, notes='[DEMO]', defaults={
                            'completed_at': timezone.now() - timedelta(days=i+j),
                            'duration_seconds': 10, 'rating': 4,
                        })
        self.stdout.write(self.style.SUCCESS('10 perfis fictícios preparados. ' + (f'{len(urls)} treinos de demonstração cadastrados.' if urls else 'Nenhum vídeo cadastrado: forneça --videos.')))
