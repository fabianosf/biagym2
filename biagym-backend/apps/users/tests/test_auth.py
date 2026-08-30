from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.factories import create_admin, create_student
from apps.users.models import User


class AdminJWTLoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        self.url = '/api/auth/login/'

    def test_admin_login_success_returns_jwt(self):
        response = self.client.post(
            self.url,
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn('access', data)
        self.assertIn('refresh', data)
        self.assertTrue(data['access'])
        self.assertTrue(data['refresh'])

    def test_admin_login_wrong_password_returns_400(self):
        response = self.client.post(
            self.url,
            {'email': 'admin@test.com', 'password': 'wrong-password'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())


class StudentCodeLoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = '/api/users/login_with_code/'

    def test_student_login_valid_code_returns_jwt(self):
        create_student(email='aluno@ativo.com', access_code='VALID001')

        response = self.client.post(
            self.url,
            {'email': 'aluno@ativo.com', 'access_code': 'VALID001'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn('access', data)
        self.assertIn('refresh', data)
        self.assertEqual(data['user']['email'], 'aluno@ativo.com')
        self.assertEqual(data['user']['role'], User.Role.STUDENT)

    def test_student_login_invalid_code_returns_400(self):
        create_student(email='aluno@ativo.com', access_code='VALID001')

        response = self.client.post(
            self.url,
            {'email': 'aluno@ativo.com', 'access_code': 'WRONGCOD'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())

    def test_student_login_inactive_pending_returns_400(self):
        create_student(
            email='aluno@pendente.com',
            access_code='PEND0001',
            status=User.Status.PENDING,
        )

        response = self.client.post(
            self.url,
            {'email': 'aluno@pendente.com', 'access_code': 'PEND0001'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())
        self.assertIn('não foi ativada', response.json()['non_field_errors'][0].lower())

    def test_student_login_blocked_returns_400(self):
        create_student(
            email='aluno@bloqueado.com',
            access_code='BLOCK001',
            status=User.Status.BLOCKED,
        )

        response = self.client.post(
            self.url,
            {'email': 'aluno@bloqueado.com', 'access_code': 'BLOCK001'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())
        self.assertIn('bloqueada', response.json()['non_field_errors'][0].lower())


class JWTRefreshTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.refresh_token = login.json()['refresh']
        self.url = '/api/auth/token/refresh/'

    def test_refresh_returns_new_access_token(self):
        response = self.client.post(
            self.url,
            {'refresh': self.refresh_token},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertIn('access', data)
        self.assertTrue(data['access'])

    def test_refresh_invalid_token_returns_401(self):
        response = self.client.post(
            self.url,
            {'refresh': 'invalid.refresh.token'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
