from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.db.models import Count

from .models import Workout
from .ordering import order_for_title
from .serializers import (
    WorkoutSerializer, WorkoutCreateSerializer,
    WorkoutDetailSerializer, WorkoutListSerializer, CompletionSerializer,
)
from apps.users.permissions import IsAdminUser, IsStudentUser
from apps.users.models import User


class WorkoutViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['title', 'description']
    filterset_fields = ['level', 'type', 'program', 'is_active']
    ordering_fields = ['created_at', 'duration_minutes', 'title']
    ordering = ['order', '-created_at']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Workout.objects.none()
        user = self.request.user

        if user.role == User.Role.ADMIN:
            return Workout.objects.all().select_related('program', 'created_by')

        from django.db.models import Q
        from apps.assignments.models import StudentAssignment

        assigned = StudentAssignment.objects.filter(user=user, status='active')
        direct_ids = assigned.filter(workout__isnull=False).values_list('workout_id', flat=True)
        program_ids = assigned.filter(program__is_active=True).values_list('program_id', flat=True)

        return Workout.objects.filter(
            Q(id__in=direct_ids) | Q(program_id__in=program_ids),
            is_active=True,
        ).select_related('program', 'created_by').distinct()

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return WorkoutCreateSerializer
        if self.action == 'list':
            return WorkoutListSerializer
        if self.action == 'retrieve':
            return WorkoutDetailSerializer
        return WorkoutSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'admin_stats']:
            return [IsAuthenticated(), IsAdminUser()]
        if self.action in ['library', 'complete', 'toggle_favorite', 'favorites']:
            return [IsAuthenticated(), IsStudentUser()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        if 'order' in serializer.validated_data:
            serializer.save(created_by=self.request.user)
            return
        title = serializer.validated_data.get('title', '')
        serializer.save(
            created_by=self.request.user,
            order=order_for_title(title),
        )

    def perform_update(self, serializer):
        # An edit must preserve the trainer's order even when the title changes.
        serializer.save()

    @action(detail=False, methods=['get'])
    def library(self, request):
        queryset = self.get_queryset()

        level = request.query_params.get('level')
        type_param = request.query_params.get('type')

        if level:
            queryset = queryset.filter(level=level)
        if type_param:
            queryset = queryset.filter(type=type_param)

        from apps.progress.models import Favorite, WorkoutProgress
        favorite_ids = Favorite.objects.filter(
            user=request.user,
        ).values_list('workout_id', flat=True)
        completed_ids = set(
            WorkoutProgress.objects.filter(user=request.user).values_list('workout_id', flat=True)
        )

        serializer = WorkoutListSerializer(
            queryset, many=True, context={'request': request},
        )
        workouts_data = serializer.data

        favorite_ids = {str(fid) for fid in favorite_ids}
        completed_ids = {str(wid) for wid in completed_ids}
        for workout in workouts_data:
            workout['is_favorite'] = workout['id'] in favorite_ids
            workout['is_completed'] = workout['id'] in completed_ids

        return Response({
            'workouts': workouts_data,
            'total': len(workouts_data),
        })

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        workout = self.get_object()

        from apps.progress.services import ProgressService

        payload = CompletionSerializer(data=request.data)
        payload.is_valid(raise_exception=True)
        duration_seconds = payload.validated_data.get('duration_seconds', workout.duration_minutes * 60)
        calories = payload.validated_data.get('calories', workout.calories_estimate or 0)

        progress = ProgressService.create_workout_progress(
            user=request.user,
            workout=workout,
            duration_seconds=duration_seconds,
            calories=calories,
        )

        request.user.refresh_from_db(fields=['current_streak', 'longest_streak'])

        return Response({
            'message': 'Treino concluído com sucesso!',
            'progress_id': str(progress.id),
            'current_streak': request.user.current_streak,
        })

    @action(detail=True, methods=['post'], url_path='favorite')
    def toggle_favorite(self, request, pk=None):
        workout = self.get_object()

        from apps.progress.services import ProgressService

        # get_object uses get_queryset — students only see assigned workouts (404 otherwise)
        favorite = ProgressService.toggle_favorite(request.user, workout)

        return Response({
            'is_favorite': favorite is not None,
            'message': 'Treino adicionado aos favoritos!' if favorite else 'Treino removido dos favoritos.',
        })

    @action(detail=False, methods=['get'])
    def favorites(self, request):
        from apps.progress.models import Favorite

        assigned_ids = self.get_queryset().values_list('id', flat=True)
        favorites = Favorite.objects.filter(
            user=request.user,
            workout_id__in=assigned_ids,
        ).select_related('workout')

        workouts = [fav.workout for fav in favorites]
        serializer = WorkoutListSerializer(
            workouts, many=True, context={'request': request},
        )

        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def admin_stats(self, request):
        total_workouts = Workout.objects.count()
        active_workouts = Workout.objects.filter(is_active=True).count()

        workouts_by_type = Workout.objects.values('type').annotate(
            count=Count('id'),
        ).order_by('-count')

        workouts_by_level = Workout.objects.values('level').annotate(
            count=Count('id'),
        ).order_by('-count')

        most_used_workouts = Workout.objects.annotate(
            assignment_count=Count('assignments'),
        ).order_by('-assignment_count')[:10]

        return Response({
            'total_workouts': total_workouts,
            'active_workouts': active_workouts,
            'by_type': list(workouts_by_type),
            'by_level': list(workouts_by_level),
            'most_used': [
                {'id': str(w.id), 'title': w.title, 'assignments_count': w.assignment_count}
                for w in most_used_workouts
            ],
        })
