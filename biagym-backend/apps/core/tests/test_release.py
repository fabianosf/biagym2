import json
import tempfile
from datetime import datetime, timedelta, timezone as utc
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.assignments.models import StudentAssignment
from apps.core.tests.factories import assign_program, create_admin, create_program, create_student, create_workout
from apps.programs.models import Program
from apps.progress.models import WorkoutProgress
from apps.progress.services import ProgressService
from apps.users.models import User
from apps.workouts.models import Workout


class ProgramProgressTests(TestCase):
    def setUp(self):
        self.trainer = create_admin()
        self.student = create_student()
        self.plan = create_program(self.trainer)
        assign_program(self.trainer, self.student, self.plan)
        self.workout = create_workout(self.trainer, program=self.plan)
        self.client = APIClient()
        self.client.force_authenticate(user=self.student)

    def test_repeats_count_as_sessions_not_additional_workouts(self):
        create_workout(self.trainer, program=self.plan, is_active=False)
        create_workout(self.trainer, program=self.plan)
        for _ in range(2):
            result = self.client.post(f'/api/workouts/{self.workout.pk}/complete/', {'duration_seconds': 20})
            self.assertEqual(result.status_code, 200)
        plan = self.client.get(f'/api/programs/{self.plan.pk}/').json()
        self.assertEqual(plan['total_workouts'], 2)
        self.assertEqual(plan['progress_percentage'], 50)
        self.assertTrue(self.client.get(f'/api/workouts/{self.workout.pk}/').json()['is_completed'])
        self.assertEqual(WorkoutProgress.objects.count(), 2)

    def test_history_uses_sao_paulo_calendar(self):
        moment = datetime(2026, 5, 10, 1, 30, tzinfo=utc.utc)
        from unittest.mock import patch
        with patch('apps.progress.services.timezone.now', return_value=moment):
            WorkoutProgress.objects.create(user=self.student, workout=self.workout,
                                           completed_at=moment, duration_seconds=20)
            self.assertIn('2026-05-09', ProgressService.get_workout_history(self.student))

    def test_expired_streak_is_not_shown(self):
        self.student.current_streak = 4
        WorkoutProgress.objects.create(user=self.student, workout=self.workout,
                                       completed_at=timezone.now() - timedelta(days=3), duration_seconds=60)
        self.assertEqual(ProgressService.get_user_stats(self.student)['current_streak'], 0)

    def test_invalid_duration_and_period_return_validation_errors(self):
        response = self.client.post(f'/api/workouts/{self.workout.pk}/complete/', {'duration_seconds': 'abc'})
        self.assertEqual(response.status_code, 400)
        self.assertFalse(WorkoutProgress.objects.exists())
        self.assertEqual(self.client.get('/api/progress/workout-progress/history/?days=abc').status_code, 400)

    def test_edit_program_cover_and_workout_order(self):
        self.client.force_authenticate(user=self.trainer)
        self.client.patch(f'/api/programs/{self.plan.pk}/', {'cover_image': 'https://example.org/novo.jpg'})
        self.plan.refresh_from_db()
        self.assertEqual(self.plan.cover_image, 'https://example.org/novo.jpg')
        self.client.patch(f'/api/workouts/{self.workout.pk}/', {'title': 'Aula 1', 'order': 7})
        self.workout.refresh_from_db()
        self.assertEqual(self.workout.order, 7)

    def test_bulk_assignment_rejects_partial_selection(self):
        self.client.force_authenticate(user=self.trainer)
        from uuid import uuid4
        result = self.client.post('/api/assignments/bulk_assign/', {
            'user_ids': [str(self.student.pk), str(uuid4())],
            'workout_ids': [str(self.workout.pk)],
        }, format='json')
        self.assertEqual(result.status_code, 400)
        self.assertFalse(StudentAssignment.objects.filter(workout=self.workout).exists())


class DemoTests(TestCase):
    @override_settings(DEBUG=True, ENVIRONMENT='development')
    def test_demo_repeat_and_video_seek(self):
        with tempfile.TemporaryDirectory() as temp, self.settings(MEDIA_ROOT=Path(temp)):
            path = Path(temp) / 'demo.json'
            for _ in range(2):
                call_command('seed_demo', credentials_file=path)
            self.assertEqual(User.objects.count(), 2)
            self.assertEqual(Program.objects.count(), 1)
            self.assertEqual(Workout.objects.count(), 3)
            self.assertEqual(StudentAssignment.objects.count(), 1)
            user = User.objects.get(role='student')
            self.assertTrue(user.check_password(json.loads(path.read_text())['student']['password']))
            client = APIClient()
            client.force_authenticate(user=user)
            response = client.get('/media/demo/marcha.mp4', HTTP_RANGE='bytes=10-69')
            self.assertEqual(response.status_code, 206)
            self.assertEqual(b''.join(response.streaming_content),
                             (settings.MEDIA_ROOT / 'demo/marcha.mp4').read_bytes()[10:70])
            self.assertEqual(client.get('/media/demo/marcha.mp4', HTTP_RANGE='bytes=-3').status_code, 206)
            self.assertEqual(client.get('/media/demo/marcha.mp4', HTTP_RANGE='bytes=99999999-').status_code, 416)

    @override_settings(DEBUG=False, ENVIRONMENT='production')
    def test_demo_refuses_production(self):
        with self.assertRaises(CommandError):
            call_command('seed_demo')
        self.assertFalse(User.objects.exists())
