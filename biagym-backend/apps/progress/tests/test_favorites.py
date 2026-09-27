from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.factories import (
    assign_workout,
    create_admin,
    create_student,
    create_workout,
)
from apps.core.tests.auth_helpers import access_token
from apps.progress.models import Favorite


class FavoriteAssignmentTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        self.student = create_student(email='fav@test.com', password='studentpass123')
        self.assigned = create_workout(self.admin, title='Treino Atribuido')
        self.other = create_workout(self.admin, title='Treino Outro')
        assign_workout(self.admin, self.student, self.assigned)

        login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'fav@test.com', 'password': 'studentpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_can_favorite_assigned_workout(self):
        response = self.client.post(f'/api/workouts/{self.assigned.id}/favorite/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.json()['is_favorite'])
        self.assertTrue(
            Favorite.objects.filter(user=self.student, workout=self.assigned).exists()
        )

    def test_cannot_favorite_unassigned_workout(self):
        response = self.client.post(f'/api/workouts/{self.other.id}/favorite/')
        self.assertIn(response.status_code, (status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND))
        self.assertFalse(
            Favorite.objects.filter(user=self.student, workout=self.other).exists()
        )
