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
    'allauth.socialaccount',  # dj-rest-auth registration schema imports these models; no providers enabled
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
ENVIRONMENT = config('BIAGYM_ENV', default='development' if DEBUG else 'standalone')
if ENVIRONMENT == 'production':
    if DEBUG or not DATABASE_URL.startswith(('postgresql://', 'postgres://')):
        raise ValueError('Produção exige DEBUG=False e DATABASE_URL PostgreSQL.')
    if not config('ALLOWED_HOSTS', default='').strip() or '*' in ALLOWED_HOSTS:
        raise ValueError('Defina os domínios de produção em ALLOWED_HOSTS.')
    if not config('JWT_SECRET_KEY', default=SECRET_KEY).strip():
        raise ValueError('Defina JWT_SECRET_KEY ou remova a variável para usar SECRET_KEY.')
    if not SECRET_KEY.strip() or len(SECRET_KEY) < 50:
        raise ValueError('Use uma SECRET_KEY de produção com 50 ou mais caracteres.')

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
STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage'},
}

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
    'DEFAULT_PAGINATION_CLASS': 'apps.core.pagination.StandardResultsSetPagination',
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
    'SERVE_AUTHENTICATION': ['apps.users.jwt_cookies.DualJWTCookieAuthentication'],
    'ENUM_NAME_OVERRIDES': {
        'ProgramLevel': 'apps.programs.models.Program.Level',
        'WorkoutLevel': 'apps.workouts.models.Workout.Level',
        'AccountStatus': 'apps.users.models.User.Status',
        'AssignmentStatus': 'apps.assignments.models.StudentAssignment.Status',
        'WorkoutType': 'apps.workouts.models.Workout.Type',
        'NotificationType': 'apps.notifications.models.Notification.Type',
    },
}

# ─── Simple JWT ───────────────────────────────────────────────────────────────

SIMPLE_JWT = {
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

# Only the explicitly selected local HTTP stack may opt out of TLS cookies.
SECURE_COOKIES = not DEBUG and ENVIRONMENT != 'homolog-local'
REST_AUTH = {
    'USE_JWT': True,
    'JWT_AUTH_COOKIE': 'biagym-access',
    'JWT_AUTH_REFRESH_COOKIE': 'biagym-refresh',
    'JWT_AUTH_REFRESH_COOKIE_PATH': '/',
    'JWT_AUTH_HTTPONLY': True,
    'JWT_AUTH_SECURE': SECURE_COOKIES,
    'JWT_AUTH_SAMESITE': 'Lax',
    'JWT_AUTH_COOKIE_DOMAIN': _jwt_cookie_domain,
    'JWT_AUTH_RETURN_EXPIRATION': True,
    'JWT_AUTH_COOKIE_USE_CSRF': True,
    'TOKEN_MODEL': None,
    'SESSION_LOGIN': False,
    'OLD_PASSWORD_FIELD_ENABLED': True,
    'USER_DETAILS_SERIALIZER': 'apps.users.serializers.UserSerializer',
    'LOGIN_SERIALIZER': 'apps.users.auth_serializers.StatusAwareLoginSerializer',
}

# CSRF cookie readable by the SPA so axios can send X-CSRFToken
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SECURE = SECURE_COOKIES
CSRF_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_DOMAIN = _jwt_cookie_domain
SESSION_COOKIE_SECURE = SECURE_COOKIES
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
