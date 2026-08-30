"""Settings for the test suite — SQLite in-memory, fast hashers."""

from config.settings import *  # noqa: F401,F403

ALLOWED_HOSTS = ['testserver', 'localhost', '127.0.0.1', '0.0.0.0', '192.168.0.17']

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': ':memory:',
    }
}

PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']

EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'
