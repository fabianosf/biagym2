from django.db import models
import uuid
from apps.users.models import User
from apps.programs.models import Program
from apps.workouts.models import Workout


class StudentAssignment(models.Model):
    class Status(models.TextChoices):
        ACTIVE = 'active', 'Ativo'
        COMPLETED = 'completed', 'Concluído'
        LOCKED = 'locked', 'Bloqueado'
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='assignments'
    )
    
    # Either program OR workout (or both for program assignment)
    program = models.ForeignKey(
        Program,
        on_delete=models.CASCADE,
        related_name='assignments',
        null=True,
        blank=True
    )
    
    workout = models.ForeignKey(
        Workout,
        on_delete=models.CASCADE,
        related_name='assignments',
        null=True,
        blank=True
    )
    
    assigned_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='assigned_content'
    )
    
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE
    )
    
    notes = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name_plural = 'Atribuições de Aluno'
        ordering = ['-created_at']
        unique_together = [['user', 'workout'], ['user', 'program']]
    
    def __str__(self):
        if self.workout:
            return f"{self.user.email} - {self.workout.title}"
        return f"{self.user.email} - {self.program.title}"
    
    def clean(self):
        from django.core.exceptions import ValidationError
        if not self.program and not self.workout:
            raise ValidationError("Deve atribuir pelo menos um programa ou treino.")