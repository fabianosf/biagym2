#!/bin/sh
set -e

echo "Applying migrations..."
python manage.py migrate --noinput

echo "Collecting static files..."
python manage.py collectstatic --noinput

if [ -n "${HOMOLOG_ADMIN_PASSWORD:-}" ]; then
  echo "Ensuring homolog admin..."
  python manage.py ensure_homolog_admin
fi

echo "Starting Gunicorn..."
exec gunicorn config.wsgi:application \
  --bind "${GUNICORN_BIND:-0.0.0.0:8000}" \
  --workers 2 \
  --timeout 120 \
  --access-logfile - \
  --error-logfile -
