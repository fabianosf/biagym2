import os
import uuid
from pathlib import Path

from django.conf import settings
from django.http import Http404
from django.views.static import serve as django_serve
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.users.permissions import IsAdminUser
from apps.commercial.access import HasCommercialAccess
from .media_security import validate_media, is_visible_media, range_response

ALLOWED_IMAGE_TYPES = {'image/jpeg', 'image/png', 'image/webp', 'image/gif'}
ALLOWED_VIDEO_TYPES = {'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'}
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_VIDEO_BYTES = 512 * 1024 * 1024

# Only these relative folders may receive uploads (no absolute / traversal).
ALLOWED_UPLOAD_FOLDERS = frozenset({'uploads', 'workouts', 'covers', 'avatars'})

# Extension allowlist keyed by declared content-type family
ALLOWED_IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}
ALLOWED_VIDEO_EXTS = {'.mp4', '.webm', '.ogg', '.ogv', '.mov'}


def _sanitize_folder(folder: str) -> str:
    """Return a single allowed relative folder name, never an absolute path."""
    raw = (folder or 'uploads').strip().lower().replace('\\', '/')
    # Drop anything that looks absolute or parent-traversing
    raw = raw.lstrip('/')
    parts = [p for p in raw.split('/') if p and p != '.' and p != '..']
    if not parts:
        return 'uploads'
    candidate = parts[0]
    if candidate not in ALLOWED_UPLOAD_FOLDERS:
        return 'uploads'
    return candidate


def _safe_media_path(relative: str) -> Path:
    """Resolve path under MEDIA_ROOT or raise ValueError."""
    media_root = Path(settings.MEDIA_ROOT).resolve()
    relative = (relative or '').replace('\\', '/').lstrip('/')
    if not relative or '..' in relative.split('/'):
        raise ValueError('invalid path')
    full = (media_root / relative).resolve()
    if not str(full).startswith(str(media_root) + os.sep) and full != media_root:
        raise ValueError('path escapes media root')
    return full


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
@parser_classes([MultiPartParser, FormParser])
def upload_media(request):
    file = request.FILES.get('file')
    if not file:
        return Response({'detail': 'Arquivo não enviado.'}, status=status.HTTP_400_BAD_REQUEST)

    content_type = file.content_type or ''
    is_image = content_type in ALLOWED_IMAGE_TYPES
    is_video = content_type in ALLOWED_VIDEO_TYPES

    if not is_image and not is_video:
        return Response(
            {'detail': f'Tipo de arquivo não permitido ({content_type}).'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    max_size = MAX_IMAGE_BYTES if is_image else MAX_VIDEO_BYTES
    if file.size > max_size:
        return Response(
            {'detail': 'Arquivo muito grande.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    folder = _sanitize_folder(request.data.get('folder', 'uploads'))
    if file.size <= 0:
        return Response({'detail': 'Arquivo vazio.'}, status=400)
    try:
        ext = validate_media(file, content_type)
    except ValueError:
        return Response({'detail': 'O conteúdo do arquivo não corresponde a um formato de mídia permitido.'}, status=400)

    relative_path = f'{folder}/{uuid.uuid4().hex}{ext}'
    try:
        full_path = _safe_media_path(relative_path)
    except ValueError:
        return Response({'detail': 'Pasta de upload inválida.'}, status=status.HTTP_400_BAD_REQUEST)

    full_path.parent.mkdir(parents=True, exist_ok=True)
    with open(full_path, 'wb+') as destination:
        for chunk in file.chunks():
            destination.write(chunk)

    from apps.core.media_urls import build_media_absolute_uri

    media_path = settings.MEDIA_URL + relative_path.replace('\\', '/')
    url = build_media_absolute_uri(request, media_path)
    return Response({'url': url, 'path': relative_path})


@api_view(['GET', 'HEAD'])
@permission_classes([IsAuthenticated, HasCommercialAccess])
def serve_protected_media(request, path: str):
    """Serve media only to authenticated users (cookies on same-site requests)."""
    try:
        full = _safe_media_path(path)
    except ValueError as exc:
        raise Http404('Not found') from exc
    if not full.is_file():
        raise Http404('Not found')
    if settings.COMMERCIAL_MODE and request.user.role != 'admin' and not is_visible_media(request.user, settings.MEDIA_URL + path):
        raise Http404('Not found')
    return range_response(request, full)


def serve_media_debug(request, path: str):
    """DEBUG-only static serve (no auth) for local notebook workflows."""
    return django_serve(request, path, document_root=settings.MEDIA_ROOT)
