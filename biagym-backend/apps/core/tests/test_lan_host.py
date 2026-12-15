from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.factories import create_admin, create_student
from apps.core.tests.auth_helpers import access_token


LAN_HOST = '192.168.0.17:8000'
LAN_ORIGIN = 'http://192.168.0.17:3000'


class LanHostAccessTests(TestCase):
    """Requests with LAN HTTP_HOST must not raise DisallowedHost (400 HTML)."""

    def setUp(self):
        self.client = APIClient()
        create_admin()
        create_student(email='aluno@lan.com', access_code='LAN00001')

    def test_login_with_password_accepts_lan_http_host(self):
        response = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'aluno@lan.com', 'password': 'studentpass123'},
            format='json',
            HTTP_HOST=LAN_HOST,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('user', response.json())
        self.assertTrue(response.cookies['biagym-student-access'].value)

    @override_settings(DEBUG=True)
    def test_api_schema_accepts_lan_http_host(self):
        response = self.client.get(
            '/api/schema/',
            HTTP_HOST=LAN_HOST,
        )

        # Objetivo: Host LAN não vira DisallowedHost (400 HTML).
        # Em DEBUG o schema é público (200); em prod exige staff (403).
        self.assertNotEqual(response.status_code, 400)
        self.assertNotIn(b'DisallowedHost', response.content)
        self.assertEqual(response.status_code, 200)

    def test_cors_preflight_with_lan_origin_does_not_disallowed_host(self):
        response = self.client.options(
            '/api/users/login_with_code/',
            HTTP_HOST=LAN_HOST,
            HTTP_ORIGIN=LAN_ORIGIN,
            HTTP_ACCESS_CONTROL_REQUEST_METHOD='POST',
        )

        self.assertNotEqual(response.status_code, 400)
        self.assertNotIn(b'DisallowedHost', response.content)

    @override_settings(
        DEBUG=True,
        CORS_ALLOWED_ORIGINS=['http://192.168.0.17:3000', 'http://localhost:3000'],
    )
    def test_authenticated_get_with_lan_origin_header(self):
        login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'aluno@lan.com', 'password': 'studentpass123'},
            format='json',
            HTTP_HOST=LAN_HOST,
        )
        token = access_token(login)

        response = self.client.get(
            '/api/users/dashboard/student/',
            HTTP_AUTHORIZATION=f'Bearer {token}',
            HTTP_HOST=LAN_HOST,
            HTTP_ORIGIN=LAN_ORIGIN,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
