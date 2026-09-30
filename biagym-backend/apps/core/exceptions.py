from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """Pass-through DRF handler (keeps non_field_errors / field shapes the SPA expects)."""
    return exception_handler(exc, context)
