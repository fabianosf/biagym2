import socket
from django.conf import settings
from urllib.parse import urlparse


def _detect_lan_ip() -> str | None:
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.connect(('8.8.8.8', 80))
        ip = sock.getsockname()[0]
        sock.close()
        return ip
    except OSError:
        return None


def get_client_reachable_origin(request) -> str:
    """Origin reachable from phones on the LAN (never localhost when LAN IP exists)."""
    if settings.COMMERCIAL_MODE and settings.PUBLIC_APP_URL:
        return settings.PUBLIC_APP_URL.rstrip('/')
    base = request.build_absolute_uri('/').rstrip('/')
    parsed = urlparse(base)
    hostname = parsed.hostname or ''
    port = parsed.port or (443 if parsed.scheme == 'https' else 80)
    if hostname in ('localhost', '127.0.0.1'):
        lan = _detect_lan_ip()
        if lan:
            return f'{parsed.scheme}://{lan}:{port}'
    return base


def build_media_absolute_uri(request, relative_path: str) -> str:
    """Build absolute media URL for local uploads (http://IP:8000/media/...)."""
    path = relative_path if relative_path.startswith('/') else f'/{relative_path}'
    return f'{get_client_reachable_origin(request)}{path}'


def resolve_media_url(request, url: str | None) -> str | None:
    """Return an absolute media URL reachable from the client (fixes localhost uploads)."""
    if not url:
        return None

    url = str(url).strip()
    if not url:
        return None

    origin = get_client_reachable_origin(request)

    if url.startswith('/'):
        return f'{origin}{url}'

    parsed = urlparse(url)
    if parsed.scheme and parsed.netloc:
        if parsed.hostname in ('localhost', '127.0.0.1'):
            path = parsed.path or ''
            if parsed.query:
                path = f'{path}?{parsed.query}'
            return f'{origin}{path}'
        return url

    return f'{origin}/{url.lstrip("/")}'


def normalize_media_url_for_storage(request, url: str | None) -> str | None:
    """Persist stable absolute URLs (LAN IP for local media, Supabase/external unchanged)."""
    return resolve_media_url(request, url)
