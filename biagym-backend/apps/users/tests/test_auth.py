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


class StudentPasswordFromCodeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {login.json()["access"]}')
        created = self.client.post(
            '/api/users/',
            {'email': 'nova@test.com', 'name': 'Nova Aluna'},
            format='json',
        )
        self.code = created.json()['issued_code']
        self.student_id = created.json()['id']
        self.client.credentials()

    def test_weak_password_is_rejected(self):
        response = self.client.post(
            '/api/users/set_password_with_code/',
            {
                'email': 'nova@test.com',
                'access_code': self.code,
                'password': 'senhafraca',
                'password_confirm': 'senhafraca',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())
        text = str(response.json())
        self.assertIn('maiúscula', text)
        self.assertIn('número', text)

    def test_chosen_password_logs_in_and_old_code_cannot_replace_it(self):
        chosen = self.client.post(
            '/api/users/set_password_with_code/',
            {
                'email': 'nova@test.com',
                'access_code': self.code,
                'password': 'Senha@123y',
                'password_confirm': 'Senha@123y',
            },
            format='json',
        )
        self.assertEqual(chosen.status_code, status.HTTP_200_OK)
        self.assertIn('access', chosen.json())

        again = self.client.post(
            '/api/users/set_password_with_code/',
            {
                'email': 'nova@test.com',
                'access_code': self.code,
                'password': 'Outra@1234',
                'password_confirm': 'Outra@1234',
            },
            format='json',
        )
        self.assertEqual(again.status_code, status.HTTP_400_BAD_REQUEST)

        before = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'nova@test.com', 'password': 'senhafraca'},
            format='json',
        )
        self.assertEqual(before.status_code, status.HTTP_400_BAD_REQUEST)

        logged = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'nova@test.com', 'password': 'Senha@123y'},
            format='json',
        )
        self.assertEqual(logged.status_code, status.HTTP_200_OK)
        self.assertEqual(logged.json()['user']['email'], 'nova@test.com')

    def test_new_code_replaces_the_previous_one(self):
        self.client.post(
            '/api/users/set_password_with_code/',
            {
                'email': 'nova@test.com',
                'access_code': self.code,
                'password': 'Senha@123y',
                'password_confirm': 'Senha@123y',
            },
            format='json',
        )
        admin = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {admin.json()["access"]}')
        issued = self.client.post(f'/api/users/{self.student_id}/issue_code/', {}, format='json')
        self.assertEqual(issued.status_code, status.HTTP_200_OK)
        new_code = issued.json()['issued_code']
        self.assertNotEqual(new_code, self.code)
        self.client.credentials()

        old = self.client.post(
            '/api/users/login_with_code/',
            {'email': 'nova@test.com', 'access_code': self.code},
            format='json',
        )
        self.assertEqual(old.status_code, status.HTTP_400_BAD_REQUEST)

        opened = self.client.post(
            '/api/users/login_with_code/',
            {'email': 'nova@test.com', 'access_code': new_code},
            format='json',
        )
        self.assertEqual(opened.status_code, status.HTTP_200_OK)
        self.assertTrue(opened.json()['must_set_password'])
        self.assertNotIn('access', opened.json())

        user = User.objects.get(email='nova@test.com')
        self.assertTrue(user.must_set_password)
        self.assertEqual(user.access_code, new_code)

    def test_password_confirmation_must_match(self):
        response = self.client.post(
            '/api/users/set_password_with_code/',
            {
                'email': 'nova@test.com',
                'access_code': self.code,
                'password': 'Senha@123y',
                'password_confirm': 'Senha@123z',
            },
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('não conferem', str(response.json()))
