from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import WorkoutProgressViewSet, FavoriteViewSet

router = DefaultRouter()
router.register(r'workout-progress', WorkoutProgressViewSet, basename='workoutprogress')
router.register(r'favorites', FavoriteViewSet, basename='favorite')

urlpatterns = [
    path('', include(router.urls)),
]