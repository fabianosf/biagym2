from drf_spectacular.utils import extend_schema
from rest_framework import viewsets, status, generics, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from datetime import timedelta
from django.db.models import Count, Max
from apps.core.media_urls import resolve_media_url
from apps.progress.services import ProgressService

from .models import User, AccessCode
from .serializers import (
    UserSerializer, UserCreateSerializer, UserUpdateSerializer,
    AccessCodeSerializer, AccessCodeGenerateSerializer, LoginSerializer,
    SetPasswordWithCodeSerializer, LoginWithPasswordSerializer, issue_student_code,
)
from .permissions import IsAdminUser, IsOwnerOrAdmin, IsStudentUser
from .throttles import AuthAnonThrottle
from .jwt_cookies import build_session_response


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def initial(self, request, *args, **kwargs):
        if self.action in ('login_with_code', 'login_with_password', 'set_password_with_code'):
            from rest_framework.authentication import SessionAuthentication
            SessionAuthentication().enforce_csrf(request)
        return super().initial(request, *args, **kwargs)

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return User.objects.none()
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
        if self.action in ('login_with_code', 'login_with_password', 'set_password_with_code'):
            return [AllowAny()]
        if self.action == 'issue_code':
            return [IsAuthenticated(), IsAdminUser()]
        if self.action == 'create':
            return [IsAuthenticated(), IsAdminUser()]
        if self.action in ['list', 'destroy', 'update_status']:
            return [IsAuthenticated(), IsAdminUser()]
        if self.action in ['update', 'partial_update']:
            return [IsAuthenticated(), IsOwnerOrAdmin()]
        return [IsAuthenticated()]

    def get_object(self):
        obj = super().get_object()
        if self.action in ['update', 'partial_update', 'retrieve'] and self.request.user.role == User.Role.STUDENT:
            if obj != self.request.user:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied('Você não tem permissão para acessar este perfil.')
        return obj

    def retrieve(self, request, *args, **kwargs):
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
        if new_status == User.Status.BLOCKED:
            user.is_active = False
        elif new_status == User.Status.ACTIVE:
            user.is_active = True
        user.save()

        if new_status == User.Status.ACTIVE:
            from apps.notifications.services import NotificationService
            NotificationService.create_notification(
                user=user,
                title='Bem-vinda ao Mãe Atleta!',
                message='Sua conta foi ativada. Comece sua jornada fitness agora!',
                type='sistema',
            )

        serializer = self.get_serializer(user)
        return Response(serializer.data)

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated, IsOwnerOrAdmin])
    def progress(self, request, pk=None):
        user = self.get_object()

        from apps.progress.models import WorkoutProgress

        assigned_ids = ProgressService.assigned_workout_ids(user)
        completed_ids = ProgressService.distinct_completed_workout_ids(user, assigned_ids)
        total_assigned = len(assigned_ids)
        total_completed = len(completed_ids)

        sessions = (
            WorkoutProgress.objects.filter(user=user)
            .select_related('workout')
            .order_by('-completed_at')
        )
        finished_workouts = [
            {
                'id': str(item.id),
                'workout_id': str(item.workout_id),
                'workout_title': item.workout.title,
                'completed_at': item.completed_at.isoformat(),
                'duration_seconds': item.duration_seconds,
            }
            for item in sessions
        ]

        return Response({
            'user_id': str(user.id),
            'user_name': user.get_full_name(),
            'total_workouts_assigned': total_assigned,
            'total_workouts_completed': total_completed,
            'total_sessions': sessions.count(),
            'finished_workouts': finished_workouts,
            'completion_rate': round(
                (total_completed / total_assigned * 100) if total_assigned > 0 else 0, 2
            ),
            'current_streak': ProgressService.current_streak(user),
            'longest_streak': user.longest_streak,
        })

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def me(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

    def _session(self, user):
        return build_session_response(user)

    @action(detail=False, methods=['post'], permission_classes=[AllowAny],
            throttle_classes=[AuthAnonThrottle])
    def login_with_code(self, request):
        serializer = LoginSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.validated_data['user']
            if not user.must_set_password:
                return Response(
                    {
                        'non_field_errors': [
                            'Este código já foi usado. Entre com e-mail e senha, '
                            'ou peça um código novo ao treinador.'
                        ]
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            return Response({'must_set_password': True})

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'], permission_classes=[AllowAny],
            throttle_classes=[AuthAnonThrottle])
    def set_password_with_code(self, request):
        serializer = SetPasswordWithCodeSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return self._session(user)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['post'], permission_classes=[AllowAny],
            throttle_classes=[AuthAnonThrottle])
    def login_with_password(self, request):
        serializer = LoginWithPasswordSerializer(data=request.data)
        if serializer.is_valid():
            return self._session(serializer.validated_data['user'])
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated, IsAdminUser])
    def issue_code(self, request, pk=None):
        user = self.get_object()
        try:
            code = issue_student_code(user, request.user)
        except serializers.ValidationError as exc:
            return Response(exc.detail, status=status.HTTP_400_BAD_REQUEST)
        return Response({'issued_code': code})

    @action(detail=True, methods=['get'], permission_classes=[IsAuthenticated, IsOwnerOrAdmin])
    def assignments(self, request, pk=None):
        user = self.get_object()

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
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['is_used']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return AccessCode.objects.none()
        return AccessCode.objects.all().select_related('user', 'created_by').order_by('-created_at')

    @action(detail=False, methods=['post'], permission_classes=[IsAuthenticated, IsAdminUser])
    def generate(self, request):
        serializer = AccessCodeGenerateSerializer(
            data=request.data,
            context={'request': request},
        )
        if serializer.is_valid():
            codes = serializer.save()
            return Response(AccessCodeSerializer(codes, many=True).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated, IsAdminUser])
    def invalidate(self, request, pk=None):
        code = self.get_object()
        code.is_used = True
        code.save(update_fields=['is_used'])
        if code.user_id:
            linked = code.user
            if (linked.access_code or '').strip().upper() == (code.code or '').strip().upper():
                linked.access_code = None
                linked.save(update_fields=['access_code'])
        return Response({'detail': 'Código invalidado com sucesso.'})


class StudentDashboardView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated, IsStudentUser]

    @extend_schema(responses=dict)
    def get(self, request):
        user = request.user

        from apps.assignments.models import StudentAssignment
        from apps.notifications.models import Notification
        from apps.progress.models import WorkoutProgress

        assignments = StudentAssignment.objects.filter(
            user=user,
            status='active',
        ).select_related('program', 'workout')

        # --- Programs (deduplicated by program id) ---
        programs_data = []
        seen_program_ids = set()
        for a in assignments.filter(program__is_active=True):
            p = a.program
            if p and p.id not in seen_program_ids:
                seen_program_ids.add(p.id)
                programs_data.append({
                    'id': str(p.id),
                    'title': p.title,
                    'cover_image': resolve_media_url(request, p.cover_image),
                    'description': p.description,
                    'duration_weeks': p.duration_weeks,
                    'level': p.level,
                    'total_workouts': p.workouts.filter(is_active=True).count(),
                    'is_active': p.is_active,
                    'is_assigned': True,
                })

        # --- Workouts (deduplicated by workout id) ---
        workouts_data = []
        seen_workout_ids = set()
        for a in assignments.filter(workout__is_active=True).select_related('workout__program'):
            w = a.workout
            if w and w.id not in seen_workout_ids:
                seen_workout_ids.add(w.id)
                workouts_data.append({
                    'id': str(w.id),
                    'title': w.title,
                    'thumbnail_url': resolve_media_url(
                        request,
                        w.thumbnail_url or (w.program.cover_image if w.program else None),
                    ),
                    'duration_minutes': w.duration_minutes,
                    'level': w.level,
                    'type': w.type,
                    'calories_estimate': w.calories_estimate,
                    'video_url': resolve_media_url(request, w.video_url),
                    'description': w.description,
                    'equipment': w.equipment,
                    'is_assigned': True,
                })

        from apps.workouts.models import Workout
        if seen_program_ids:
            for w in Workout.objects.filter(
                program_id__in=seen_program_ids,
                is_active=True,
            ).select_related('program'):
                if w.id in seen_workout_ids:
                    continue
                seen_workout_ids.add(w.id)
                workouts_data.append({
                    'id': str(w.id),
                    'title': w.title,
                    'thumbnail_url': resolve_media_url(
                        request,
                        w.thumbnail_url or (w.program.cover_image if w.program else None),
                    ),
                    'duration_minutes': w.duration_minutes,
                    'level': w.level,
                    'type': w.type,
                    'calories_estimate': w.calories_estimate,
                    'video_url': resolve_media_url(request, w.video_url),
                    'description': w.description,
                    'equipment': w.equipment,
                    'is_assigned': True,
                })

        completed_ids = {
            str(wid) for wid in WorkoutProgress.objects.filter(
                user=user,
                workout_id__in=seen_workout_ids,
            ).values_list('workout_id', flat=True)
        }
        for item in workouts_data:
            item['is_completed'] = item['id'] in completed_ids

        next_workout = next((item for item in workouts_data if not item['is_completed']), None)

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
                'current_streak': ProgressService.current_streak(user),
            },
            'unread_notifications': unread_notifications,
        })


class AdminAnalyticsView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated, IsAdminUser]

    @extend_schema(responses=dict)
    def get(self, request):
        from apps.assignments.models import StudentAssignment
        from apps.programs.models import Program
        from apps.workouts.models import Workout
        from apps.progress.models import WorkoutProgress

        now = timezone.localtime()
        week_start = now - timedelta(days=7)
        month_start = now - timedelta(days=30)

        students = User.objects.filter(role=User.Role.STUDENT)
        total_students = students.count()
        active_students = students.filter(status=User.Status.ACTIVE).count()
        pending_students = students.filter(status=User.Status.PENDING).count()
        blocked_students = students.filter(status=User.Status.BLOCKED).count()

        assignments_qs = StudentAssignment.objects.all()
        total_assignments = assignments_qs.count()
        active_assignments = assignments_qs.filter(status='active').count()
        program_assignments = assignments_qs.filter(program__isnull=False).count()
        workout_assignments = assignments_qs.filter(workout__isnull=False).count()

        progress_qs = WorkoutProgress.objects.all()
        total_completions = progress_qs.count()
        completions_this_week = progress_qs.filter(completed_at__gte=week_start).count()
        completions_this_month = progress_qs.filter(completed_at__gte=month_start).count()

        active_student_ids = students.filter(status=User.Status.ACTIVE).values_list('id', flat=True)
        engaged_students = (
            progress_qs.filter(user_id__in=active_student_ids)
            .values('user_id')
            .distinct()
            .count()
        )
        engagement_rate = round(
            (engaged_students / active_students * 100) if active_students > 0 else 0,
            1,
        )

        codes_qs = AccessCode.objects.all()
        total_access_codes = codes_qs.count()
        used_access_codes = codes_qs.filter(is_used=True).count()

        # Signups last 6 weeks
        signups_by_week = []
        for i in range(5, -1, -1):
            start = (now - timedelta(days=now.weekday(), weeks=i)).replace(hour=0, minute=0, second=0, microsecond=0)
            end = start + timedelta(days=7)
            count = students.filter(created_at__gte=start, created_at__lt=end).count()
            signups_by_week.append({
                'label': start.strftime('%d/%m'),
                'count': count,
            })

        # Completions last 14 days
        completions_by_day = []
        for i in range(13, -1, -1):
            day = (now - timedelta(days=i)).date()
            count = progress_qs.filter(completed_at__date=day).count()
            completions_by_day.append({
                'date': day.isoformat(),
                'label': day.strftime('%d/%m'),
                'count': count,
            })

        workouts_by_level = list(
            Workout.objects.filter(is_active=True)
            .values('level')
            .annotate(count=Count('id'))
            .order_by('-count')
        )
        workouts_by_type = list(
            Workout.objects.filter(is_active=True)
            .values('type')
            .annotate(count=Count('id'))
            .order_by('-count')
        )

        top_students = list(
            progress_qs.values('user__id', 'user__first_name', 'user__last_name', 'user__email')
            .annotate(completions=Count('id'))
            .order_by('-completions')[:5]
        )
        top_students_data = [
            {
                'id': str(row['user__id']),
                'name': f"{row['user__first_name']} {row['user__last_name']}".strip() or row['user__email'],
                'email': row['user__email'],
                'completions': row['completions'],
            }
            for row in top_students
        ]

        popular_workouts = list(
            progress_qs.values('workout__id', 'workout__title')
            .annotate(completions=Count('id'))
            .order_by('-completions')[:5]
        )
        popular_workouts_data = [
            {
                'id': str(row['workout__id']),
                'title': row['workout__title'],
                'completions': row['completions'],
            }
            for row in popular_workouts
            if row['workout__id']
        ]

        recent_signups = list(
            students.order_by('-created_at')[:5].values(
                'id', 'email', 'first_name', 'last_name', 'status', 'created_at'
            )
        )
        for s in recent_signups:
            s['id'] = str(s['id'])

        activation_rate = round(
            (active_students / total_students * 100) if total_students > 0 else 0,
            1,
        )
        code_usage_rate = round(
            (used_access_codes / total_access_codes * 100) if total_access_codes > 0 else 0,
            1,
        )
        avg_workouts_per_program = round(
            Workout.objects.count() / Program.objects.count(), 1
        ) if Program.objects.count() > 0 else 0

        student_rows = list(
            students.order_by('first_name', 'last_name', 'email').values(
                'id', 'email', 'first_name', 'last_name',
            )
        )
        student_ids = [row['id'] for row in student_rows]
        progress_by_user = {
            row['user_id']: row
            for row in progress_qs.filter(user_id__in=student_ids)
            .values('user_id')
            .annotate(completions=Count('id'), last_completed_at=Max('completed_at'))
        }
        direct_workouts = {}
        programs_by_user = {}
        for row in StudentAssignment.objects.filter(
            user_id__in=student_ids,
            status='active',
        ).values('user_id', 'workout_id', 'program_id', 'workout__is_active', 'program__is_active'):
            if row['workout_id'] and row['workout__is_active']:
                direct_workouts.setdefault(row['user_id'], set()).add(row['workout_id'])
            if row['program_id'] and row['program__is_active']:
                programs_by_user.setdefault(row['user_id'], set()).add(row['program_id'])
        program_ids = {pid for ids in programs_by_user.values() for pid in ids}
        workouts_by_program = {}
        if program_ids:
            for program_id, workout_id in Workout.objects.filter(
                program_id__in=program_ids,
                is_active=True,
            ).values_list('program_id', 'id'):
                workouts_by_program.setdefault(program_id, set()).add(workout_id)

        student_followup = []
        for row in student_rows:
            assigned = set(direct_workouts.get(row['id'], ()))
            for program_id in programs_by_user.get(row['id'], ()):
                assigned.update(workouts_by_program.get(program_id, ()))
            progress_row = progress_by_user.get(row['id'], {})
            last_completed_at = progress_row.get('last_completed_at')
            if not assigned:
                situation = 'sem_atribuicao'
            elif last_completed_at and last_completed_at >= week_start:
                situation = 'em_dia'
            else:
                situation = 'sem_treinar'
            student_followup.append({
                'id': str(row['id']),
                'name': f"{row['first_name']} {row['last_name']}".strip() or row['email'],
                'email': row['email'],
                'assigned_workouts': len(assigned),
                'completions': progress_row.get('completions', 0),
                'last_completed_at': last_completed_at.isoformat() if last_completed_at else None,
                'situation': situation,
            })

        return Response({
            'total_students': total_students,
            'active_students': active_students,
            'pending_students': pending_students,
            'blocked_students': blocked_students,
            'total_programs': Program.objects.count(),
            'total_workouts': Workout.objects.count(),
            'total_assignments': total_assignments,
            'active_assignments': active_assignments,
            'program_assignments': program_assignments,
            'workout_assignments': workout_assignments,
            'total_access_codes': total_access_codes,
            'used_access_codes': used_access_codes,
            'total_completions': total_completions,
            'completions_this_week': completions_this_week,
            'completions_this_month': completions_this_month,
            'engagement_rate': engagement_rate,
            'engaged_students': engaged_students,
            'activation_rate': activation_rate,
            'code_usage_rate': code_usage_rate,
            'avg_workouts_per_program': avg_workouts_per_program,
            'signups_by_week': signups_by_week,
            'completions_by_day': completions_by_day,
            'workouts_by_level': workouts_by_level,
            'workouts_by_type': workouts_by_type,
            'top_students': top_students_data,
            'popular_workouts': popular_workouts_data,
            'recent_signups': recent_signups,
            'student_followup': student_followup,
        })
