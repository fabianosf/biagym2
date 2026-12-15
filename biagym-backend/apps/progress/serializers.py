from rest_framework import serializers
from .models import WorkoutProgress, Favorite


class WorkoutProgressSerializer(serializers.ModelSerializer):
    user_email = serializers.ReadOnlyField(source='user.email')
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    workout_title = serializers.ReadOnlyField(source='workout.title')
    workout_thumbnail = serializers.ReadOnlyField(source='workout.thumbnail_url')
    
    class Meta:
        model = WorkoutProgress
        fields = [
            'id', 'user', 'user_email', 'user_name',
            'workout', 'workout_title', 'workout_thumbnail',
            'completed_at', 'duration_seconds', 'calories',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class FavoriteSerializer(serializers.ModelSerializer):
    workout_data = serializers.SerializerMethodField()
    
    class Meta:
        model = Favorite
        fields = ['id', 'user', 'workout', 'workout_data', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']
    
    def get_workout_data(self, obj) -> dict:
        from apps.workouts.serializers import WorkoutListSerializer
        return WorkoutListSerializer(obj.workout).data