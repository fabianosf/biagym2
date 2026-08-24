from rest_framework import viewsets, status, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.utils import timezone

from .models import User, AccessCode
from .serializers import (
    UserSerializer, UserCreateSerializer, UserUpdateSerializer,
    AccessCodeSerializer, AccessCodeGenerateSerializer, LoginSerializer,
)
from .permissions import IsAdminUser, IsOwnerOrAdmin


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.ADMIN:
            qs = User.objects.all().order_by('-created_at')
            role_filter = self.request.query_params.get('role')
            if role_filter:
                qs = qs.filter(role=role_filter)
            search = self.request.query_params.get('search')
            if search:
                from django.db.models import Q
                qs = qs.filter(
                    Q(email__icontains=search) |
                    Q(first_name__icontains=search) |
                    Q(last_name__icontains=search)
                )
            status_filter = self.request.query_params.get('status')
            if status_filter:
                qs = qs.filter(status=status_filter)
            return qs
        return User.objects.filter(id=user.id)

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        return UserSerializer

    def get_permissions(self):
        if self.action in ['create', 'login_with_code']:
            return [AllowAny()]
        elif self.action in ['destroy', 'update_status']:
            return [IsAuthenticated(), IsAdminUser()]
        elif self.action in ['update', 'partial_update']:
            return [IsAuthenticated(), IsOwnerOrAdmin()]
        return [IsAuthenticated()]

    def retrieve(self, request, *args, **kwargs):
        obj = self.get_object()
        if request.user.role == User.Role.STUDENT and obj != request.user:
            return Response(
                {'detail': 'Você não tem permissão para ver este perfil.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().retrieve(request, *args, **kwargs)

    @action(detail=True, methods=['patch'], url_path='status',
            permission_classes=[IsAuthenticated, IsAdminUser])
    def update_status(self, request, pk=None):
        user = self.get_object()
        new_status = request.data.get('status')

        if new_status not in [User.Status.PENDING, User.Status.ACTIVE, User.Status.BLOCKED]:
            return Response(
                {'detail': 'Status inválido.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.status = new_status
        user.save()

        if new_status == User.Status.ACTIVE:
            from apps.notifications.services import NotificationService
            NotificationService.create_notification(
                user=user,
                title='Bem-vindo ao BiaGym!',
                message='Sua conta foi ativada. Comece sua jornada fitness agora!',
                type='sistema',
            )

        serializer = self.get_serializer(user)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def progress(self, request, pk=None):
        user = self.get_object()

        if request.user.role == User.Role.STUDENT and user != request.user:
            return Response(
                {'detail': 'Você não tem permissão.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        from apps.progress.models import WorkoutProgress
        from apps.assignments.models import StudentAssignment

        total_assigned = StudentAssignment.objects.filter(user=user).count()
        total_completed = WorkoutProgress.objects.filter(user=user).count()

        return Response({
            'user_id': str(user.id),
            'user_name': user.get_full_name(),
            'total_workouts_assigned': total_assigned,
            'total_workouts_completed': total_completed,
            'completion_rate': round(
                (total_completed / total_assigned * 100) if total_assigned > 0 else 0, 2
            ),
            'current_streak': user.current_streak,
            'longest_streak': user.longest_streak,
        })

    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def login_with_code(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']

            from rest_framework_simplejwt.tokens import RefreshToken
            refresh = RefreshToken.for_user(user)

            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': UserSerializer(user).data,
            })

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['get'])
    def assignments(self, request, pk=None):
        user = self.get_object()

        if request.user.role == User.Role.STUDENT and user != request.user:
            return Response(
                {'detail': 'Você não tem permissão.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        from apps.assignments.models import StudentAssignment
        from apps.assignments.serializers import StudentAssignmentSerializer

        assignments = StudentAssignment.objects.filter(user=user).select_related(
            'program', 'workout', 'assigned_by'
        )
        serializer = StudentAssignmentSerializer(assignments, many=True)
        return Response(serializer.data)


class AccessCodeViewSet(viewsets.ModelViewSet):
    serializer_class = AccessCodeSerializer
    permission_classes = [IsAuthenticated, IsAdminUser]

    def get_queryset(self):
        return AccessCode.objects.all().select_related('user', 'created_by').order_by('-created_at')

    @action(detail=False, methods=['post'])
    def generate(self, request):
        serializer = AccessCodeGenerateSerializer(
            data=request.data,
            context={'request': request},
        )
        if serializer.is_valid():
            codes = serializer.save()
            return Response(AccessCodeSerializer(codes, many=True).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def invalidate(self, request, pk=None):
        code = self.get_object()
        code.is_used = True
        code.save()
        return Response({'detail': 'Código invalidado com sucesso.'})


class StudentDashboardView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.role != User.Role.STUDENT:
            return Response(
                {'detail': 'Endpoint apenas para alunos.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        from apps.assignments.models import StudentAssignment
        from apps.notifications.models import Notification
        from apps.progress.models import WorkoutProgress

        # Get student's active assignments
        assignments = StudentAssignment.objects.filter(
            user=user,
            status='active',
        ).select_related('program', 'workout')

        # --- Programs ---
        programs_data = []
        for a in assignments.filter(program__isnull=False):
            p = a.program
            if p:
                programs_data.append({
                    'id': str(p.id),
                    'title': p.title,
                    'cover_image': p.cover_image,
                    'description': p.description,
                    'duration_weeks': p.duration_weeks,
                    'level': p.level,
                    'total_workouts': p.total_workouts,
                    'is_active': p.is_active,
                    'is_assigned': True,
                })

        # --- Workouts ---
        workouts_data = []
        for a in assignments.filter(workout__isnull=False):
            w = a.workout
            if w:
                workouts_data.append({
                    'id': str(w.id),
                    'title': w.title,
                    'thumbnail_url': w.thumbnail_url,
                    'duration_minutes': w.duration_minutes,
                    'level': w.level,
                    'type': w.type,
                    'calories_estimate': w.calories_estimate,
                    'video_url': w.video_url,
                    'description': w.description,
                    'equipment': w.equipment,
                    'is_assigned': True,
                })

        # --- Next recommended workout ---
        next_workout = None
        if workouts_data:
            next_workout = workouts_data[0]

        # --- Stats ---
        total_completed = WorkoutProgress.objects.filter(user=user).count()
        unread_notifications = Notification.objects.filter(user=user, is_read=False).count()

        return Response({
            'user': UserSerializer(user).data,
            'programs': programs_data,
            'workouts': workouts_data,
            'next_workout': next_workout,
            'stats': {
                'total_completed': total_completed,
                'current_streak': user.current_streak,
            },
            'unread_notifications': unread_notifications,
        })
