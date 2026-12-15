"""Settings for the test suite — SQLite in-memory, fast hashers."""

import os
import secrets
import tempfile
from pathlib import Path
import dj_database_url

# Base settings validate the environment at import time. Never reuse deployment keys.
os.environ['SECRET_KEY'] = secrets.token_urlsafe(48)
os.environ['JWT_SECRET_KEY'] = secrets.token_urlsafe(48)

from config.settings import *  # noqa: F401,F403

DEBUG = True
SERVE_MEDIA = True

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

if os.getenv('TEST_DATABASE_URL'):
    DATABASES['default'] = dj_database_url.parse(os.environ['TEST_DATABASE_URL'])

_test_media = tempfile.TemporaryDirectory(prefix='biagym-tests-')
MEDIA_ROOT = Path(_test_media.name)
STATIC_ROOT = MEDIA_ROOT / 'staticfiles'
STATIC_ROOT.mkdir()
ENVIRONMENT = 'development'
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}

PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']

EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'

# Suite hits auth endpoints many times from one IP; keep production rate in settings.py.
REST_FRAMEWORK = {
    **REST_FRAMEWORK,  # noqa: F405
    'DEFAULT_THROTTLE_RATES': {
        **REST_FRAMEWORK.get('DEFAULT_THROTTLE_RATES', {}),  # noqa: F405
        'auth': '1000/min',
    },
}
