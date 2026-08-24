from django.db import models
import uuid
from apps.users.models import User
from apps.workouts.models import Workout


class WorkoutProgress(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='workout_progress'
    )
    workout = models.ForeignKey(
        Workout,
        on_delete=models.CASCADE,
        related_name='progress_records'
    )
    
    completed_at = models.DateTimeField(auto_now_add=True)
    duration_seconds = models.IntegerField()
    calories = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name_plural = 'Progresso de Treinos'
        ordering = ['-completed_at']
        unique_together = [['user', 'workout', 'completed_at']]
    
    def __str__(self):
        return f"{self.user.email} - {self.workout.title}"


class Favorite(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='favorites'
    )
    workout = models.ForeignKey(
        Workout,
        on_delete=models.CASCADE,
        related_name='favorited_by'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name_plural = 'Favoritos'
        ordering = ['-created_at']
        unique_together = [['user', 'workout']]
    
    def __str__(self):
        return f"{self.user.email} - {self.workout.title}"