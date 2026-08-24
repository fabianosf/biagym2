from django.contrib import admin
from .models import Program


@admin.register(Program)
class ProgramAdmin(admin.ModelAdmin):
    list_display = ['title', 'level', 'duration_weeks', 'is_active', 'total_workouts', 'created_at']
    list_filter = ['level', 'is_active', 'created_at']
    search_fields = ['title', 'description']
    ordering = ['-created_at']
    readonly_fields = ['created_at', 'updated_at', 'total_workouts', 'assigned_students_count']
    
    fieldsets = (
        (None, {'fields': ('title', 'description', 'cover_image')}),
        ('Detalhes', {'fields': ('duration_weeks', 'level', 'order', 'is_active')}),
        ('Metadados', {'fields': ('created_by', 'total_workouts', 'assigned_students_count')}),
        ('Datas', {'fields': ('created_at', 'updated_at')}),
    )
    
    def save_model(self, request, obj, form, change):
        if not change:
            obj.created_by = request.user
        super().save_model(request, obj, form, change)