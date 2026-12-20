from pathlib import Path
import re
from django.db.models import Q
from django.http import FileResponse, HttpResponse, StreamingHttpResponse
from PIL import Image, UnidentifiedImageError
from apps.commercial.access import student_workouts, student_programs
from apps.commercial.models import Content

EXTENSIONS = {
    'image/jpeg': ('.jpg', 'JPEG'), 'image/png': ('.png', 'PNG'),
    'image/webp': ('.webp', 'WEBP'), 'image/gif': ('.gif', 'GIF'),
    'video/mp4': ('.mp4', None), 'video/quicktime': ('.mov', None),
    'video/webm': ('.webm', None), 'video/ogg': ('.ogv', None),
}
MIMES = {ext: mime for mime, (ext, _) in EXTENSIONS.items()}
MIMES.update({'.jpeg': 'image/jpeg', '.ogg': 'video/ogg'})


def validate_media(file, mime):
    """Validate format before writing. Header checks are not malware scanning."""
    ext, image_format = EXTENSIONS[mime]
    try:
        if image_format:
            with Image.open(file) as image:
                if image.format != image_format or image.width * image.height > 25_000_000:
                    raise ValueError('Formato ou dimensões inválidas.')
                image.verify()
        else:
            header = file.read(32)
            valid = {
                'video/mp4': len(header) >= 12 and header[4:8] == b'ftyp',
                'video/quicktime': len(header) >= 12 and header[4:8] == b'ftyp',
                'video/webm': header.startswith(b'\x1a\x45\xdf\xa3'),
                'video/ogg': header.startswith(b'OggS'),
            }
            if not valid.get(mime):
                raise ValueError('Assinatura do vídeo inválida.')
    except (OSError, SyntaxError, UnidentifiedImageError, Image.DecompressionBombError) as exc:
        raise ValueError('Arquivo inválido.') from exc
    finally:
        file.seek(0)
    return ext


def is_visible_media(user, media_url):
    """In commercial mode, unreferenced/draft local assets are admin-only."""
    def match(field):
        return Q(**{field: media_url}) | Q(**{field+'__endswith': media_url})
    return (
        student_workouts(user).filter(match('video_url') | match('thumbnail_url')).exists()
        or student_programs(user).filter(match('cover_image')).exists()
        or Content.visible().filter(match('video_url') | match('image')).exists()
        or bool(media_url.startswith("/media/avatars/") and user.avatar_url and user.avatar_url.endswith(media_url))
    )


def bounded_chunks(file, start, length):
    with file.open('rb') as source:
        source.seek(start)
        remaining = length
        while remaining:
            block = source.read(min(65536, remaining))
            if not block:
                break
            remaining -= len(block)
            yield block


def range_response(request, path: Path):
    mime = MIMES.get(path.suffix.lower())
    if not mime:
        return HttpResponse(status=404)
    size = path.stat().st_size
    value = request.headers.get('Range', '')
    match = re.fullmatch(r'bytes=(\d*)-(\d*)', value)
    if value:
        try:
            if not match or size < 1:
                raise ValueError
            first, last = match.groups()
            if not first:
                suffix = int(last)
                if suffix <= 0:
                    raise ValueError
                start, end = max(0, size-suffix), size-1
            else:
                start, end = int(first), min(int(last), size-1) if last else size-1
                if start > end:
                    raise ValueError
            length = end-start+1
        except (ValueError, OverflowError):
            response = HttpResponse(status=416)
            response['Content-Range'] = f'bytes */{size}'
            response['Accept-Ranges'] = 'bytes'
            return response
        response = (HttpResponse(status=206, content_type=mime) if request.method == 'HEAD' else
                    StreamingHttpResponse(bounded_chunks(path, start, length), status=206, content_type=mime))
        response['Content-Range'] = f'bytes {start}-{end}/{size}'
        response['Content-Length'] = str(length)
    elif request.method == 'HEAD':
        response = HttpResponse(content_type=mime)
        response['Content-Length'] = str(size)
    else:
        response = FileResponse(path.open('rb'), content_type=mime)
    response['Accept-Ranges'] = 'bytes'
    response['X-Content-Type-Options'] = 'nosniff'
    response['Cache-Control'] = 'private, no-store'
    return response
