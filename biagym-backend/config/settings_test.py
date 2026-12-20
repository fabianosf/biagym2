"""Settings for the test suite — SQLite in-memory, fast hashers."""

from config.settings import *  # noqa: F401,F403

DEBUG = True

# Recompute cookie flags after forcing DEBUG for the suite.
REST_AUTH = {
    **REST_AUTH,  # noqa: F405
    'JWT_AUTH_SECURE': False,
}
CSRF_COOKIE_SECURE = False
SESSION_COOKIE_SECURE = False

ALLOWED_HOSTS = ['testserver', 'localhost', '127.0.0.1', '0.0.0.0', '192.168.0.17']

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': ':memory:',
    }
}

PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']

WEB_ORIGIN = "https://app.example.org"
EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'

# Suite hits auth endpoints many times from one IP; keep production rate in settings.py.
REST_FRAMEWORK = {
    **REST_FRAMEWORK,  # noqa: F405
    'DEFAULT_THROTTLE_RATES': {
        **REST_FRAMEWORK.get('DEFAULT_THROTTLE_RATES', {}),  # noqa: F405
        'auth': '1000/min',
    },
}
