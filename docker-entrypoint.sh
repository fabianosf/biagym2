#!/bin/sh
set -e

MEDIA_DIR="${MEDIA_ROOT:-/app/media}"
mkdir -p "$MEDIA_DIR" /app/staticfiles
chown -R biagym:biagym "$MEDIA_DIR" /app/staticfiles 2>/dev/null || true

as_app() {
  if command -v gosu >/dev/null 2>&1; then
    gosu biagym "$@"
  else
    "$@"
  fi
}

if [ "$#" -gt 0 ]; then
  exec gosu biagym "$@"
fi

if [ "$BIAGYM_ENV" = production ]; then
  as_app python manage.py check --deploy --fail-level WARNING
fi

echo "Applying migrations..."
as_app python manage.py migrate --noinput

echo "Collecting static files..."
as_app python manage.py collectstatic --noinput

if [ "$BIAGYM_ENV" = homolog-local ] && [ -n "${HOMOLOG_ADMIN_PASSWORD:-}" ]; then
  echo "Ensuring homolog admin..."
  as_app python manage.py ensure_homolog_admin
fi

echo "Starting Gunicorn..."
if command -v gosu >/dev/null 2>&1; then
  exec gosu biagym gunicorn --no-control-socket config.wsgi:application \
    --bind "${GUNICORN_BIND:-0.0.0.0:8000}" \
    --workers 2 \
    --timeout 120 \
    --access-logfile - \
    --error-logfile -
fi
exec gunicorn --no-control-socket config.wsgi:application \
  --bind "${GUNICORN_BIND:-0.0.0.0:8000}" \
  --workers 2 \
  --timeout 120 \
  --access-logfile - \
  --error-logfile -
