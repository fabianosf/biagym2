from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from django.utils import timezone
from decouple import config

User = get_user_model()


class Command(BaseCommand):
    help = 'Cria usuarios de seed: admin e aluno de teste (só com DEBUG=True)'

    def handle(self, *args, **options):
        from django.conf import settings
        from apps.users.models import AccessCode

        if not settings.DEBUG:
            raise CommandError(
                'seed_users só vale no notebook (DEBUG=True). '
                'Em homologação o admin entra pela senha definida na subida, não por esta senha fixa.'
            )

        admin_email = config('SEED_ADMIN_EMAIL', default='').strip()
        admin_password = config('SEED_ADMIN_PASSWORD', default='').strip()
        admin2_email = config('SEED_ADMIN2_EMAIL', default='').strip()
        admin2_password = config('SEED_ADMIN2_PASSWORD', default='').strip()
        student_email = config('SEED_STUDENT_EMAIL', default='aluno@teste.com').strip()
        student_password = config('SEED_STUDENT_PASSWORD', default='').strip()
        student_code = config('SEED_STUDENT_CODE', default='TESTE001').strip().upper()

        if not admin_email or not admin_password:
            raise CommandError(
                'Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD no ambiente (ou .env) para o seed.'
            )
        if not student_password:
            raise CommandError('Defina SEED_STUDENT_PASSWORD no ambiente (ou .env) para o seed.')

        self.stdout.write('\nCriando usuarios de seed...\n')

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
                first_name='Admin',
                last_name='Seed',
            )
            self.stdout.write(self.style.SUCCESS(f'  Admin criado:      {admin_email}'))

        if admin2_email and admin2_password:
            if User.objects.filter(email=admin2_email).exists():
                admin2 = User.objects.get(email=admin2_email)
                admin2.set_password(admin2_password)
                admin2.role = User.Role.ADMIN
                admin2.status = User.Status.ACTIVE
                admin2.is_staff = True
                admin2.is_superuser = True
                admin2.save()
                self.stdout.write(self.style.WARNING(f'  Admin atualizado:  {admin2_email}'))
            else:
                User.objects.create_superuser(
                    email=admin2_email,
                    password=admin2_password,
                    first_name='Admin',
                    last_name='Seed2',
                )
                self.stdout.write(self.style.SUCCESS(f'  Admin criado:      {admin2_email}'))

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
        self.stdout.write('  Seed concluído (credenciais só no seu .env — não no git).')
        self.stdout.write(f'  Admin : {admin_email}')
        if admin2_email:
            self.stdout.write(f'  Admin2: {admin2_email}')
        self.stdout.write(f'  Aluno : {student_email} / código {student_code}')
        self.stdout.write('-' * 52 + '\n')
        self.stdout.write(self.style.SUCCESS('Seed concluido!\n'))
