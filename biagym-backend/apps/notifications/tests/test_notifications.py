from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.factories import create_student
from apps.core.tests.auth_helpers import access_token
from apps.notifications.models import Notification


class NotificationSmokeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.student = create_student(email='notif@test.com', password='studentpass123')
        Notification.objects.create(
            user=self.student,
            title='Oi',
            message='Bem-vinda',
            type='sistema',
        )
        login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'notif@test.com', 'password': 'studentpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_student_lists_own_notifications(self):
        response = self.client.get('/api/notifications/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        rows = response.json()
        results = rows['results'] if isinstance(rows, dict) and 'results' in rows else rows
        self.assertTrue(any(n['title'] == 'Oi' for n in results))
