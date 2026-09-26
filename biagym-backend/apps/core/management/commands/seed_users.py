from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone

User = get_user_model()


class Command(BaseCommand):
    help = 'Cria usuarios de seed: admin e aluno de teste'

    def handle(self, *args, **options):
        from django.conf import settings
        from django.core.management.base import CommandError
        from apps.users.models import AccessCode

        if not settings.DEBUG:
            raise CommandError(
                'seed_users só vale no notebook (DEBUG=True). '
                'Em homologação o admin entra pela senha definida na subida, não por esta senha fixa.'
            )

        self.stdout.write('\nCriando usuarios de seed...\n')

        # Admin
        admin_email = 'fabiano.freitas@gmail.com'
        admin_password = '260281xx'

        if User.objects.filter(email=admin_email).exists():
            admin = User.objects.get(email=admin_email)
            admin.set_password(admin_password)
            admin.role = User.Role.ADMIN
            admin.status = User.Status.ACTIVE
            admin.is_staff = True
            admin.is_superuser = True
            admin.save()
            self.stdout.write(self.style.WARNING(f'  Admin atualizado:  {admin_email}'))
        else:
            admin = User.objects.create_superuser(
                email=admin_email,
                password=admin_password,
                first_name='Fabiano',
                last_name='Freitas',
            )
            self.stdout.write(self.style.SUCCESS(f'  Admin criado:      {admin_email}'))

        beatriz_email = 'beatrizwoiblet@gmail.com'
        beatriz_password = '170287BiaW'

        if User.objects.filter(email=beatriz_email).exists():
            beatriz = User.objects.get(email=beatriz_email)
            if not (beatriz.first_name or '').strip() and not (beatriz.last_name or '').strip():
                beatriz.first_name = 'Beatriz'
                beatriz.last_name = 'Woiblet'
            beatriz.set_password(beatriz_password)
            beatriz.role = User.Role.ADMIN
            beatriz.status = User.Status.ACTIVE
            beatriz.is_staff = True
            beatriz.is_superuser = True
            beatriz.save()
            self.stdout.write(self.style.WARNING(f'  Admin atualizado:  {beatriz_email}'))
        else:
            User.objects.create_superuser(
                email=beatriz_email,
                password=beatriz_password,
                first_name='Beatriz',
                last_name='Woiblet',
            )
            self.stdout.write(self.style.SUCCESS(f'  Admin criado:      {beatriz_email}'))

        # Aluno
        student_email = 'aluno@teste.com'
        student_password = '123qwe'
        student_code = 'TESTE001'

        code_obj, _ = AccessCode.objects.get_or_create(
            code=student_code,
            defaults={'created_by': admin},
        )

        if User.objects.filter(email=student_email).exists():
            student = User.objects.get(email=student_email)
            student.set_password(student_password)
            student.role = User.Role.STUDENT
            student.status = User.Status.ACTIVE
            student.access_code = student_code
            student.save()

            code_obj.user = student
            code_obj.is_used = True
            code_obj.used_at = code_obj.used_at or timezone.now()
            code_obj.save()

            self.stdout.write(self.style.WARNING(f'  Aluno atualizado:  {student_email}'))
        else:
            student = User.objects.create_user(
                email=student_email,
                password=student_password,
                first_name='Aluno',
                last_name='Teste',
                role=User.Role.STUDENT,
                status=User.Status.ACTIVE,
                access_code=student_code,
            )

            code_obj.user = student
            code_obj.is_used = True
            code_obj.used_at = timezone.now()
            code_obj.save()

            self.stdout.write(self.style.SUCCESS(f'  Aluno criado:      {student_email}'))

        self.stdout.write('\n' + '-' * 52)
        self.stdout.write('  ADMIN WEB')
        self.stdout.write(f'    E-mail : {admin_email}')
        self.stdout.write(f'    Senha  : {admin_password}')
        self.stdout.write(f'    E-mail : {beatriz_email}')
        self.stdout.write(f'    Senha  : {beatriz_password}')
        self.stdout.write('-' * 52)
        self.stdout.write('  ALUNO (login com codigo de acesso)')
        self.stdout.write(f'    E-mail : {student_email}')
        self.stdout.write(f'    Codigo : {student_code}')
        self.stdout.write('-' * 52 + '\n')
        self.stdout.write(self.style.SUCCESS('Seed concluido!\n'))
