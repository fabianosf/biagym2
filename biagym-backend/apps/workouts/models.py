from django.db import models
from django.db.models import Q, CheckConstraint
import uuid
from apps.users.models import User


class Workout(models.Model):
    class Level(models.TextChoices):
        BEGINNER = 'iniciante', 'Iniciante'
        INTERMEDIATE = 'intermediario', 'Intermediário'
        ADVANCED = 'avancado', 'Avançado'

    class Type(models.TextChoices):
        HOME = 'casa', 'Em Casa'
        GYM = 'academia', 'Academia'
        HIIT = 'hiit', 'HIIT'
        MOBILITY = 'mobilidade', 'Mobilidade'
        STRENGTH = 'forca', 'Força'
        CARDIO = 'cardio', 'Cardio'
        YOGA = 'yoga', 'Yoga'
        PILATES = 'pilates', 'Pilates'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    program = models.ForeignKey(
        'programs.Program',
        on_delete=models.CASCADE,
        related_name='workouts',
        null=True,
        blank=True,
        db_index=True,
    )

    title = models.CharField(max_length=200, db_index=True)
    description = models.TextField()
    instructions = models.TextField(blank=True, null=True)

    video_url = models.URLField(max_length=500)
    thumbnail_url = models.URLField(blank=True, null=True, max_length=500)

    duration_minutes = models.PositiveIntegerField()
    level = models.CharField(max_length=20, choices=Level.choices, default=Level.BEGINNER, db_index=True)
    calories_estimate = models.PositiveIntegerField(blank=True, null=True)
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.HOME, db_index=True)

    muscle = models.CharField(max_length=40, blank=True)
    equipment = models.JSONField(default=list, blank=True)

    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_workouts',
    )

    is_active = models.BooleanField(default=True, db_index=True)
    order = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']
        verbose_name_plural = 'Treinos'
        indexes = [
            models.Index(fields=['is_active', 'level', 'type'], name='workouts_filter_idx'),
            models.Index(fields=['program', 'order'], name='workouts_program_order_idx'),
            models.Index(fields=['created_by', '-created_at'], name='workouts_creator_idx'),
            models.Index(
                fields=['is_active', 'order'],
                name='workouts_active_order_idx',
                condition=Q(is_active=True),
            ),
        ]
        constraints = [
            CheckConstraint(
                check=Q(duration_minutes__gte=1),
                name='workouts_duration_positive',
            ),
            CheckConstraint(
                check=Q(calories_estimate__isnull=True) | Q(calories_estimate__gte=0),
                name='workouts_calories_non_negative',
            ),
        ]

    def __str__(self):
        return self.title

    @property
    def assigned_students_count(self):
        from apps.assignments.models import StudentAssignment
        return StudentAssignment.objects.filter(workout=self).count()

    @property
    def program_title(self):
        return self.program.title if self.program else None
