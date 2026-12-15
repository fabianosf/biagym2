from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from .models import WorkoutProgress, Favorite
from .serializers import WorkoutProgressSerializer, FavoriteSerializer
from .services import ProgressService
from apps.users.permissions import IsAdminUser, IsStudentUser
from apps.users.models import User


class WorkoutProgressViewSet(viewsets.ModelViewSet):
    serializer_class = WorkoutProgressSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return WorkoutProgress.objects.none()
        user = self.request.user

        if user.role == User.Role.ADMIN:
            queryset = WorkoutProgress.objects.all()
            user_id = self.request.query_params.get('user')
            if user_id:
                queryset = queryset.filter(user_id=user_id)
        else:
            queryset = WorkoutProgress.objects.filter(user=user)

        return queryset.select_related('user', 'workout').order_by('-completed_at')

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'stats', 'history']:
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminUser()]

    @action(detail=False, methods=['get'])
    def stats(self, request):
        user_id = request.query_params.get('user')

        if user_id and request.user.role != User.Role.ADMIN:
            raise PermissionDenied('Apenas administradores podem consultar stats de outros usuários.')

        if request.user.role == User.Role.ADMIN and user_id:
            user = User.objects.get(id=user_id)
        else:
            user = request.user

        stats = ProgressService.get_user_stats(user)
        return Response(stats)

    @action(detail=False, methods=['get'])
    def history(self, request):
        user_id = request.query_params.get('user')
        days = serializers.IntegerField(min_value=1, max_value=366).run_validation(
            request.query_params.get('days', 30)
        )

        if user_id and request.user.role != User.Role.ADMIN:
            raise PermissionDenied('Apenas administradores podem consultar histórico de outros usuários.')

        if request.user.role == User.Role.ADMIN and user_id:
            user = User.objects.get(id=user_id)
        else:
            user = request.user

        history = ProgressService.get_workout_history(user, days)
        from apps.core.media_urls import resolve_media_url
        for items in history.values():
            for item in items:
                item['thumbnail_url'] = resolve_media_url(request, item.get('thumbnail_url'))
                item['video_url'] = resolve_media_url(request, item.get('video_url'))

        return Response({
            'history': history,
            'total_days': len(history),
        })


class FavoriteViewSet(viewsets.ModelViewSet):
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated, IsStudentUser]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Favorite.objects.none()
        from django.db.models import Q
        from apps.assignments.models import StudentAssignment

        assigned = StudentAssignment.objects.filter(
            user=self.request.user, status='active',
        )
        direct_ids = assigned.filter(workout__isnull=False).values_list('workout_id', flat=True)
        program_ids = assigned.filter(program__isnull=False).values_list('program_id', flat=True)

        return Favorite.objects.filter(
            user=self.request.user,
        ).filter(
            Q(workout_id__in=direct_ids) | Q(workout__program_id__in=program_ids),
        ).select_related('workout').order_by('-created_at')

    def perform_create(self, serializer):
        from apps.assignments.models import StudentAssignment
        from django.db.models import Q

        workout = serializer.validated_data['workout']
        qs = StudentAssignment.objects.filter(
            user=self.request.user,
            status='active',
        )
        if workout.program_id:
            assigned = qs.filter(Q(workout=workout) | Q(program_id=workout.program_id)).exists()
        else:
            assigned = qs.filter(workout=workout).exists()
        if not assigned:
            raise PermissionDenied('Só é possível favoritar treinos atribuídos a você.')
        serializer.save(user=self.request.user)

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'create', 'destroy']:
            return [IsAuthenticated(), IsStudentUser()]
        return [IsAuthenticated(), IsAdminUser()]
