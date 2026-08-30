import os
import re
import uuid

from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from rest_framework.permissions import IsAuthenticated

from apps.users.permissions import IsAdminUser

ALLOWED_IMAGE_TYPES = {'image/jpeg', 'image/png', 'image/webp', 'image/gif'}
ALLOWED_VIDEO_TYPES = {'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'}
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_VIDEO_BYTES = 500 * 1024 * 1024


def _sanitize_folder(folder: str) -> str:
    folder = (folder or 'uploads').strip().lower()
    folder = re.sub(r'[^a-z0-9/_-]', '', folder.replace('\\', '/'))
    return folder or 'uploads'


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
    ext = os.path.splitext(file.name)[1].lower()
    if not ext or len(ext) > 10:
        ext = '.bin'

    relative_path = f'{folder}/{uuid.uuid4().hex}{ext}'
    media_root = settings.MEDIA_ROOT
    os.makedirs(media_root / folder, exist_ok=True)

    full_path = media_root / relative_path
    with open(full_path, 'wb+') as destination:
        for chunk in file.chunks():
            destination.write(chunk)

    from apps.core.media_urls import build_media_absolute_uri

    media_path = settings.MEDIA_URL + relative_path.replace('\\', '/')
    url = build_media_absolute_uri(request, media_path)
    return Response({'url': url, 'path': relative_path})
