from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, AccessCode


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['email', 'get_full_name', 'role', 'status', 'current_streak', 'created_at']
    list_filter = ['role', 'status', 'created_at']
    search_fields = ['email', 'first_name', 'last_name']
    ordering = ['-created_at']
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Informações Pessoais', {'fields': ('first_name', 'last_name', 'avatar_url', 'phone', 'birth_date')}),
        ('Role e Status', {'fields': ('role', 'status', 'access_code')}),
        ('Dados do Aluno', {'fields': ('weight', 'height', 'fitness_goal')}),
        ('Streak', {'fields': ('current_streak', 'longest_streak')}),
        ('Datas', {'fields': ('created_at', 'updated_at')}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'password1', 'password2', 'role', 'status'),
        }),
    )
    
    readonly_fields = ['created_at', 'updated_at', 'current_streak', 'longest_streak']


@admin.register(AccessCode)
class AccessCodeAdmin(admin.ModelAdmin):
    list_display = ['code', 'user', 'created_by', 'is_used', 'expires_at', 'created_at']
    list_filter = ['is_used', 'created_at', 'expires_at']
    search_fields = ['code', 'user__email']
    ordering = ['-created_at']
    readonly_fields = ['code', 'created_at', 'used_at']