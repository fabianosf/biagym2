from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.auth_helpers import access_token
from apps.core.tests.factories import assign_workout, create_admin, create_student, create_workout
from apps.core.views import _sanitize_folder, _safe_media_path
from apps.progress.models import WorkoutProgress
from apps.progress.services import ProgressService


class UploadPathTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_sanitize_folder_rejects_absolute_and_unknown(self):
        self.assertEqual(_sanitize_folder('/tmp'), 'uploads')
        self.assertEqual(_sanitize_folder('../etc'), 'uploads')
        self.assertEqual(_sanitize_folder('workouts'), 'workouts')
        self.assertEqual(_sanitize_folder('workouts/../covers'), 'workouts')

    def test_safe_media_path_stays_under_media_root(self):
        root = Path(settings.MEDIA_ROOT).resolve()
        full = _safe_media_path('uploads/abc.mp4')
        self.assertTrue(str(full).startswith(str(root)))
        with self.assertRaises(ValueError):
            _safe_media_path('../outside.bin')

    def test_upload_cannot_escape_with_absolute_folder(self):
        media = Path(settings.MEDIA_ROOT)
        media.mkdir(parents=True, exist_ok=True)
        payload = {
            'file': SimpleUploadedFile('clip.mp4', b'\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom', content_type='video/mp4'),
            'folder': '/tmp',
        }
        response = self.client.post('/api/media/upload/', payload, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.content)
        rel = response.json()['path']
        self.assertTrue(rel.startswith('uploads/'), rel)
        full = (media / rel).resolve()
        self.assertTrue(str(full).startswith(str(media.resolve())))
        self.assertTrue(full.is_file())


class StreakAndCompletionTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        self.student = create_student(email='streak@test.com', password='Senha@12345')
        self.workout = create_workout(self.admin, title='Treino A')
        assign_workout(self.admin, self.student, self.workout)
        login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'streak@test.com', 'password': 'Senha@12345'},
            format='json',
        )
        self.assertEqual(login.status_code, 200, login.content)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_complete_updates_streak_once(self):
        r1 = self.client.post(f'/api/workouts/{self.workout.id}/complete/', {}, format='json')
        self.assertEqual(r1.status_code, status.HTTP_200_OK, r1.content)
        self.student.refresh_from_db()
        self.assertEqual(self.student.current_streak, 1)

        r2 = self.client.post(f'/api/workouts/{self.workout.id}/complete/', {}, format='json')
        self.assertEqual(r2.status_code, status.HTTP_200_OK)
        self.student.refresh_from_db()
        self.assertEqual(self.student.current_streak, 1)
        self.assertEqual(WorkoutProgress.objects.filter(user=self.student).count(), 2)

    def test_recompute_streak_consecutive_days(self):
        yesterday = timezone.now() - timedelta(days=1)
        WorkoutProgress.objects.create(
            user=self.student,
            workout=self.workout,
            duration_seconds=60,
            calories=10,
            completed_at=yesterday,
        )
        ProgressService.recompute_streak(self.student)
        self.student.refresh_from_db()
        self.assertEqual(self.student.current_streak, 1)

        WorkoutProgress.objects.create(
            user=self.student,
            workout=self.workout,
            duration_seconds=60,
            calories=10,
        )
        ProgressService.recompute_streak(self.student)
        self.student.refresh_from_db()
        self.assertEqual(self.student.current_streak, 2)

    def test_progress_rate_uses_distinct_workouts(self):
        w2 = create_workout(self.admin, title='Treino B')
        assign_workout(self.admin, self.student, w2)
        self.client.post(f'/api/workouts/{self.workout.id}/complete/', {}, format='json')
        self.client.post(f'/api/workouts/{self.workout.id}/complete/', {}, format='json')

        admin = APIClient()
        login = admin.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        admin.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')
        resp = admin.get(f'/api/users/{self.student.id}/progress/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        data = resp.json()
        self.assertEqual(data['total_workouts_assigned'], 2)
        self.assertEqual(data['total_workouts_completed'], 1)
        self.assertEqual(data['total_sessions'], 2)
        self.assertEqual(data['completion_rate'], 50.0)
