from apps.core.recovery import Recovery
from apps.core.coaching import CoachingView, Report
from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.cache import never_cache
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView
from dj_rest_auth.views import LoginView, LogoutView

from apps.users.throttles import AuthAnonThrottle
from apps.users.csrf_views import CsrfCookieView
from apps.core.views import serve_protected_media
from apps.users.jwt_cookies import clear_student_cookies, clear_session_cookies
from apps.users.jwt_refresh import DualCookieTokenRefreshView
from apps.users.serializers import UserSerializer


@method_decorator(never_cache, name='dispatch')
class SessionView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        user = request.user
        return Response({'user': UserSerializer(user).data if user.is_authenticated else None})


@method_decorator(ensure_csrf_cookie, name='dispatch')
class ThrottledLoginView(LoginView):
    throttle_classes = [AuthAnonThrottle]

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if response.status_code == 200 and isinstance(response.data, dict):
            response.data.pop('access', None)
            response.data.pop('refresh', None)
            clear_student_cookies(response)
        return response


class DualLogoutView(LogoutView):
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        clear_session_cookies(response)
        return response


urlpatterns = [
    path('api/billing/', include('apps.billing.urls')),
    path('api/recovery/', Recovery.as_view()),
    path('api/coaching/', CoachingView.as_view()),
    path('api/coaching/<uuid:pk>/', CoachingView.as_view()),
    path('api/finance/', Report.as_view()),
    path('admin/', admin.site.urls),

    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    path('api/auth/csrf/', CsrfCookieView.as_view(), name='csrf-cookie'),
    path('api/auth/session/', SessionView.as_view(), name='auth-session'),
    path('api/auth/login/', ThrottledLoginView.as_view(), name='rest_login'),
    path('api/auth/logout/', DualLogoutView.as_view(), name='rest_logout'),
    path('api/auth/token/refresh/', DualCookieTokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/', include('dj_rest_auth.urls')),
    path('api/users/', include('apps.users.urls')),
    path('api/programs/', include('apps.programs.urls')),
    path('api/workouts/', include('apps.workouts.urls')),
    path('api/assignments/', include('apps.assignments.urls')),
    path('api/progress/', include('apps.progress.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
    path('api/media/', include('apps.core.urls')),
]

if settings.DEBUG and not settings.HUBLA_ENABLED:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif settings.SERVE_MEDIA or settings.HUBLA_ENABLED:
    # Authenticated media (browser sends session cookies on same-site <video>/<img>).
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve_protected_media),
    ]
