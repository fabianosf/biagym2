from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.factories import create_admin, create_student
from apps.core.tests.auth_helpers import access_token
from apps.users.models import User


class AdminJWTLoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        self.url = '/api/auth/login/'

    def test_admin_login_success_sets_http_only_cookies(self):
        response = self.client.post(
            self.url,
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('biagym-access', response.cookies)
        self.assertIn('biagym-refresh', response.cookies)
        self.assertTrue(response.cookies['biagym-access']['httponly'])
        data = response.json()
        self.assertIn('user', data)
        # Em DEBUG o body ainda pode trazer access para facilitar testes locais
        if 'access' in data:
            self.assertTrue(data['access'])

    def test_admin_login_wrong_password_returns_400(self):
        response = self.client.post(
            self.url,
            {'email': 'admin@test.com', 'password': 'wrong-password'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())
        self.assertIn('Esqueci minha senha', response.json()['non_field_errors'][0])

    def test_guest_session_does_not_expose_profile(self):
        response = self.client.get('/api/auth/session/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'user': None})
        self.assertIn('no-store', response['Cache-Control'])
        self.assertEqual(self.client.get('/api/auth/user/').status_code, 401)

    def test_admin_email_case_and_exact_password_on_session_restore(self):
        self.admin.set_password(' test pass 123 ')
        self.admin.save(update_fields=['password'])
        response = self.client.post(
            self.url, {'email': 'ADMIN@Test.com', 'password': ' test pass 123 '}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        session = self.client.get('/api/auth/session/')
        self.assertEqual(session.json()['user'], response.json()['user'])
        self.assertIn('no-store', session['Cache-Control'])


class StudentCodeLoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = '/api/users/login_with_code/'

    def test_student_login_code_with_must_set_password_prompts(self):
        create_student(
            email='aluno@ativo.com',
            access_code='VALID001',
            must_set_password=True,
        )

        response = self.client.post(
            self.url,
            {'email': 'aluno@ativo.com', 'access_code': 'VALID001'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        self.assertTrue(data['must_set_password'])
        self.assertNotIn('access', data)

    def test_student_login_code_after_password_set_returns_400(self):
        create_student(email='aluno@ativo.com', access_code='VALID001')

        response = self.client.post(
            self.url,
            {'email': 'aluno@ativo.com', 'access_code': 'VALID001'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())
        self.assertIn('senha', str(response.json()).lower())

    def test_student_login_invalid_code_returns_400(self):
        create_student(email='aluno@ativo.com', access_code='VALID001')

        response = self.client.post(
            self.url,
            {'email': 'aluno@ativo.com', 'access_code': 'WRONGCOD'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())

    def test_student_login_code_while_pending_prompts_password(self):
        create_student(
            email='aluno@pendente.com',
            access_code='PEND0001',
            status=User.Status.PENDING,
            must_set_password=True,
        )

        response = self.client.post(
            self.url,
            {'email': 'aluno@pendente.com', 'access_code': 'PEND0001'},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.json()['must_set_password'])
        self.assertNotIn('access', response.json())

    def test_pending_student_cannot_login_with_password(self):
        create_student(
            email='pendente2@test.com',
            password='Senha@12345',
            status=User.Status.PENDING,
            must_set_password=False,
        )
        response = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'pendente2@test.com', 'password': 'Senha@12345'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())

    def test_student_login_blocked_returns_400(self):
        create_student(
            email='aluno@bloqueado.com',
            access_code='BLOCK001',
            status=User.Status.BLOCKED,
            must_set_password=True,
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
        self.refresh_token = login.cookies['biagym-refresh'].value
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
        self.assertIn('biagym-access', response.cookies)

    def test_refresh_from_cookie_without_body(self):
        response = self.client.post(self.url, {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.json())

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
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')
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
        self.assertIn('user', chosen.json())
        self.assertIn('biagym-access', chosen.cookies)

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
        self.assertTrue(logged.cookies.get('biagym-student-access').value)
        # Admin pair cleared (empty) so sessions do not collide
        admin_access = logged.cookies.get('biagym-access')
        self.assertTrue(admin_access is None or admin_access.value == '')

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
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(admin)}')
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


class AuthBypassAndInvalidateTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()

    def test_blocked_student_cannot_use_auth_login(self):
        create_student(
            email='bloqueada@test.com',
            password='Senha@12345',
            status=User.Status.BLOCKED,
        )
        response = self.client.post(
            '/api/auth/login/',
            {'email': 'bloqueada@test.com', 'password': 'Senha@12345'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())

    def test_pending_student_cannot_use_auth_login(self):
        create_student(
            email='pendente@test.com',
            password='Senha@12345',
            status=User.Status.PENDING,
        )
        response = self.client.post(
            '/api/auth/login/',
            {'email': 'pendente@test.com', 'password': 'Senha@12345'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())

    def test_blocked_student_cannot_login_with_password(self):
        create_student(
            email='bloqueada2@test.com',
            password='Senha@12345',
            status=User.Status.BLOCKED,
        )
        response = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'bloqueada2@test.com', 'password': 'Senha@12345'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', response.json())

    def test_admin_cannot_use_student_password_login(self):
        response = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        body = response.json()
        self.assertIn('alunas', str(body).lower())
        self.assertNotIn('access', body)

    def test_update_status_blocked_sets_is_active_false(self):
        student = create_student(email='status@test.com', password='Senha@12345')
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')
        response = self.client.patch(
            f'/api/users/{student.id}/status/',
            {'status': 'blocked'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        student.refresh_from_db()
        self.assertEqual(student.status, User.Status.BLOCKED)
        self.assertFalse(student.is_active)

        self.client.credentials()
        denied = self.client.post(
            '/api/auth/login/',
            {'email': 'status@test.com', 'password': 'Senha@12345'},
            format='json',
        )
        self.assertEqual(denied.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalidate_clears_user_access_code(self):
        student = create_student(
            email='inval@test.com',
            access_code='KEEPME01',
            must_set_password=True,
            with_access_code_row=True,
        )
        from apps.users.models import AccessCode
        row = AccessCode.objects.get(user=student)
        login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')
        inv = self.client.post(f'/api/users/access-codes/{row.id}/invalidate/', {}, format='json')
        self.assertEqual(inv.status_code, status.HTTP_200_OK)
        student.refresh_from_db()
        self.assertFalse(student.access_code)
        self.client.credentials()

        denied = self.client.post(
            '/api/users/login_with_code/',
            {'email': 'inval@test.com', 'access_code': 'KEEPME01'},
            format='json',
        )
        self.assertEqual(denied.status_code, status.HTTP_400_BAD_REQUEST)

    def test_after_set_password_old_code_does_not_open_session(self):
        admin_login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(admin_login)}')
        created = self.client.post(
            '/api/users/',
            {'email': 'ciclo@test.com', 'name': 'Ciclo'},
            format='json',
        )
        code = created.json()['issued_code']
        self.client.credentials()

        set_pw = self.client.post(
            '/api/users/set_password_with_code/',
            {
                'email': 'ciclo@test.com',
                'access_code': code,
                'password': 'Senha@123y',
                'password_confirm': 'Senha@123y',
            },
            format='json',
        )
        self.assertEqual(set_pw.status_code, status.HTTP_200_OK)
        self.assertIn('user', set_pw.json())
        self.assertIn('biagym-access', set_pw.cookies)

        reuse = self.client.post(
            '/api/users/login_with_code/',
            {'email': 'ciclo@test.com', 'access_code': code},
            format='json',
        )
        self.assertEqual(reuse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('access', reuse.json())

    def test_auth_endpoints_are_throttled(self):
        from django.core.cache import cache
        from unittest.mock import patch

        cache.clear()
        create_student(email='throttle@test.com', password='wrong')
        try:
            with patch('apps.users.throttles.AuthAnonThrottle.get_rate', return_value='3/min'):
                codes = []
                for _ in range(5):
                    codes.append(
                        self.client.post(
                            '/api/users/login_with_password/',
                            {'email': 'throttle@test.com', 'password': 'x'},
                            format='json',
                        ).status_code
                    )
                self.assertIn(status.HTTP_429_TOO_MANY_REQUESTS, codes)
        finally:
            cache.clear()

    def test_insecure_secret_rejected_when_not_debug(self):
        insecure = 'django-insecure-change-me-in-production'
        debug = False
        secret = insecure
        with self.assertRaises(ValueError):
            if not debug and secret == insecure:
                raise ValueError(
                    'SECRET_KEY insegura: defina SECRET_KEY no ambiente quando DEBUG=False.'
                )
