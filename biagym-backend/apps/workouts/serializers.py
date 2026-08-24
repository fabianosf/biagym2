from rest_framework import serializers
from .models import Workout


class WorkoutSerializer(serializers.ModelSerializer):
    program_title = serializers.ReadOnlyField(source='program.title')
    created_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Workout
        fields = [
            'id', 'program', 'program_title', 'title', 'description', 'instructions',
            'video_url', 'thumbnail_url', 'duration_minutes', 'level', 
            'calories_estimate', 'type', 'equipment',
            'created_by', 'created_by_name', 'is_active', 'order',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj):
        return obj.created_by.get_full_name() if obj.created_by else None


class WorkoutCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Workout
        fields = [
            'program', 'title', 'description', 'instructions',
            'video_url', 'thumbnail_url', 'duration_minutes', 'level',
            'calories_estimate', 'type', 'equipment', 'is_active', 'order'
        ]


class WorkoutDetailSerializer(serializers.ModelSerializer):
    program_title = serializers.ReadOnlyField(source='program.title')
    program_cover = serializers.ReadOnlyField(source='program.cover_image')
    created_by_name = serializers.SerializerMethodField()
    
    # Check if workout is assigned to current user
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
            'is_assigned', 'assignment_status',
            'created_at', 'updated_at'
        ]
    
    def get_created_by_name(self, obj):
        return obj.created_by.get_full_name() if obj.created_by else None
    
    def get_is_assigned(self, obj):
        request = self.context.get('request')
        if request and request.user and request.user.role == 'student':
            from apps.assignments.models import StudentAssignment
            return StudentAssignment.objects.filter(
                user=request.user,
                workout=obj,
                status='active'
            ).exists()
        return True  # Admin sees all
    
    def get_assignment_status(self, obj):
        request = self.context.get('request')
        if request and request.user and request.user.role == 'student':
            from apps.assignments.models import StudentAssignment
            from apps.progress.models import WorkoutProgress
            
            assignment = StudentAssignment.objects.filter(
                user=request.user,
                workout=obj
            ).first()
            
            if assignment:
                if assignment.status == 'completed':
                    return 'completed'
                
                # Check if progress exists
                progress = WorkoutProgress.objects.filter(
                    user=request.user,
                    workout=obj
                ).first()
                
                if progress:
                    return 'in_progress'
                return 'not_started'
        return None


class WorkoutListSerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()
    level_display = serializers.CharField(source='get_level_display', read_only=True)
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    
    class Meta:
        model = Workout
        fields = [
            'id', 'title', 'thumbnail_url', 'duration_minutes', 
            'level', 'level_display', 'type', 'type_display',
            'calories_estimate'
        ]
    
    def get_thumbnail_url(self, obj):
        return obj.thumbnail_url or obj.program.cover_image if obj.program else None