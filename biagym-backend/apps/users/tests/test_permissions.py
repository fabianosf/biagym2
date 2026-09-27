from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.auth_helpers import access_token
from apps.core.tests.factories import create_admin, create_student


class StudentForbiddenEndpointsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.student = create_student(email='aluno@ativo.com', access_code='CODE0001')
        login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'aluno@ativo.com', 'password': 'studentpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_student_cannot_generate_access_codes(self):
        response = self.client.post(
            '/api/users/access-codes/generate/',
            {'quantity': 1},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_student_cannot_list_all_users(self):
        create_admin(email='outro-admin@test.com')
        create_student(email='outro-aluno@test.com', access_code='CODE0002')

        response = self.client.get('/api/users/')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_public_cannot_register_student(self):
        self.client.credentials()

        response = self.client.post(
            '/api/users/',
            {
                'email': 'novo@test.com',
                'name': 'Novo Aluno',
                'password': 'senha12345',
                'password_confirm': 'senha12345',
                'access_code': 'CODE0001',
            },
            format='json',
        )

        self.assertIn(response.status_code, (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))


class AdminCreatesStudentTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_admin_creates_active_student_with_code(self):
        response = self.client.post(
            '/api/users/',
            {'email': 'nova@test.com', 'name': 'Nova Aluna'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        body = response.json()
        self.assertEqual(body['email'], 'nova@test.com')
        self.assertTrue(body['issued_code'])

        self.client.credentials()
        login = self.client.post(
            '/api/users/login_with_code/',
            {'email': 'nova@test.com', 'access_code': body['issued_code']},
            format='json',
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        self.assertTrue(login.json()['must_set_password'])
        self.assertNotIn('access', login.json())

        chosen = self.client.post(
            '/api/users/set_password_with_code/',
            {
                'email': 'nova@test.com',
                'access_code': body['issued_code'],
                'password': 'Senha@123y',
                'password_confirm': 'Senha@123y',
            },
            format='json',
        )
        self.assertEqual(chosen.status_code, status.HTTP_200_OK)
        self.assertEqual(chosen.json()['user']['status'], 'active')
