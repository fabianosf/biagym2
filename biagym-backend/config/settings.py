import os
from datetime import timedelta
from pathlib import Path
from decouple import config
import dj_database_url

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = config('SECRET_KEY', default='django-insecure-change-me-in-production')
# Fail-closed: missing DEBUG → False (dev compose must set DEBUG=True explicitly).
DEBUG = config('DEBUG', default=False, cast=bool)
ALLOWED_HOSTS = [h.strip() for h in config('ALLOWED_HOSTS', default='localhost,127.0.0.1,0.0.0.0').split(',') if h.strip()]

_INSECURE_SECRET = 'django-insecure-change-me-in-production'
if not DEBUG and SECRET_KEY == _INSECURE_SECRET:
    raise ValueError(
        'SECRET_KEY insegura: defina SECRET_KEY no ambiente quando DEBUG=False.'
    )
if DEBUG and SECRET_KEY == _INSECURE_SECRET:
    # Still warn via log later; allow local notebook only when DEBUG=True is explicit
    pass


def _detect_lan_ip() -> str | None:
    """IP da interface usada para sair à internet (Wi-Fi/LAN)."""
    try:
        import socket
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.connect(('8.8.8.8', 80))
        ip = sock.getsockname()[0]
        sock.close()
        return ip
    except OSError:
        return None


_lan_ip = _detect_lan_ip()
_lan_host = config('LAN_HOST_IP', default='').strip()

_effective_lan_ips: list[str] = []
if _lan_ip:
    _effective_lan_ips.append(_lan_ip)
if _lan_host and _lan_host not in _effective_lan_ips:
    _effective_lan_ips.append(_lan_host)

# LAN hosts only widen ALLOWED_HOSTS in DEBUG (never silently in production).
if DEBUG:
    for _ip in _effective_lan_ips:
        if _ip not in ALLOWED_HOSTS:
            ALLOWED_HOSTS.append(_ip)

# Hosts LAN para CSRF/CORS (detectados + IPs já listados em ALLOWED_HOSTS)
_lan_frontend_hosts: list[str] = list(_effective_lan_ips)
for _host in ALLOWED_HOSTS:
    if _host in ('*', 'localhost', '127.0.0.1', '0.0.0.0'):
        continue
    if _host not in _lan_frontend_hosts:
        _lan_frontend_hosts.append(_host)

# Docker / fallback: DJANGO_ALLOW_ALL_HOSTS=True no compose
if DEBUG and config('DJANGO_ALLOW_ALL_HOSTS', default=False, cast=bool):
    ALLOWED_HOSTS = ['*']

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.sites',

    # Third party
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',   # ← required for BLACKLIST_AFTER_ROTATION
    'corsheaders',
    'dj_rest_auth',
    'allauth',
    'allauth.account',
    'django_filters',
    'drf_spectacular',

    # Local apps
    'apps.users',
    'apps.programs',
    'apps.workouts',
    'apps.assignments',
    'apps.progress',
    'apps.notifications',
    'apps.core',
    'apps.billing',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'allauth.account.middleware.AccountMiddleware',  # ← required by allauth ≥ 0.56
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

DATABASE_URL = config('DATABASE_URL', default='sqlite:///db.sqlite3')

if DATABASE_URL.startswith('postgres'):
    DATABASES = {'default': dj_database_url.config(default=DATABASE_URL, conn_max_age=600)}
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'pt-br'
TIME_ZONE = 'America/Sao_Paulo'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STATICFILES_STORAGE = 'whitenoise.storage.CompressedManifestStaticFilesStorage'

MEDIA_URL = '/media/'
_media_root = config('MEDIA_ROOT', default='')
MEDIA_ROOT = Path(_media_root) if _media_root else BASE_DIR / 'media'
# Homologação serve o volume de vídeos com DEBUG desligado.
SERVE_MEDIA = config('SERVE_MEDIA', default=DEBUG, cast=bool)
if config('BEHIND_PROXY', default=False, cast=bool):
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    USE_X_FORWARDED_HOST = True

if not DEBUG:
    # Homolog HTTP: leave SECURE_SSL_REDIRECT unset/False. Prod behind TLS proxy: BEHIND_PROXY=True.
    SECURE_SSL_REDIRECT = config(
        'SECURE_SSL_REDIRECT',
        default=config('BEHIND_PROXY', default=False, cast=bool),
        cast=bool,
    )
    SECURE_HSTS_SECONDS = config('SECURE_HSTS_SECONDS', default=31536000, cast=int)
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_REFERRER_POLICY = 'strict-origin-when-cross-origin'
    X_FRAME_OPTIONS = 'DENY'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
AUTH_USER_MODEL = 'users.User'
SITE_ID = 1

# ─── Django REST Framework ────────────────────────────────────────────────────

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'apps.users.jwt_cookies.DualJWTCookieAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
    'DEFAULT_THROTTLE_RATES': {
        'auth': '20/min',
    },
    'EXCEPTION_HANDLER': 'apps.core.exceptions.custom_exception_handler',
}

SPECTACULAR_SETTINGS = {
    'SERVE_PERMISSIONS': ['apps.users.permissions.SchemaAccessPermission'],
    'SERVE_AUTHENTICATION': [],
}

# ─── Simple JWT ───────────────────────────────────────────────────────────────

SIMPLE_JWT = {
    'CHECK_REVOKE_TOKEN': True,
    'ACCESS_TOKEN_LIFETIME': timedelta(
        minutes=config('JWT_ACCESS_TOKEN_LIFETIME', default=60, cast=int)
    ),
    'REFRESH_TOKEN_LIFETIME': timedelta(
        minutes=config('JWT_REFRESH_TOKEN_LIFETIME', default=10080, cast=int)
    ),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': config('JWT_SECRET_KEY', default=SECRET_KEY),
    'AUTH_HEADER_TYPES': ('Bearer',),
    'AUTH_TOKEN_CLASSES': ('rest_framework_simplejwt.tokens.AccessToken',),
}

# ─── dj-rest-auth (admin panel login) ────────────────────────────────────────

_jwt_cookie_domain = config('JWT_COOKIE_DOMAIN', default='').strip() or None

REST_AUTH = {
    'USE_JWT': True,
    'JWT_AUTH_COOKIE': 'biagym-access',
    'JWT_AUTH_REFRESH_COOKIE': 'biagym-refresh',
    'JWT_AUTH_REFRESH_COOKIE_PATH': '/',
    'JWT_AUTH_HTTPONLY': True,
    'JWT_AUTH_SECURE': not DEBUG,
    'JWT_AUTH_SAMESITE': 'Lax',
    'JWT_AUTH_COOKIE_DOMAIN': _jwt_cookie_domain,
    'JWT_AUTH_RETURN_EXPIRATION': True,
    'JWT_AUTH_COOKIE_USE_CSRF': True,
    'TOKEN_MODEL': None,
    'USER_DETAILS_SERIALIZER': 'apps.users.serializers.UserSerializer',
    'LOGIN_SERIALIZER': 'apps.users.auth_serializers.StatusAwareLoginSerializer',
}

# CSRF cookie readable by the SPA so axios can send X-CSRFToken
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_DOMAIN = _jwt_cookie_domain
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_SAMESITE = 'Lax'

# ─── django-allauth ───────────────────────────────────────────────────────────

ACCOUNT_LOGIN_METHODS = {'email'}
ACCOUNT_SIGNUP_FIELDS = ['email*', 'password1*', 'password2*']
ACCOUNT_EMAIL_VERIFICATION = 'none'
ACCOUNT_UNIQUE_EMAIL = True
ACCOUNT_USER_MODEL_USERNAME_FIELD = None
ACCOUNT_USER_MODEL_EMAIL_FIELD = 'email'
ACCOUNT_EMAIL_SUBJECT_PREFIX = '[BiaGym] '

# ─── CORS ─────────────────────────────────────────────────────────────────────

# Cookie auth needs explicit origins + credentials (never CORS_ALLOW_ALL with credentials).
CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_ALL_ORIGINS = False
_raw_origins = config(
    'CORS_ORIGINS',
    default='http://localhost:3000,http://127.0.0.1:3000' if DEBUG else '',
)
CORS_ALLOWED_ORIGINS = [o.strip() for o in _raw_origins.split(',') if o.strip()]
if DEBUG:
    for _ip in _lan_frontend_hosts:
        origin = f'http://{_ip}:3000'
        if origin not in CORS_ALLOWED_ORIGINS:
            CORS_ALLOWED_ORIGINS.append(origin)

# ─── CSRF ─────────────────────────────────────────────────────────────────────

CSRF_TRUSTED_ORIGINS: list[str] = []
if DEBUG:
    CSRF_TRUSTED_ORIGINS.extend([
        'http://localhost:3000',
        'http://127.0.0.1:3000',
    ])
    for _ip in _lan_frontend_hosts:
        _origin = f'http://{_ip}:3000'
        if _origin not in CSRF_TRUSTED_ORIGINS:
            CSRF_TRUSTED_ORIGINS.append(_origin)

_extra_csrf = config('CSRF_TRUSTED_ORIGINS', default='')
if _extra_csrf:
    CSRF_TRUSTED_ORIGINS.extend(
        o.strip() for o in _extra_csrf.split(',') if o.strip()
    )

# ─── E-mail ───────────────────────────────────────────────────────────────────

EMAIL_BACKEND = config('EMAIL_BACKEND', default='django.core.mail.backends.console.EmailBackend')
EMAIL_HOST = config('EMAIL_HOST', default='localhost')
EMAIL_PORT = config('EMAIL_PORT', default=587, cast=int)
EMAIL_USE_TLS = config('EMAIL_USE_TLS', default=True, cast=bool)
EMAIL_HOST_USER = config('EMAIL_HOST_USER', default='')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD', default='')
DEFAULT_FROM_EMAIL = config('DEFAULT_FROM_EMAIL', default='noreply@biagym.com')

# ─── Supabase (storage / video hosting) ──────────────────────────────────────

SUPABASE_URL = config('SUPABASE_URL', default='')
SUPABASE_ANON_KEY = config('SUPABASE_ANON_KEY', default='')
SUPABASE_SERVICE_KEY = config('SUPABASE_SERVICE_KEY', default='')
SUPABASE_BUCKET = config('SUPABASE_BUCKET', default='biagym-videos')

# ─── Misc ─────────────────────────────────────────────────────────────────────

FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:3000')

FILE_UPLOAD_MAX_MEMORY_SIZE = 104857600   # 100 MB
DATA_UPLOAD_MAX_MEMORY_SIZE = 104857600

WEB_ORIGIN = config('WEB_ORIGIN', default='http://localhost:3000' if DEBUG else '').rstrip('/')
PASSWORD_RESET_TIMEOUT = 1800
EMAIL_TIMEOUT = 10
if not DEBUG and EMAIL_BACKEND == 'django.core.mail.backends.console.EmailBackend':
    EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'

# Require a deliberate cut-over. Use separate databases for sandbox and live.
HUBLA_ENABLED = config('HUBLA_ENABLED', default=False, cast=bool)
HUBLA_SANDBOX = config('HUBLA_SANDBOX', default=True, cast=bool)
HUBLA_WEBHOOK_TOKEN = config('HUBLA_WEBHOOK_TOKEN', default='')
HUBLA_PRODUCT_IDS = {v.strip() for v in config('HUBLA_PRODUCT_IDS', default='').split(',') if v.strip()}
HUBLA_PROGRAM_IDS = [v.strip() for v in config('HUBLA_PROGRAM_IDS', default='').split(',') if v.strip()]
HUBLA_CHECKOUT_URL = config('HUBLA_CHECKOUT_URL', default='')
HUBLA_PORTAL_URL = config('HUBLA_PORTAL_URL', default='')
if HUBLA_ENABLED:
    from urllib.parse import urlsplit
    from uuid import UUID
    if not HUBLA_WEBHOOK_TOKEN or not HUBLA_PRODUCT_IDS:
        raise ValueError('Configure o token e o produto mensal da Hubla.')
    HUBLA_PROGRAM_IDS = [UUID(v) for v in HUBLA_PROGRAM_IDS]
    for link in [HUBLA_CHECKOUT_URL] + ([HUBLA_PORTAL_URL] if HUBLA_PORTAL_URL else []):
        parsed = urlsplit(link)
        if (parsed.scheme != 'https' or parsed.username is not None or not parsed.hostname
                or not (parsed.hostname == 'hubla.com.br' or parsed.hostname.endswith('.hubla.com.br')
                        or parsed.hostname == 'hub.la' or parsed.hostname.endswith('.hub.la'))):
            raise ValueError('Informe o endereço HTTPS oficial da Hubla.')
    if not DEBUG and not WEB_ORIGIN.startswith('https://'):
        raise ValueError('Configure WEB_ORIGIN em HTTPS para o primeiro acesso.')

WHATSAPP_ENABLED = config('WHATSAPP_ENABLED', default=False, cast=bool)
WHATSAPP_PHONE_ID = config('WHATSAPP_PHONE_ID', default='')
WHATSAPP_TOKEN = config('WHATSAPP_TOKEN', default='')
WHATSAPP_TEMPLATE = config('WHATSAPP_TEMPLATE', default='')
WHATSAPP_GRAPH_VERSION = config('WHATSAPP_GRAPH_VERSION', default='')
if WHATSAPP_ENABLED:
    import re
    if (not WHATSAPP_TOKEN or not WHATSAPP_PHONE_ID.isdigit()
            or not re.fullmatch(r'v[0-9]+\.[0-9]+', WHATSAPP_GRAPH_VERSION)
            or not re.fullmatch('[a-z0-9_]+', WHATSAPP_TEMPLATE)):
        raise ValueError('Configure o número, token, versão da API e modelo da Meta.')
