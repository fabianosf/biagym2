from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import UserViewSet, AccessCodeViewSet, StudentDashboardView

router = DefaultRouter()
router.register(r'', UserViewSet, basename='user')
router.register(r'access-codes', AccessCodeViewSet, basename='accesscode')

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/student/', StudentDashboardView.as_view(), name='student-dashboard'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]