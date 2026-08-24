from django.db import models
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
        blank=True
    )
    
    title = models.CharField(max_length=200)
    description = models.TextField()
    instructions = models.TextField(blank=True, null=True)
    
    # Media
    video_url = models.URLField()
    thumbnail_url = models.URLField(blank=True, null=True)
    
    # Workout details
    duration_minutes = models.IntegerField()
    level = models.CharField(max_length=20, choices=Level.choices, default=Level.BEGINNER)
    calories_estimate = models.IntegerField(blank=True, null=True)
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.HOME)
    
    # Equipment as JSON array
    equipment = models.JSONField(default=list, blank=True)
    
    # Metadata
    created_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_workouts'
    )
    
    is_active = models.BooleanField(default=True)
    order = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['order', '-created_at']
        verbose_name_plural = 'Treinos'
    
    def __str__(self):
        return self.title
    
    @property
    def assigned_students_count(self):
        from apps.assignments.models import StudentAssignment
        return StudentAssignment.objects.filter(workout=self).count()
    
    @property
    def program_title(self):
        return self.program.title if self.program else None