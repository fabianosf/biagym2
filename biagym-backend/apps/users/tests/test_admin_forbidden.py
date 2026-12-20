from datetime import datetime, timezone as datetime_timezone

from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.auth_helpers import access_token
from apps.core.tests.factories import create_admin, create_program, create_student, create_workout
from apps.progress.models import WorkoutProgress


def _student_client() -> tuple[APIClient, str]:
    client = APIClient()
    create_student(email='aluno@ativo.com', access_code='CODE0001')
    login = client.post(
        '/api/users/login_with_password/',
        {'email': 'aluno@ativo.com', 'password': 'studentpass123'},
        format='json',
    )
    token = access_token(login)
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return client, token


class StudentAdminEndpointsForbiddenTests(TestCase):
    """Aluno autenticado não pode acessar endpoints exclusivos do admin."""

    def setUp(self):
        self.client, _ = _student_client()
        self.admin = create_admin(email='admin-extra@test.com')
        self.program = create_program(self.admin, title='Programa Admin')
        self.workout = create_workout(self.admin, title='Treino Admin')

    def test_student_cannot_create_workout(self):
        response = self.client.post(
            '/api/workouts/',
            {
                'title': 'Hack',
                'description': 'x',
                'video_url': 'https://example.com/v.mp4',
                'duration_minutes': 10,
                'level': 'iniciante',
                'type': 'casa',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_create_program(self):
        response = self.client.post(
            '/api/programs/',
            {
                'title': 'Hack Programa',
                'description': 'x',
                'duration_weeks': 4,
                'level': 'iniciante',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_create_assignment(self):
        other = create_student(email='outro@test.com', access_code='CODE0002')
        response = self.client.post(
            '/api/assignments/',
            {
                'user': str(other.id),
                'workout': str(self.workout.id),
                'status': 'active',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_access_admin_dashboard(self):
        response = self.client.get('/api/users/dashboard/admin/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_access_workout_admin_stats(self):
        response = self.client.get('/api/workouts/admin_stats/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_upload_media(self):
        response = self.client.post('/api/media/upload/', {}, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_list_access_codes(self):
        response = self.client.get('/api/users/access-codes/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class DashboardPeriodTests(TestCase):
    def setUp(self):
        admin = create_admin()
        self.client = APIClient()
        self.client.force_authenticate(admin)
        student = create_student()
        workout = create_workout(admin)
        for day in (1, 2, 4):
            WorkoutProgress.objects.create(
                user=student,
                workout=workout,
                completed_at=datetime(2024, 1, day, 15, tzinfo=datetime_timezone.utc),
                duration_seconds=60,
            )

    def test_inclusive_period_keeps_historical_totals(self):
        response = self.client.get('/api/users/dashboard/admin/', {
            'start_date': '2024-01-02',
            'end_date': '2024-01-03',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['total_completions'], 3)
        self.assertEqual(response.data['completions_by_day'], [
            {'date': '2024-01-02', 'label': '02/01', 'count': 1},
            {'date': '2024-01-03', 'label': '03/01', 'count': 0},
        ])

    def test_default_period_preserves_fourteen_day_shape(self):
        response = self.client.get('/api/users/dashboard/admin/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['completions_by_day']), 14)

    def test_maximum_period_is_inclusive(self):
        response = self.client.get('/api/users/dashboard/admin/', {
            'start_date': '2024-01-01',
            'end_date': '2024-12-31',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['completions_by_day']), 366)
        self.assertEqual(sum(day['count'] for day in response.data['completions_by_day']), 3)

    def test_invalid_periods_return_errors(self):
        for params in (
            {'start_date': '2024-01-01'},
            {'start_date': 'invalid', 'end_date': '2024-01-02'},
            {'start_date': '2024-01-02', 'end_date': '2024-01-01'},
            {'start_date': '2024-01-01', 'end_date': '2025-01-01'},
        ):
            with self.subTest(params=params):
                response = self.client.get('/api/users/dashboard/admin/', params)
                self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
