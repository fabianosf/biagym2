from rest_framework import serializers
from .models import StudentAssignment
from apps.programs.serializers import ProgramSerializer
from apps.workouts.serializers import WorkoutListSerializer


def send_assignment_notification(assignment):
    """Notify student about a new program or workout assignment."""
    if assignment.program:
        title = f"Novo programa disponível: {assignment.program.title}"
        message = f"Você recebeu o programa {assignment.program.title}. Acesse e comece agora!"
        ref_id = str(assignment.program.id)
        notif_type = 'programa'
    else:
        title = f"Novo treino disponível: {assignment.workout.title}"
        message = f"Você recebeu o treino {assignment.workout.title}. Acesse e comece agora!"
        ref_id = str(assignment.workout.id)
        notif_type = 'treino'

    from apps.notifications.services import NotificationService
    NotificationService.create_notification(
        user=assignment.user,
        title=title,
        message=message,
        type=notif_type,
        reference_id=ref_id
    )


class StudentAssignmentSerializer(serializers.ModelSerializer):
    user_email = serializers.ReadOnlyField(source='user.email')
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_avatar = serializers.ReadOnlyField(source='user.avatar_url')
    assigned_by_name = serializers.CharField(source='assigned_by.get_full_name', read_only=True)
    
    program_data = ProgramSerializer(source='program', read_only=True)
    workout_data = WorkoutListSerializer(source='workout', read_only=True)
    
    class Meta:
        model = StudentAssignment
        fields = [
            'id', 'user', 'user_email', 'user_name', 'user_avatar',
            'program', 'program_data',
            'workout', 'workout_data',
            'assigned_by', 'assigned_by_name',
            'status', 'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class StudentAssignmentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentAssignment
        fields = [
            'user', 'program', 'workout', 
            'assigned_by', 'status', 'notes'
        ]
    
    def validate(self, attrs):
        if not attrs.get('program') and not attrs.get('workout'):
            raise serializers.ValidationError(
                "Deve atribuir pelo menos um programa ou treino."
            )
        return attrs

    def create(self, validated_data):
        assignment = StudentAssignment.objects.create(**validated_data)
        send_assignment_notification(assignment)
        return assignment


class BulkAssignmentSerializer(serializers.Serializer):
    user_ids = serializers.ListField(child=serializers.UUIDField())
    program_ids = serializers.ListField(child=serializers.UUIDField(), required=False)
    workout_ids = serializers.ListField(child=serializers.UUIDField(), required=False)
    notes = serializers.CharField(required=False, allow_blank=True)
    
    def validate(self, attrs):
        from apps.users.models import User
        from apps.programs.models import Program
        from apps.workouts.models import Workout

        for name, qs in (
            ('user_ids', User.objects.filter(role=User.Role.STUDENT)),
            ('program_ids', Program.objects.all()),
            ('workout_ids', Workout.objects.all()),
        ):
            ids = set(attrs.get(name, []))
            if (name == 'user_ids' and not ids) or qs.filter(pk__in=ids).count() != len(ids):
                raise serializers.ValidationError({name: 'Confira os itens selecionados.'})
        if not attrs.get('program_ids') and not attrs.get('workout_ids'):
            raise serializers.ValidationError(
                "Deve fornecer pelo menos programas ou treinos para atribuir."
            )
        return attrs