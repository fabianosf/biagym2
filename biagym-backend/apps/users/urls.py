from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import UserViewSet, AccessCodeViewSet, StudentDashboardView, AdminAnalyticsView

router = DefaultRouter()
router.register(r'access-codes', AccessCodeViewSet, basename='accesscode')
router.register(r'', UserViewSet, basename='user')

urlpatterns = [
    path('', include(router.urls)),
    path('dashboard/student/', StudentDashboardView.as_view(), name='student-dashboard'),
    path('dashboard/admin/', AdminAnalyticsView.as_view(), name='admin-analytics'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]