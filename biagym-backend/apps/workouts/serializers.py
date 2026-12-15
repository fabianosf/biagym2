from rest_framework import serializers

from apps.core.media_urls import normalize_media_url_for_storage, resolve_media_url
from .models import Workout


class WorkoutSerializer(serializers.ModelSerializer):
    program_title = serializers.ReadOnlyField(source='program.title')
    created_by_name = serializers.SerializerMethodField()
    video_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = Workout
        fields = [
            'id', 'program', 'program_title', 'title', 'description', 'instructions',
            'video_url', 'thumbnail_url', 'duration_minutes', 'level',
            'calories_estimate', 'type', 'equipment',
            'created_by', 'created_by_name', 'is_active', 'order',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_created_by_name(self, obj) -> str | None:
        return obj.created_by.get_full_name() if obj.created_by else None

    def get_video_url(self, obj) -> str | None:
        request = self.context.get('request')
        if not request:
            return obj.video_url
        return resolve_media_url(request, obj.video_url)

    def get_thumbnail_url(self, obj) -> str | None:
        request = self.context.get('request')
        thumb = obj.thumbnail_url or (obj.program.cover_image if obj.program else None)
        if not request:
            return thumb
        return resolve_media_url(request, thumb)


class WorkoutCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Workout
        fields = [
            'id', 'program', 'title', 'description', 'instructions',
            'video_url', 'thumbnail_url', 'duration_minutes', 'level',
            'calories_estimate', 'type', 'equipment', 'is_active', 'order',
        ]
        read_only_fields = ['id']

    def validate_video_url(self, value):
        if not value or not str(value).strip():
            raise serializers.ValidationError('Vídeo é obrigatório.')
        request = self.context.get('request')
        normalized = (
            normalize_media_url_for_storage(request, str(value).strip())
            if request
            else str(value).strip()
        )
        if normalized and normalized.startswith('/'):
            raise serializers.ValidationError('URL do vídeo deve ser absoluta (http://...).')
        return normalized

    def validate_thumbnail_url(self, value):
        if not value:
            return value
        request = self.context.get('request')
        normalized = (
            normalize_media_url_for_storage(request, str(value).strip())
            if request
            else str(value).strip()
        )
        return normalized or None


class CompletionSerializer(serializers.Serializer):
    duration_seconds = serializers.IntegerField(min_value=1, max_value=86400, required=False)
    calories = serializers.IntegerField(min_value=0, max_value=100000, required=False)


class WorkoutDetailSerializer(serializers.ModelSerializer):
    is_completed = serializers.SerializerMethodField()

    def get_is_completed(self, obj) -> bool:
        request = self.context.get('request')
        return bool(request and obj.progress_records.filter(user=request.user).exists())

    program_title = serializers.ReadOnlyField(source='program.title')
    program_cover = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    video_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    is_assigned = serializers.SerializerMethodField()
    assignment_status = serializers.SerializerMethodField()

    class Meta:
        model = Workout
        fields = [
            'id', 'program', 'program_title', 'program_cover', 'title',
            'description', 'instructions',
            'video_url', 'thumbnail_url', 'duration_minutes', 'level',
            'calories_estimate', 'type', 'equipment',
            'created_by', 'created_by_name', 'is_active', 'order',
            'is_assigned', 'assignment_status', 'is_completed',
            'created_at', 'updated_at',
        ]

    def get_created_by_name(self, obj) -> str | None:
        return obj.created_by.get_full_name() if obj.created_by else None

    def get_program_cover(self, obj) -> str | None:
        request = self.context.get('request')
        cover = obj.program.cover_image if obj.program else None
        if not request:
            return cover
        return resolve_media_url(request, cover)

    def get_video_url(self, obj) -> str | None:
        request = self.context.get('request')
        if not request:
            return obj.video_url
        return resolve_media_url(request, obj.video_url)

    def get_thumbnail_url(self, obj) -> str | None:
        request = self.context.get('request')
        thumb = obj.thumbnail_url or (obj.program.cover_image if obj.program else None)
        if not request:
            return thumb
        return resolve_media_url(request, thumb)

    def get_is_assigned(self, obj) -> bool:
        request = self.context.get('request')
        if request and request.user and request.user.role == 'student':
            from apps.assignments.models import StudentAssignment
            direct = StudentAssignment.objects.filter(
                user=request.user,
                workout=obj,
                status='active',
            ).exists()
            via_program = bool(obj.program_id) and StudentAssignment.objects.filter(
                user=request.user,
                program_id=obj.program_id,
                status='active',
            ).exists()
            return direct or via_program
        return True

    def get_assignment_status(self, obj) -> str | None:
        request = self.context.get('request')
        if request and request.user and request.user.role == 'student':
            from apps.assignments.models import StudentAssignment
            from apps.progress.models import WorkoutProgress

            assignment = StudentAssignment.objects.filter(
                user=request.user,
                workout=obj,
            ).first()

            if assignment:
                if assignment.status == 'completed':
                    return 'completed'

                progress = WorkoutProgress.objects.filter(
                    user=request.user,
                    workout=obj,
                ).first()

                if progress:
                    return 'in_progress'
                return 'not_started'
        return None


class WorkoutListSerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()
    video_url = serializers.SerializerMethodField()
    program_cover = serializers.SerializerMethodField()
    program_title = serializers.ReadOnlyField(source='program.title')
    level_display = serializers.CharField(source='get_level_display', read_only=True)
    type_display = serializers.CharField(source='get_type_display', read_only=True)

    class Meta:
        model = Workout
        fields = [
            'id', 'title', 'thumbnail_url', 'video_url', 'program_cover', 'program_title',
            'duration_minutes', 'level', 'level_display', 'type', 'type_display',
            'calories_estimate', 'description', 'is_active', 'order',
        ]

    def get_thumbnail_url(self, obj) -> str | None:
        request = self.context.get('request')
        thumb = obj.thumbnail_url or (obj.program.cover_image if obj.program else None)
        if not request:
            return thumb
        return resolve_media_url(request, thumb)

    def get_video_url(self, obj) -> str | None:
        request = self.context.get('request')
        if not request:
            return obj.video_url
        return resolve_media_url(request, obj.video_url)

    def get_program_cover(self, obj) -> str | None:
        request = self.context.get('request')
        cover = obj.program.cover_image if obj.program else None
        if not request:
            return cover
        return resolve_media_url(request, cover)
