class PrivateResponseMiddleware:
    """Never let shared proxies cache authenticated data or reset tokens."""
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith(('/api/', '/media/')):
            response['Cache-Control'] = 'private, no-store'
        hook = request.path == '/api/commercial/hubla/webhook/'
        if response.status_code >= 500 or (hook and response.status_code == 400):
            try:
                from apps.commercial.models import Incident
                Incident.objects.create(area='Hubla' if hook else 'API',code=response.status_code)
            except Exception:
                import logging
                logging.getLogger(__name__).error('Falha ao registrar incidente')
        return response
