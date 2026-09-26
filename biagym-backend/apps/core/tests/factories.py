from apps.assignments.models import StudentAssignment
from apps.programs.models import Program
from apps.users.models import User
from apps.workouts.models import Workout


def create_admin(email='admin@test.com', password='adminpass123', **kwargs):
    defaults = {
        'first_name': 'Admin',
        'last_name': 'Test',
        'role': User.Role.ADMIN,
        'status': User.Status.ACTIVE,
        'is_staff': True,
    }
    defaults.update(kwargs)
    return User.objects.create_user(email=email, password=password, **defaults)


def create_student(
    email='student@test.com',
    password='studentpass123',
    access_code='TESTCODE1',
    status=User.Status.ACTIVE,
    with_access_code_row=False,
    **kwargs,
):
    from apps.users.models import AccessCode

    defaults = {
        'first_name': 'Aluno',
        'last_name': 'Teste',
        'role': User.Role.STUDENT,
        'status': status,
        'access_code': access_code,
    }
    defaults.update(kwargs)
    if status == User.Status.BLOCKED:
        defaults.setdefault('is_active', False)
    user = User.objects.create_user(email=email, password=password, **defaults)
    if with_access_code_row and access_code:
        AccessCode.objects.create(
            code=access_code,
            user=user,
            is_used=True,
        )
    return user


def create_program(created_by, title='Programa Teste', **kwargs):
    defaults = {
        'description': 'Descrição do programa',
        'duration_weeks': 4,
        'level': Program.Level.BEGINNER,
        'is_active': True,
    }
    defaults.update(kwargs)
    return Program.objects.create(title=title, created_by=created_by, **defaults)


def create_workout(created_by, title='Treino Teste', **kwargs):
    defaults = {
        'description': 'Descrição do treino',
        'video_url': 'https://example.com/video.mp4',
        'duration_minutes': 30,
        'level': Workout.Level.BEGINNER,
        'type': Workout.Type.HOME,
        'is_active': True,
    }
    defaults.update(kwargs)
    return Workout.objects.create(title=title, created_by=created_by, **defaults)


def assign_program(admin, student, program, **kwargs):
    defaults = {'status': StudentAssignment.Status.ACTIVE}
    defaults.update(kwargs)
    return StudentAssignment.objects.create(
        user=student,
        program=program,
        assigned_by=admin,
        **defaults,
    )


def assign_workout(admin, student, workout, **kwargs):
    defaults = {'status': StudentAssignment.Status.ACTIVE}
    defaults.update(kwargs)
    return StudentAssignment.objects.create(
        user=student,
        workout=workout,
        assigned_by=admin,
        **defaults,
    )
