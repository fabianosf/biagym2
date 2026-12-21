from django.test import RequestFactory, TestCase

from apps.core.media_urls import (
    build_media_absolute_uri,
    get_client_reachable_origin,
    normalize_media_url_for_storage,
    resolve_media_url,
)
from apps.core.tests.auth_helpers import access_token
from apps.core.tests.factories import assign_workout, create_admin, create_student, create_workout
from rest_framework import status
from rest_framework.test import APIClient


class MediaUrlUnitTests(TestCase):
    def setUp(self):
        self.factory = RequestFactory()

    def _request(self, host: str):
        request = self.factory.get('/api/workouts/')
        request.META['HTTP_HOST'] = host
        return request

    def test_resolve_relative_path_to_absolute(self):
        resolved = resolve_media_url(self._request('192.168.0.17:8000'), '/media/workouts/video.mp4')
        self.assertEqual(resolved, 'http://192.168.0.17:8000/media/workouts/video.mp4')

    def test_bundled_demo_media_uses_web_origin(self):
        request = self._request('192.168.0.17:8000')
        with self.settings(WEB_ORIGIN='https://app.example.org'):
            for path in ('/demo/video1.jpg', '/demo/video1.mp4?v=2#t=0.5'):
                for prefix in ('', 'http://localhost:3000'):
                    self.assertEqual(resolve_media_url(request, prefix + path), 'https://app.example.org' + path)
            external = 'https://cdn.example.org/demo/video1.mp4'
            self.assertEqual(resolve_media_url(request, external), external)

    def test_resolve_localhost_upload_to_lan_host(self):
        resolved = resolve_media_url(
            self._request('192.168.0.17:8000'),
            'http://localhost:8000/media/workouts/treino.mp4',
        )
        self.assertEqual(resolved, 'http://192.168.0.17:8000/media/workouts/treino.mp4')

    def test_normalize_for_storage_returns_absolute_http_url(self):
        stored = normalize_media_url_for_storage(
            self._request('192.168.0.17:8000'),
            '/media/thumbnails/thumb.jpg',
        )
        self.assertTrue(stored.startswith('http://'))
        self.assertIn('192.168.0.17:8000', stored)

    def test_external_supabase_url_unchanged(self):
        supabase = 'https://xyz.supabase.co/storage/v1/object/public/videos/a.mp4'
        resolved = resolve_media_url(self._request('192.168.0.17:8000'), supabase)
        self.assertEqual(resolved, supabase)

    def test_build_media_absolute_uri(self):
        url = build_media_absolute_uri(self._request('192.168.0.17:8000'), '/media/workouts/abc.mp4')
        self.assertEqual(url, 'http://192.168.0.17:8000/media/workouts/abc.mp4')

    def test_get_client_reachable_origin_uses_request_host_on_lan(self):
        origin = get_client_reachable_origin(self._request('192.168.0.17:8000'))
        self.assertEqual(origin, 'http://192.168.0.17:8000')


class StudentDashboardMediaUrlTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = create_admin()
        self.student = create_student(email='aluno@dash.com', access_code='DASH0001')
        self.workout = create_workout(
            self.admin,
            title='Treino Dashboard',
            video_url='http://localhost:8000/media/workouts/dash.mp4',
        )
        assign_workout(self.admin, self.student, self.workout)

        login = self.client.post(
            '/api/users/login_with_password/',
            {'email': 'aluno@dash.com', 'password': 'studentpass123'},
            format='json',
            HTTP_HOST='192.168.0.17:8000',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')

    def test_student_dashboard_video_url_is_absolute(self):
        response = self.client.get(
            '/api/users/dashboard/student/',
            HTTP_HOST='192.168.0.17:8000',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        workouts = response.json()['workouts']
        self.assertEqual(len(workouts), 1)
        self.assertEqual(workouts[0]['order'], self.workout.order)
        video_url = workouts[0]['video_url']
        self.assertTrue(video_url.startswith('http://192.168.0.17:8000/'))
        self.assertIn('dash.mp4', video_url)
