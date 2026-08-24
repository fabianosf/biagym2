from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.generics import ListAPIView

from .models import WorkoutProgress, Favorite
from .serializers import WorkoutProgressSerializer, FavoriteSerializer
from .services import ProgressService
from apps.users.permissions import IsOwnerOrAdmin, IsStudentUser
from apps.users.models import User


class WorkoutProgressViewSet(viewsets.ModelViewSet):
    serializer_class = WorkoutProgressSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role == User.Role.ADMIN:
            queryset = WorkoutProgress.objects.all()
            
            # Filter by user
            user_id = self.request.query_params.get('user')
            if user_id:
                queryset = queryset.filter(user_id=user_id)
        else:
            # Students only see their own progress
            queryset = WorkoutProgress.objects.filter(user=user)
        
        return queryset.select_related('user', 'workout').order_by('-completed_at')
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get user's progress statistics"""
        user_id = request.query_params.get('user')
        
        if request.user.role == User.Role.ADMIN and user_id:
            user = User.objects.get(id=user_id)
        else:
            user = request.user
        
        stats = ProgressService.get_user_stats(user)
        
        return Response(stats)
    
    @action(detail=False, methods=['get'])
    def history(self, request):
        """Get workout history"""
        user_id = request.query_params.get('user')
        days = int(request.query_params.get('days', 30))
        
        if request.user.role == User.Role.ADMIN and user_id:
            user = User.objects.get(id=user_id)
        else:
            user = request.user
        
        history = ProgressService.get_workout_history(user, days)
        
        return Response({
            'history': history,
            'total_days': len(history)
        })


class FavoriteViewSet(viewsets.ModelViewSet):
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return Favorite.objects.filter(
            user=self.request.user
        ).select_related('workout').order_by('-created_at')
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)