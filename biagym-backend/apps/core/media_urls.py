from urllib.parse import urlparse


def resolve_media_url(request, url: str | None) -> str | None:
    """Return an absolute media URL reachable from the client (fixes localhost uploads)."""
    if not url:
        return None

    url = str(url).strip()
    if not url:
        return None

    if url.startswith('/'):
        return request.build_absolute_uri(url)

    parsed = urlparse(url)
    if parsed.scheme and parsed.netloc:
        if parsed.hostname in ('localhost', '127.0.0.1'):
            path = parsed.path or ''
            if parsed.query:
                path = f'{path}?{parsed.query}'
            return request.build_absolute_uri(path)
        return url

    return request.build_absolute_uri(url)
