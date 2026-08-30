from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.factories import create_admin, create_student


class StudentForbiddenEndpointsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.student = create_student(email='aluno@ativo.com', access_code='CODE0001')
        login = self.client.post(
            '/api/users/login_with_code/',
            {'email': 'aluno@ativo.com', 'access_code': 'CODE0001'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {login.json()["access"]}')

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
