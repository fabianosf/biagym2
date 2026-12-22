#!/usr/bin/env bash
# Isolated backend, local webhook and synthetic accounts. Never contact checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
temp=$(mktemp -d)
trap 'if [[ -n ${api:-} ]]; then kill "$api" || true; fi; if [[ -n ${web:-} ]]; then kill "$web" || true; fi; rm -rf "$temp"' EXIT
export DATABASE_URL="sqlite:///$temp/test.sqlite3" DEBUG=True HUBLA_ENABLED=True HUBLA_SANDBOX=True
export SECRET_KEY=$(openssl rand -hex 40) HUBLA_WEBHOOK_TOKEN=$(openssl rand -hex 24)
export HUBLA_CHECKOUT_URL=https://pay.hubla.com.br/example HUBLA_PRODUCT_IDS=example HUBLA_PROGRAM_IDS="" HUBLA_PORTAL_URL=""
export VITE_API_URL=/api VITE_API_PROXY_TARGET=http://127.0.0.1:8097 PLAYWRIGHT_BASE_URL=http://127.0.0.1:3097
cd biagym-backend
export PYTHONPATH="$temp:${PYTHONPATH:-}" DJANGO_SETTINGS_MODULE=hubla_test
cat >"$temp/hubla_test.py" <<'PY'
from config.settings import *
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": os.path.join(os.path.dirname(__file__), "test.sqlite3")}}
EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
PY
python manage.py migrate --noinput >/dev/null
python manage.py shell -c 'from apps.core.tests.factories import create_student,create_admin; create_student(); create_admin()'
python manage.py runserver 127.0.0.1:8097 --noreload &
api=$!
cd ../admin-web
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 3097 &
web=$!
for i in {1..30}; do
  kill -0 "$api" "$web"
  if curl -fsS "$PLAYWRIGHT_BASE_URL/api/billing/checkout/" 2>/dev/null | grep -q example; then break; fi
  sleep 1
done
kill -0 "$api" "$web"
node node_modules/@playwright/test/cli.js test e2e/billing.spec.ts --workers=1
