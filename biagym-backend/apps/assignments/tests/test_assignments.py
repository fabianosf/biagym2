from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from apps.core.tests.auth_helpers import access_token
from apps.core.tests.factories import (
    assign_program,
    assign_workout,
    create_admin,
    create_program,
    create_student,
    create_workout,
)


class AssignmentScopeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        self.student_a = create_student(email='aluno-a@test.com', access_code='STUDENTA')
        self.student_b = create_student(email='aluno-b@test.com', access_code='STUDENTB')

        self.program = create_program(self.admin, title='Programa A')
        self.workout = create_workout(self.admin, title='Treino A')
        self.other_program = create_program(self.admin, title='Programa B')
        self.other_workout = create_workout(self.admin, title='Treino B')

        assign_program(self.admin, self.student_a, self.program)
        assign_workout(self.admin, self.student_a, self.workout)
        assign_program(self.admin, self.student_b, self.other_program)
        assign_workout(self.admin, self.student_b, self.other_workout)

        admin_login = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@test.com', 'password': 'adminpass123'},
            format='json',
        )
        self.admin_token = access_token(admin_login)

        student_login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'aluno-a@test.com', 'password': 'studentpass123'},
            format='json',
        )
        self.student_token = access_token(student_login)

    def test_admin_can_assign_program_to_student(self):
        new_program = create_program(self.admin, title='Programa Novo')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.admin_token}')

        response = self.client.post(
            '/api/assignments/',
            {
                'user': str(self.student_a.id),
                'program': str(new_program.id),
                'status': 'active',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(str(response.json()['program']), str(new_program.id))

    def test_admin_can_assign_workout_to_student(self):
        new_workout = create_workout(self.admin, title='Treino Novo')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.admin_token}')

        response = self.client.post(
            '/api/assignments/',
            {
                'user': str(self.student_b.id),
                'workout': str(new_workout.id),
                'status': 'active',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(str(response.json()['workout']), str(new_workout.id))

    def test_student_list_assignments_only_own(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.student_token}')

        response = self.client.get('/api/assignments/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.json()['results']
        self.assertEqual(len(results), 2)
        for item in results:
            self.assertEqual(item['user_email'], 'aluno-a@test.com')

    def test_student_dashboard_shows_only_own_content(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.student_token}')

        response = self.client.get('/api/users/dashboard/student/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.json()
        program_titles = {p['title'] for p in data['programs']}
        workout_titles = {w['title'] for w in data['workouts']}

        self.assertEqual(program_titles, {'Programa A'})
        self.assertEqual(workout_titles, {'Treino A'})
        self.assertNotIn('Programa B', program_titles)
        self.assertNotIn('Treino B', workout_titles)
