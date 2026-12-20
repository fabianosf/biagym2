from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from apps.commercial.access import HasCommercialAccess, student_workouts
from django.db import transaction
from apps.commercial.models import WorkoutResume
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.db.models import Count

from .models import Workout
from .ordering import order_for_title
from .serializers import (
    WorkoutSerializer, WorkoutCreateSerializer,
    WorkoutDetailSerializer, WorkoutListSerializer,
)
from apps.users.permissions import IsAdminUser, IsStudentUser
from apps.users.models import User


class CompletionInput(serializers.Serializer):
    duration_seconds = serializers.IntegerField(min_value=1, max_value=86400, required=False)
    calories = serializers.IntegerField(min_value=0, max_value=10000, required=False)
    session_id = serializers.UUIDField(required=False)


class ResumeInput(serializers.Serializer):
    session_id = serializers.UUIDField()
    elapsed_seconds = serializers.IntegerField(min_value=0, max_value=86400)
    position_seconds = serializers.IntegerField(min_value=0, max_value=86400)


class ResumeOutput(serializers.ModelSerializer):
    class Meta:
        model = WorkoutResume
        fields = ['session_id', 'elapsed_seconds', 'position_seconds', 'updated_at']


class WorkoutViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, HasCommercialAccess]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['title', 'description']
    filterset_fields = ['level', 'type', 'program', 'is_active']
    ordering_fields = ['created_at', 'duration_minutes', 'title']
    ordering = ['order', '-created_at']

    def get_queryset(self):
        user = self.request.user

        if user.role == User.Role.ADMIN:
            return Workout.objects.all().select_related('program', 'created_by')

        return student_workouts(user).select_related('program', 'created_by')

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
        if self.action in ['library', 'complete', 'toggle_favorite', 'favorites', 'resume']:
            return [IsAuthenticated(), HasCommercialAccess(), IsStudentUser()]
        return [IsAuthenticated(), HasCommercialAccess()]

    def perform_create(self, serializer):
        title = serializer.validated_data.get('title', '')
        serializer.save(
            created_by=self.request.user,
            order=order_for_title(title),
        )

    def perform_update(self, serializer):
        if 'title' in serializer.validated_data:
            serializer.save(order=order_for_title(
                serializer.validated_data['title'],
                exclude_pk=serializer.instance.pk,
            ))
            return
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
        favorite_ids = {str(i) for i in Favorite.objects.filter(user=request.user).values_list('workout_id', flat=True)}
        completed_ids = {str(i) for i in WorkoutProgress.objects.filter(user=request.user).values_list('workout_id', flat=True)}

        serializer = WorkoutListSerializer(
            queryset, many=True, context={'request': request},
        )
        workouts_data = serializer.data

        for workout in workouts_data:
            workout['is_favorite'] = str(workout['id']) in favorite_ids
            workout['is_completed'] = str(workout['id']) in completed_ids

        return Response({
            'workouts': workouts_data,
            'total': len(workouts_data),
        })

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        workout = self.get_object()

        from apps.progress.services import ProgressService

        data = CompletionInput(data=request.data)
        data.is_valid(raise_exception=True)
        session_id = data.validated_data.get('session_id')
        with transaction.atomic():
            progress = ProgressService.create_workout_progress(
                user=request.user, workout=workout,
                duration_seconds=data.validated_data.get('duration_seconds', workout.duration_minutes * 60),
                calories=data.validated_data.get('calories', workout.calories_estimate or 0),
                session_id=session_id,
            )
            resume = WorkoutResume.objects.filter(user=request.user, workout=workout)
            if session_id:
                resume = resume.filter(session_id=session_id)
            resume.delete()

        request.user.refresh_from_db(fields=['current_streak', 'longest_streak'])

        return Response({
            'message': 'Treino concluído com sucesso!',
            'progress_id': str(progress.id),
            'current_streak': request.user.current_streak,
        })

    @action(detail=True, methods=['get', 'put'], url_path='resume')
    def resume(self, request, pk=None):
        workout = self.get_object()
        if request.method == 'PUT':
            from apps.progress.models import WorkoutProgress
            data = ResumeInput(data=request.data)
            data.is_valid(raise_exception=True)
            values = data.validated_data
            with transaction.atomic():
                User.objects.select_for_update().get(pk=request.user.pk)
                if WorkoutProgress.objects.filter(user=request.user, session_id=values['session_id']).exists():
                    return Response({'detail': 'Sessão já concluída.'}, status=409)
                row, _ = WorkoutResume.objects.update_or_create(user=request.user, workout=workout, defaults=values)
        else:
            row = WorkoutResume.objects.filter(user=request.user, workout=workout).first()
        return Response({'resume': ResumeOutput(row).data if row else None})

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
