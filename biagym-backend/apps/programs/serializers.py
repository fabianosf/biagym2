from rest_framework import serializers

from apps.core.media_urls import resolve_media_url
from .models import Program


class ProgramSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    total_workouts = serializers.SerializerMethodField()

    def get_total_workouts(self, obj) -> int:
        return obj.workouts.filter(is_active=True).count()

    assigned_students_count = serializers.ReadOnlyField()
    cover_image = serializers.SerializerMethodField()
    preview_video = serializers.SerializerMethodField()

    class Meta:
        model = Program
        fields = [
            'id', 'title', 'description', 'cover_image',
            'duration_weeks', 'level',
            'created_by', 'created_by_name',
            'is_active', 'order',
            'total_workouts', 'assigned_students_count', 'preview_video',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj) -> str | None:
        return obj.created_by.get_full_name() if obj.created_by else None

    def get_cover_image(self, obj) -> str | None:
        request = self.context.get('request')
        if not request:
            return obj.cover_image
        return resolve_media_url(request, obj.cover_image)

    def get_preview_video(self, obj) -> str | None:
        workout = obj.workouts.filter(is_active=True).order_by('order').first()
        if not workout or not workout.video_url:
            return None
        request = self.context.get('request')
        if not request:
            return workout.video_url
        return resolve_media_url(request, workout.video_url)


class ProgramDetailSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    total_workouts = serializers.SerializerMethodField()

    def get_total_workouts(self, obj) -> int:
        return obj.workouts.filter(is_active=True).count()

    workouts = serializers.SerializerMethodField()
    assigned_students_count = serializers.ReadOnlyField()
    cover_image = serializers.SerializerMethodField()
    
    # For students - check if assigned
    is_assigned = serializers.SerializerMethodField()
    progress_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = Program
        fields = [
            'id', 'title', 'description', 'cover_image',
            'duration_weeks', 'level',
            'created_by', 'created_by_name',
            'is_active', 'order',
            'total_workouts', 'assigned_students_count',
            'workouts', 'is_assigned', 'progress_percentage',
            'created_at', 'updated_at'
        ]
    
    def get_created_by_name(self, obj) -> str | None:
        return obj.created_by.get_full_name() if obj.created_by else None

    def get_cover_image(self, obj) -> str | None:
        request = self.context.get('request')
        if not request:
            return obj.cover_image
        return resolve_media_url(request, obj.cover_image)

    def get_workouts(self, obj) -> list[dict]:
        from apps.workouts.serializers import WorkoutListSerializer
        workouts = obj.workouts.filter(is_active=True).order_by('order')
        return WorkoutListSerializer(workouts, many=True, context=self.context).data
    
    def get_is_assigned(self, obj) -> bool:
        request = self.context.get('request')
        if request and request.user and request.user.role == 'student':
            from apps.assignments.models import StudentAssignment
            return StudentAssignment.objects.filter(
                user=request.user,
                program=obj,
                status='active'
            ).exists()
        return True
    
    def get_progress_percentage(self, obj) -> float:
        request = self.context.get('request')
        if not request or request.user.role != 'student':
            return 0
        from apps.progress.models import WorkoutProgress

        active = obj.workouts.filter(is_active=True)
        total = active.count()
        if not total:
            return 0
        completed = WorkoutProgress.objects.filter(
            user=request.user, workout__in=active
        ).order_by().values('workout_id').distinct().count()
        return round(100 * completed / total, 1)


class ProgramCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Program
        fields = [
            'id', 'title', 'description', 'cover_image',
            'duration_weeks', 'level', 'is_active', 'order'
        ]
        read_only_fields = ['id']