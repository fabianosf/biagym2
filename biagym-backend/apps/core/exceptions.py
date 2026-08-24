from rest_framework.exceptions import PermissionDenied, ValidationError as DRFValidationError
from django.http import Http404
import logging

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Custom exception handler for DRF
    """
    from rest_framework.views import exception_handler
    
    # Call REST framework's default exception handler first
    response = exception_handler(exc, context)
    
    if response is not None:
        # Customize error response format
        custom_response_data = {
            'error': True,
            'detail': str(exc),
        }
        
        # Include details for validation errors
        if hasattr(exc, 'detail'):
            if isinstance(exc.detail, dict):
                custom_response_data['errors'] = exc.detail
            else:
                custom_response_data['detail'] = str(exc.detail)
        
        response.data = custom_response_data
    
    return response


class AdminRequiredMixin:
    """Mixin to ensure user is admin"""
    def dispatch(self, request, *args, **kwargs):
        if not request.user.is_authenticated or request.user.role != 'admin':
            raise PermissionDenied("Acesso permitido apenas para administradores.")
        return super().dispatch(request, *args, **kwargs)


class StudentRequiredMixin:
    """Mixin to ensure user is student"""
    def dispatch(self, request, *args, **kwargs):
        if not request.user.is_authenticated or request.user.role != 'student':
            raise PermissionDenied("Acesso permitido apenas para alunos.")
        return super().dispatch(request, *args, **kwargs)