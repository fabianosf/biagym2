from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.auth_helpers import access_token
from apps.core.tests.factories import create_admin, create_program


class ProgramSmokeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_admin_can_list_programs(self):
        create_program(self.admin, title='Programa Smoke')
        listed = self.client.get('/api/programs/')
        self.assertEqual(listed.status_code, status.HTTP_200_OK)
        rows = listed.json()
        results = rows['results'] if isinstance(rows, dict) and 'results' in rows else rows
        self.assertTrue(any(p['title'] == 'Programa Smoke' for p in results))
