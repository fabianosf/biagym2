from datetime import timedelta

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from apps.users.models import User
from .models import Favorite, WorkoutProgress


class ProgressService:
    @staticmethod
    @transaction.atomic
    def create_workout_progress(user, workout, duration_seconds, calories=0, session_id=None):
        """Log a workout session and recompute streak (once)."""
        user = User.objects.select_for_update().get(pk=user.pk)
        if session_id:
            existing = WorkoutProgress.objects.filter(user=user, session_id=session_id).first()
            if existing:
                if existing.workout_id != workout.pk:
                    from rest_framework.exceptions import ValidationError
                    raise ValidationError('Sessão vinculada a outro treino.')
                return existing
        already_done = WorkoutProgress.objects.filter(user=user, workout=workout).exists()

        progress = WorkoutProgress.objects.create(
            user=user,
            workout=workout,
            session_id=session_id,
            duration_seconds=max(1, int(duration_seconds or 1)),
            calories=max(0, int(calories or 0)),
        )

        # Notify trainers only on the first canonical completion of this workout
        if user.role == User.Role.STUDENT and not already_done:
            from apps.notifications.services import NotificationService

            name = user.get_full_name() or user.email
            when = timezone.localtime(progress.completed_at).strftime('%d/%m/%Y %H:%M')
            admins = User.objects.filter(role=User.Role.ADMIN, is_active=True)
            for admin in admins:
                NotificationService.create_notification(
                    user=admin,
                    title='Treino concluído',
                    message=f'{name} concluiu {workout.title} em {when}.',
                    type='treino',
                    reference_id=str(user.id),
                )

        ProgressService.recompute_streak(user)
        return progress

    @staticmethod
    def recompute_streak(user):
        """
        Recompute current_streak from distinct calendar days with progress.
        Consecutive days ending on today (or yesterday if nothing today yet).
        """
        dates = list(
            WorkoutProgress.objects.filter(user=user)
            .dates('completed_at', 'day', order='DESC')
        )
        if not dates:
            user.current_streak = 0
            user.save(update_fields=['current_streak'])
            return 0

        today = timezone.localdate()
        yesterday = today - timedelta(days=1)

        # Streak must include today or yesterday (still open if user trains today next)
        if dates[0] not in (today, yesterday):
            user.current_streak = 0
            user.save(update_fields=['current_streak'])
            return 0

        streak = 1
        expected = dates[0] - timedelta(days=1)
        for day in dates[1:]:
            if day == expected:
                streak += 1
                expected = day - timedelta(days=1)
            elif day < expected:
                break

        previous = user.current_streak
        user.current_streak = streak
        update_fields = ['current_streak']
        if streak > (user.longest_streak or 0):
            user.longest_streak = streak
            update_fields.append('longest_streak')
        user.save(update_fields=update_fields)

        # Milestone only when streak newly reaches the threshold
        if streak in (7, 14, 30, 60, 90) and streak > previous:
            from apps.notifications.services import NotificationService

            NotificationService.create_notification(
                user=user,
                title=f'Sequência de {streak} dias!',
                message=f'Parabéns! Você completou {streak} dias consecutivos de treinos.',
                type='streak',
                reference_id=str(user.id),
            )

        return streak

    # Back-compat alias used by older callers
    update_streak = recompute_streak

    @staticmethod
    def assigned_workout_ids(user):
        from apps.commercial.access import student_workouts
        return set(student_workouts(user).values_list('id', flat=True))

    @staticmethod
    def distinct_completed_workout_ids(user, workout_ids=None):
        qs = WorkoutProgress.objects.filter(user=user)
        if workout_ids is not None:
            qs = qs.filter(workout_id__in=workout_ids)
        return set(qs.values_list('workout_id', flat=True).distinct())

    @staticmethod
    def toggle_favorite(user, workout):
        """Toggle workout favorite status (caller must ensure workout is assigned)."""
        from apps.commercial.access import student_workouts
        from rest_framework.exceptions import PermissionDenied
        if not student_workouts(user).filter(pk=workout.pk).exists():
            raise PermissionDenied('Só é possível favoritar treinos disponíveis a você.')

        favorite = Favorite.objects.filter(user=user, workout=workout).first()
        if favorite:
            favorite.delete()
            return None
        return Favorite.objects.create(user=user, workout=workout)

    @staticmethod
    def get_user_stats(user):
        """Get comprehensive user statistics (sessions + distinct workouts)."""
        total_sessions = WorkoutProgress.objects.filter(user=user).count()
        distinct_workouts = (
            WorkoutProgress.objects.filter(user=user).values('workout_id').distinct().count()
        )

        week_ago = timezone.now() - timedelta(days=7)
        workouts_this_week = (
            WorkoutProgress.objects.filter(user=user, completed_at__gte=week_ago)
            .values('workout_id')
            .distinct()
            .count()
        )

        month_ago = timezone.now() - timedelta(days=30)
        workouts_this_month = (
            WorkoutProgress.objects.filter(user=user, completed_at__gte=month_ago)
            .values('workout_id')
            .distinct()
            .count()
        )

        total_seconds = (
            WorkoutProgress.objects.filter(user=user).aggregate(total=Sum('duration_seconds'))['total']
            or 0
        )
        total_calories = (
            WorkoutProgress.objects.filter(user=user).aggregate(total=Sum('calories'))['total'] or 0
        )

        return {
            'total_workouts': distinct_workouts,
            'total_sessions': total_sessions,
            'workouts_this_week': workouts_this_week,
            'workouts_this_month': workouts_this_month,
            'total_hours': round(total_seconds / 3600, 1),
            'total_calories': total_calories,
            'current_streak': user.current_streak,
            'longest_streak': user.longest_streak,
        }

    @staticmethod
    def get_workout_history(user, days=30):
        """Get workout history grouped by date"""
        start_date = timezone.now() - timedelta(days=days)

        progress = (
            WorkoutProgress.objects.filter(user=user, completed_at__gte=start_date)
            .select_related('workout')
            .order_by('-completed_at')
        )

        history = {}
        for p in progress:
            date_str = p.completed_at.date().isoformat()
            history.setdefault(date_str, []).append(
                {
                    'id': str(p.id),
                    'workout_id': str(p.workout.id),
                    'workout_title': p.workout.title,
                    'thumbnail_url': p.workout.thumbnail_url,
                    'video_url': p.workout.video_url,
                    'duration_seconds': p.duration_seconds,
                    'calories': p.calories,
                    'completed_at': p.completed_at.isoformat(),
                }
            )

        return history
