from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.assignments.models import StudentAssignment
from apps.core.tests.auth_helpers import access_token
from apps.core.tests.factories import (
    assign_program,
    assign_workout,
    create_admin,
    create_program,
    create_student,
    create_workout,
)


class WorkoutAccessTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        self.student_a = create_student(email='aluno-a@test.com', access_code='STUDENTA')
        self.student_b = create_student(email='aluno-b@test.com', access_code='STUDENTB')

        self.workout_one = create_workout(
            self.admin,
            title='Treino 1',
            video_url='http://localhost:8000/media/workouts/treino1.mp4',
        )
        self.workout_two = create_workout(
            self.admin,
            title='Treino 2',
            video_url='http://localhost:8000/media/workouts/treino2.mp4',
        )
        self.other_workout = create_workout(
            self.admin,
            title='Treino Outro',
            video_url='http://localhost:8000/media/workouts/outro.mp4',
        )

        assign_workout(self.admin, self.student_a, self.workout_one)
        assign_workout(self.admin, self.student_a, self.workout_two)
        assign_workout(self.admin, self.student_b, self.other_workout)

        student_login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'aluno-a@test.com', 'password': 'studentpass123'},
            format='json',
            HTTP_HOST='192.168.0.17:8000',
        )
        self.student_token = access_token(student_login)

    def test_student_library_lists_only_assigned_workouts(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.student_token}')

        response = self.client.get(
            '/api/workouts/library/',
            HTTP_HOST='192.168.0.17:8000',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        titles = {w['title'] for w in response.json()['workouts']}
        self.assertEqual(titles, {'Treino 1', 'Treino 2'})

    def test_student_retrieve_returns_absolute_video_urls(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.student_token}')

        response = self.client.get(
            f'/api/workouts/{self.workout_one.id}/',
            HTTP_HOST='192.168.0.17:8000',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        video_url = response.json()['video_url']
        self.assertTrue(video_url.startswith('http://192.168.0.17:8000/'))
        self.assertIn('treino1.mp4', video_url)

    def test_student_cannot_retrieve_unassigned_workout(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.student_token}')

        response = self.client.get(
            f'/api/workouts/{self.other_workout.id}/',
            HTTP_HOST='192.168.0.17:8000',
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_assigned_workouts_have_different_video_urls(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.student_token}')

        response = self.client.get(
            '/api/workouts/library/',
            HTTP_HOST='192.168.0.17:8000',
        )

        urls = [w['video_url'] for w in response.json()['workouts']]
        self.assertEqual(len(urls), 2)
        self.assertNotEqual(urls[0], urls[1])
        for url in urls:
            self.assertTrue(url.startswith('http://'))

    def test_program_assignment_unlocks_workout_and_complete_keeps_it(self):
        program = create_program(self.admin, title='Força')
        inside = create_workout(
            self.admin,
            title='Agachamento',
            program=program,
            video_url='http://localhost:8000/media/workouts/agacha.mp4',
        )
        assign_program(self.admin, self.student_a, program)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.student_token}')

        library = self.client.get('/api/workouts/library/', HTTP_HOST='192.168.0.17:8000')
        titles = {item['title'] for item in library.json()['workouts']}
        self.assertIn('Agachamento', titles)

        done = self.client.post(
            f'/api/workouts/{inside.id}/complete/',
            {'duration_seconds': 10, 'calories': 5},
            format='json',
            HTTP_HOST='192.168.0.17:8000',
        )
        self.assertEqual(done.status_code, status.HTTP_200_OK)

        library_after = self.client.get('/api/workouts/library/', HTTP_HOST='192.168.0.17:8000')
        titles_after = {item['title'] for item in library_after.json()['workouts']}
        self.assertIn('Agachamento', titles_after)
        self.assertIn('Treino 1', titles_after)

        direct = StudentAssignment.objects.get(user=self.student_a, workout=self.workout_one)
        self.client.post(
            f'/api/workouts/{self.workout_one.id}/complete/',
            {'duration_seconds': 10},
            format='json',
            HTTP_HOST='192.168.0.17:8000',
        )
        direct.refresh_from_db()
        self.assertEqual(direct.status, 'active')
