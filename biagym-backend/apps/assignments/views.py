from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q

from .models import StudentAssignment
from .serializers import (
    StudentAssignmentSerializer, 
    StudentAssignmentCreateSerializer,
    BulkAssignmentSerializer,
    send_assignment_notification,
)
from apps.users.permissions import IsAdminUser
from apps.users.models import User


class StudentAssignmentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        
        if user.role == User.Role.ADMIN:
            queryset = StudentAssignment.objects.all()
            
            # Filter by user
            user_id = self.request.query_params.get('user')
            if user_id:
                queryset = queryset.filter(user_id=user_id)
            
            return queryset.select_related('user', 'program', 'workout', 'assigned_by')
        
        # Students only see their own assignments
        return StudentAssignment.objects.filter(
            user=user
        ).select_related('program', 'workout', 'assigned_by')
    
    def get_serializer_class(self):
        if self.action == 'create':
            return StudentAssignmentCreateSerializer
        return StudentAssignmentSerializer
    
    def get_permissions(self):
        if self.action in ['create', 'destroy', 'bulk_assign']:
            return [IsAuthenticated(), IsAdminUser()]
        return [IsAuthenticated()]
    
    def perform_create(self, serializer):
        serializer.save(assigned_by=self.request.user)

    @action(detail=False, methods=['post'])
    def bulk_assign(self, request):
        """Assign programs/workouts to multiple students"""
        serializer = BulkAssignmentSerializer(data=request.data)
        if serializer.is_valid():
            user_ids = serializer.validated_data['user_ids']
            program_ids = serializer.validated_data.get('program_ids', [])
            workout_ids = serializer.validated_data.get('workout_ids', [])
            notes = serializer.validated_data.get('notes', '')
            
            created_assignments = []
            
            # Get users
            users = User.objects.filter(id__in=user_ids, role=User.Role.STUDENT)
            
            # Assign programs
            if program_ids:
                from apps.programs.models import Program
                programs = Program.objects.filter(id__in=program_ids)
                
                for user in users:
                    for program in programs:
                        # Check if already assigned
                        if not StudentAssignment.objects.filter(
                            user=user, program=program
                        ).exists():
                            assignment = StudentAssignment.objects.create(
                                user=user,
                                program=program,
                                assigned_by=request.user,
                                notes=notes
                            )
                            send_assignment_notification(assignment)
                            created_assignments.append(assignment)
            
            # Assign workouts
            if workout_ids:
                from apps.workouts.models import Workout
                workouts = Workout.objects.filter(id__in=workout_ids)
                
                for user in users:
                    for workout in workouts:
                        # Check if already assigned
                        if not StudentAssignment.objects.filter(
                            user=user, workout=workout
                        ).exists():
                            assignment = StudentAssignment.objects.create(
                                user=user,
                                workout=workout,
                                assigned_by=request.user,
                                notes=notes
                            )
                            send_assignment_notification(assignment)
                            created_assignments.append(assignment)
            
            return Response({
                'message': f'{len(created_assignments)} atribuições criadas com sucesso.',
                'assignments': StudentAssignmentSerializer(created_assignments, many=True).data
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'], url_path='for-student/(?P<student_id>[^/.]+)')
    def for_student(self, request, student_id=None):
        """Get all assignments for a specific student (admin only)"""
        if request.user.role != User.Role.ADMIN:
            return Response(
                {'detail': 'Apenas administradores podem acessar este endpoint.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        assignments = StudentAssignment.objects.filter(
            user_id=student_id
        ).select_related('program', 'workout', 'assigned_by')
        
        serializer = StudentAssignmentSerializer(assignments, many=True)
        
        return Response({
            'student_id': student_id,
            'assignments': serializer.data,
            'total_programs': assignments.filter(program__isnull=False).count(),
            'total_workouts': assignments.filter(workout__isnull=False).count()
        })