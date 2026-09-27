from datetime import datetime, timedelta
from django.utils import timezone
from django.db.models import Count, Max, Sum
from .models import WorkoutProgress, Favorite
from apps.users.models import User


class ProgressService:
    @staticmethod
    def create_workout_progress(user, workout, duration_seconds, calories=0):
        """Create a workout progress record"""
        progress = WorkoutProgress.objects.create(
            user=user,
            workout=workout,
            duration_seconds=duration_seconds,
            calories=calories
        )

        if user.role == User.Role.STUDENT:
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
        
        # Check for streak achievement
        ProgressService.update_streak(user)
        
        return progress
    
    @staticmethod
    def update_streak(user):
        """Update user's streak based on workout history"""
        today = timezone.now().date()
        yesterday = today - timedelta(days=1)
        
        # Check if user completed a workout today
        completed_today = WorkoutProgress.objects.filter(
            user=user,
            completed_at__date=today
        ).exists()
        
        if not completed_today:
            return user.current_streak
        
        # Check if user completed yesterday
        completed_yesterday = WorkoutProgress.objects.filter(
            user=user,
            completed_at__date=yesterday
        ).exists()
        
        if completed_yesterday:
            # Increment streak
            user.current_streak += 1
        else:
            # Check if completed earlier than yesterday - reset streak
            completed_earlier = WorkoutProgress.objects.filter(
                user=user,
                completed_at__date__lt=yesterday
            ).exists()
            
            if completed_earlier:
                # Start new streak
                user.current_streak = 1
            else:
                # First workout
                user.current_streak = 1
        
        # Update longest streak
        if user.current_streak > user.longest_streak:
            user.longest_streak = user.current_streak
        
        user.save()
        
        # Check for milestone notifications
        if user.current_streak in [7, 14, 30, 60, 90]:
            from apps.notifications.services import NotificationService
            NotificationService.create_notification(
                user=user,
                title=f'🔥 Sequência de {user.current_streak} dias!',
                message=f'Parabéns! Você completou {user.current_streak} dias consecutivos de treinos.',
                type='streak',
                reference_id=str(user.id)
            )
        
        return user.current_streak
    
    @staticmethod
    def toggle_favorite(user, workout):
        """Toggle workout favorite status (caller must ensure workout is assigned)."""
        from django.db.models import Q
        from apps.assignments.models import StudentAssignment
        from rest_framework.exceptions import PermissionDenied

        qs = StudentAssignment.objects.filter(user=user, status='active')
        if workout.program_id:
            assigned = qs.filter(Q(workout=workout) | Q(program_id=workout.program_id)).exists()
        else:
            assigned = qs.filter(workout=workout).exists()
        if not assigned:
            raise PermissionDenied('Só é possível favoritar treinos atribuídos a você.')

        favorite = Favorite.objects.filter(
            user=user,
            workout=workout
        ).first()

        if favorite:
            favorite.delete()
            return None
        favorite = Favorite.objects.create(
            user=user,
            workout=workout
        )
        return favorite
    
    @staticmethod
    def get_user_stats(user):
        """Get comprehensive user statistics"""
        total_workouts = WorkoutProgress.objects.filter(user=user).count()
        
        # This week
        week_ago = timezone.now() - timedelta(days=7)
        workouts_this_week = WorkoutProgress.objects.filter(
            user=user,
            completed_at__gte=week_ago
        ).count()
        
        # This month
        month_ago = timezone.now() - timedelta(days=30)
        workouts_this_month = WorkoutProgress.objects.filter(
            user=user,
            completed_at__gte=month_ago
        ).count()
        
        # Total time
        total_seconds = WorkoutProgress.objects.filter(user=user).aggregate(
            total=Sum('duration_seconds')
        )['total'] or 0
        total_hours = total_seconds / 3600
        
        # Total calories
        total_calories = WorkoutProgress.objects.filter(user=user).aggregate(
            total=Sum('calories')
        )['total'] or 0
        
        return {
            'total_workouts': total_workouts,
            'workouts_this_week': workouts_this_week,
            'workouts_this_month': workouts_this_month,
            'total_hours': round(total_hours, 1),
            'total_calories': total_calories,
            'current_streak': user.current_streak,
            'longest_streak': user.longest_streak
        }
    
    @staticmethod
    def get_workout_history(user, days=30):
        """Get workout history grouped by date"""
        start_date = timezone.now() - timedelta(days=days)
        
        progress = WorkoutProgress.objects.filter(
            user=user,
            completed_at__gte=start_date
        ).select_related('workout').order_by('-completed_at')
        
        # Group by date
        history = {}
        for p in progress:
            date_str = p.completed_at.date().isoformat()
            if date_str not in history:
                history[date_str] = []
            
            history[date_str].append({
                'id': str(p.id),
                'workout_id': str(p.workout.id),
                'workout_title': p.workout.title,
                'thumbnail_url': p.workout.thumbnail_url,
                'video_url': p.workout.video_url,
                'duration_seconds': p.duration_seconds,
                'calories': p.calories,
                'completed_at': p.completed_at.isoformat()
            })
        
        return history