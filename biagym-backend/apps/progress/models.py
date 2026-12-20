from django.db import models
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db.models import Q, CheckConstraint, UniqueConstraint
import uuid
from apps.users.models import User
from apps.workouts.models import Workout


class WorkoutProgress(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='workout_progress',
        db_index=True,
    )
    workout = models.ForeignKey(
        Workout,
        on_delete=models.CASCADE,
        related_name='progress_records',
        db_index=True,
    )

    session_id = models.UUIDField(null=True, blank=True)
    completed_at = models.DateTimeField(default=timezone.now, db_index=True)
    duration_seconds = models.PositiveIntegerField()
    calories = models.PositiveIntegerField(default=0)
    rating = models.SmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    notes = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Progresso de Treinos'
        ordering = ['-completed_at']
        indexes = [
            models.Index(fields=['user', '-completed_at'], name='progress_user_date_idx'),
            models.Index(fields=['user', 'workout'], name='progress_user_workout_idx'),
            models.Index(fields=['-completed_at'], name='progress_date_idx'),
            models.Index(fields=['user', 'completed_at'], name='progress_user_asc_date_idx'),
        ]
        constraints = [
            UniqueConstraint(fields=['user', 'session_id'], name='unique_workout_completion_session'),
            CheckConstraint(
                check=Q(duration_seconds__gte=1),
                name='progress_duration_positive',
            ),
            CheckConstraint(
                check=Q(rating__isnull=True) | (Q(rating__gte=1) & Q(rating__lte=5)),
                name='progress_rating_range',
            ),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.workout.title}"


class Favorite(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='favorites',
        db_index=True,
    )
    workout = models.ForeignKey(
        Workout,
        on_delete=models.CASCADE,
        related_name='favorited_by',
        db_index=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Favoritos'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', '-created_at'], name='favorites_user_date_idx'),
        ]
        constraints = [
            UniqueConstraint(
                fields=['user', 'workout'],
                name='favorites_unique_user_workout',
            ),
        ]

    def __str__(self):
        return f"{self.user.email} - {self.workout.title}"
