from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.db.models import Count, Q

from .models import Workout
from .serializers import (
    WorkoutSerializer, WorkoutCreateSerializer, 
    WorkoutDetailSerializer, WorkoutListSerializer
)
from apps.users.permissions import IsAdminUser, IsStudentUser
from apps.users.models import User


class WorkoutViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['title', 'description']
    filterset_fields = ['level', 'type', 'program', 'is_active']
    ordering_fields = ['created_at', 'duration_minutes', 'title']
    ordering = ['-created_at']
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role == User.Role.ADMIN:
            return Workout.objects.all().select_related('program', 'created_by')
        
        # Students only see assigned workouts
        from apps.assignments.models import StudentAssignment
        assigned_workout_ids = StudentAssignment.objects.filter(
            user=user,
            status='active'
        ).values_list('workout_id', flat=True)
        
        return Workout.objects.filter(
            id__in=assigned_workout_ids,
            is_active=True
        ).select_related('program', 'created_by')
    
    def get_serializer_class(self):
        if self.action == 'create':
            return WorkoutCreateSerializer
        elif self.action == 'list':
            return WorkoutListSerializer
        elif self.action == 'retrieve':
            return WorkoutDetailSerializer
        return WorkoutSerializer
    
    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsAdminUser()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=False, methods=['get'])
    def library(self, request):
        """Student's workout library - only assigned workouts"""
        if request.user.role != User.Role.STUDENT:
            return Response(
                {'detail': 'Endpoint apenas para alunos.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        queryset = self.get_queryset()
        
        # Apply filters from query params
        level = request.query_params.get('level')
        type_param = request.query_params.get('type')
        
        if level:
            queryset = queryset.filter(level=level)
        if type_param:
            queryset = queryset.filter(type=type_param)
        
        # Check if favorite
        from apps.progress.models import Favorite
        favorite_ids = Favorite.objects.filter(
            user=request.user
        ).values_list('workout_id', flat=True)
        
        serializer = WorkoutListSerializer(queryset, many=True)
        workouts_data = serializer.data
        
        # Add is_favorite flag
        for workout in workouts_data:
            workout['is_favorite'] = workout['id'] in [str(fid) for fid in favorite_ids]
        
        return Response({
            'workouts': workouts_data,
            'total': len(workouts_data)
        })
    
    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Mark workout as completed"""
        workout = self.get_object()
        
        # Check if student is assigned to this workout
        if request.user.role == User.Role.STUDENT:
            from apps.assignments.models import StudentAssignment
            if not StudentAssignment.objects.filter(
                user=request.user,
                workout=workout,
                status='active'
            ).exists():
                return Response(
                    {'detail': 'Você não tem acesso a este treino.'},
                    status=status.HTTP_403_FORBIDDEN
                )
        
        # Create progress record
        from apps.progress.models import WorkoutProgress
        from apps.progress.services import ProgressService
        
        duration_seconds = request.data.get('duration_seconds', workout.duration_minutes * 60)
        calories = request.data.get('calories', workout.calories_estimate or 0)
        
        progress = ProgressService.create_workout_progress(
            user=request.user,
            workout=workout,
            duration_seconds=duration_seconds,
            calories=calories
        )
        
        # Update assignment status
        if request.user.role == User.Role.STUDENT:
            assignment = StudentAssignment.objects.filter(
                user=request.user,
                workout=workout
            ).first()
            if assignment:
                assignment.status = 'completed'
                assignment.save()
        
        # Update streak
        ProgressService.update_streak(request.user)
        
        return Response({
            'message': 'Treino concluído com sucesso!',
            'progress_id': str(progress.id),
            'current_streak': request.user.current_streak
        })
    
    @action(detail=True, methods=['post'], url_path='favorite')
    def toggle_favorite(self, request, pk=None):
        """Toggle workout favorite status"""
        workout = self.get_object()
        
        if request.user.role != User.Role.STUDENT:
            return Response(
                {'detail': 'Apenas alunos podem favoritar treinos.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        from apps.progress.models import Favorite
        from apps.progress.services import ProgressService
        
        favorite = ProgressService.toggle_favorite(request.user, workout)
        
        return Response({
            'is_favorite': favorite is not None,
            'message': 'Treino adicionado aos favoritos!' if favorite else 'Treino removido dos favoritos.'
        })
    
    @action(detail=False, methods=['get'])
    def favorites(self, request):
        """Get user's favorite workouts"""
        if request.user.role != User.Role.STUDENT:
            return Response(
                {'detail': 'Endpoint apenas para alunos.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        from apps.progress.models import Favorite
        
        favorites = Favorite.objects.filter(
            user=request.user
        ).select_related('workout')
        
        workouts = [fav.workout for fav in favorites]
        serializer = WorkoutListSerializer(workouts, many=True)
        
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def admin_stats(self, request):
        """Admin statistics for workouts"""
        if request.user.role != User.Role.ADMIN:
            return Response(
                {'detail': 'Endpoint apenas para administradores.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        total_workouts = Workout.objects.count()
        active_workouts = Workout.objects.filter(is_active=True).count()
        
        workouts_by_type = Workout.objects.values('type').annotate(
            count=Count('id')
        ).order_by('-count')
        
        workouts_by_level = Workout.objects.values('level').annotate(
            count=Count('id')
        ).order_by('-count')
        
        most_used_workouts = Workout.objects.annotate(
            assignment_count=Count('assignments')
        ).order_by('-assignment_count')[:10]
        
        return Response({
            'total_workouts': total_workouts,
            'active_workouts': active_workouts,
            'by_type': list(workouts_by_type),
            'by_level': list(workouts_by_level),
            'most_used': [{'id': str(w.id), 'title': w.title, 'assignments_count': w.assignment_count} 
                          for w in most_used_workouts]
        })