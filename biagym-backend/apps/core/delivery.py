"""Serve the assigned local catalogue, with single byte ranges for video players."""
import mimetypes
import re
from urllib.parse import urlsplit

from django.conf import settings
from django.db.models import Q
from django.http import FileResponse, HttpResponse, StreamingHttpResponse
from django.utils.cache import patch_vary_headers


def can_view_media(user, path):
    if user.role == 'admin':
        return True
    from apps.assignments.models import StudentAssignment
    from apps.workouts.models import Workout

    suffix = settings.MEDIA_URL + path
    if user.avatar_url and urlsplit(user.avatar_url).path == suffix:
        return True
    assigned = StudentAssignment.objects.filter(user=user, status='active')
    programs = assigned.filter(program__is_active=True)
    if programs.filter(program__cover_image__endswith=suffix).exists():
        return True
    return Workout.objects.filter(
        Q(pk__in=assigned.values('workout_id')) | Q(program_id__in=programs.values('program_id')),
        Q(video_url__endswith=suffix) | Q(thumbnail_url__endswith=suffix) |
        Q(program__cover_image__endswith=suffix),
        is_active=True,
    ).exists()


def _chunks(path, start, count):
    with path.open('rb') as source:
        source.seek(start)
        while count:
            block = source.read(min(count, 64 * 1024))
            if not block:
                return
            count -= len(block)
            yield block


def stream_file(request, path):
    size = path.stat().st_size
    mime = mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
    header = request.headers.get('Range', '') if request.method == 'GET' else ''
    match = re.fullmatch(r'bytes=(\d{0,20})-(\d{0,20})', header)
    if match and any(match.groups()):
        first, last = match.groups()
        start = int(first) if first else max(0, size - int(last))
        end = min(size - 1, int(last)) if first and last else size - 1
        if start > end:
            return HttpResponse(status=416, headers={'Content-Range': f'bytes */{size}'})
        length = end - start + 1
        response = StreamingHttpResponse(_chunks(path, start, length), status=206, content_type=mime)
        response['Content-Range'] = f'bytes {start}-{end}/{size}'
        response['Content-Length'] = length
    elif request.method == 'HEAD':
        response = HttpResponse(content_type=mime, headers={'Content-Length': size})
    else:
        response = FileResponse(path.open('rb'), content_type=mime)
    response['Cache-Control'] = 'private, no-store'
    response['Accept-Ranges'] = 'bytes'
    patch_vary_headers(response, ('Cookie', 'Authorization'))
    return response
