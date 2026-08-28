from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Program
from .serializers import (
    ProgramSerializer, ProgramCreateSerializer, ProgramDetailSerializer
)
from apps.users.permissions import IsAdminUser, IsStudentUser
from apps.users.models import User


class ProgramViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['title', 'description']
    filterset_fields = ['level', 'is_active']
    ordering_fields = ['created_at', 'duration_weeks', 'title']
    ordering = ['-created_at']
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role == User.Role.ADMIN:
            return Program.objects.all().select_related('created_by')
        
        # Students only see assigned programs
        from apps.assignments.models import StudentAssignment
        assigned_program_ids = StudentAssignment.objects.filter(
            user=user,
            status='active',
            program__isnull=False
        ).values_list('program_id', flat=True)
        
        return Program.objects.filter(
            id__in=assigned_program_ids,
            is_active=True
        ).select_related('created_by')
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ProgramCreateSerializer
        elif self.action == 'retrieve':
            return ProgramDetailSerializer
        return ProgramSerializer
    
    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsAdminUser()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
    
    @action(detail=False, methods=['get'])
    def student_programs(self, request):
        """Get programs assigned to student"""
        if request.user.role != User.Role.STUDENT:
            return Response(
                {'detail': 'Endpoint apenas para alunos.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        queryset = self.get_queryset()
        serializer = ProgramDetailSerializer(queryset, many=True, context={'request': request})
        
        return Response({
            'programs': serializer.data,
            'total': len(serializer.data)
        })
    
    @action(detail=True, methods=['get'])
    def workouts(self, request, pk=None):
        """Get all workouts in a program"""
        program = self.get_object()
        
        # Check if student is assigned to this program
        if request.user.role == User.Role.STUDENT:
            from apps.assignments.models import StudentAssignment
            if not StudentAssignment.objects.filter(
                user=request.user,
                program=program,
                status='active'
            ).exists():
                return Response(
                    {'detail': 'Você não tem acesso a este programa.'},
                    status=status.HTTP_403_FORBIDDEN
                )
        
        workouts = program.workouts.filter(is_active=True).order_by('order')
        
        from apps.workouts.serializers import WorkoutListSerializer
        serializer = WorkoutListSerializer(workouts, many=True)
        
        # Add completion status for student
        if request.user.role == User.Role.STUDENT:
            from apps.progress.models import WorkoutProgress
            workout_ids = [w.id for w in workouts]
            completed_ids = set(
                WorkoutProgress.objects.filter(
                    user=request.user,
                    workout_id__in=workout_ids
                ).values_list('workout_id', flat=True)
            )
            
            workouts_data = serializer.data
            for w in workouts_data:
                w['is_completed'] = str(w['id']) in [str(cid) for cid in completed_ids]
            
            return Response({'workouts': workouts_data})
        
        return Response({'workouts': serializer.data})