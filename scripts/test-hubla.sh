#!/usr/bin/env bash
# Isolated backend, local webhook and synthetic accounts. Never contact checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
temp=$(mktemp -d)
trap 'if [[ -n ${api:-} ]]; then kill "$api" || true; fi; if [[ -n ${web:-} ]]; then kill "$web" || true; fi; rm -rf "$temp"' EXIT
export CSRF_TRUSTED_ORIGINS=http://127.0.0.1:3097
export WELCOME_TEST_DIR="$temp" WHATSAPP_ENABLED=False WEB_ORIGIN=http://127.0.0.1:3097
export DATABASE_URL="sqlite:///$temp/test.sqlite3" DEBUG=True HUBLA_ENABLED=True HUBLA_SANDBOX=True
export SECRET_KEY=$(openssl rand -hex 40) HUBLA_WEBHOOK_TOKEN=$(openssl rand -hex 24)
export HUBLA_CHECKOUT_URL=https://pay.hubla.com.br/example HUBLA_PRODUCT_IDS=example HUBLA_PROGRAM_IDS="" HUBLA_PORTAL_URL=""
export VITE_API_URL=/api VITE_API_PROXY_TARGET=http://127.0.0.1:8097 PLAYWRIGHT_BASE_URL=http://127.0.0.1:3097
cd biagym-backend
export PYTHONPATH="$temp:${PYTHONPATH:-}" DJANGO_SETTINGS_MODULE=hubla_test
cat >"$temp/hubla_test.py" <<'PY'
from config.settings import *
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": os.path.join(os.path.dirname(__file__), "test.sqlite3")}}
from django.core.mail.backends.locmem import EmailBackend
class TestOutbox(EmailBackend):
    def send_messages(self, messages):
        for message in messages:
            if message.to == ["invite@example.com"]:
                with open(os.path.join(os.environ["WELCOME_TEST_DIR"], "welcome.txt"), "w") as f:
                    f.write(message.body)
        return super().send_messages(messages)
EMAIL_BACKEND = "hubla_test.TestOutbox"
PY
python manage.py migrate --noinput >/dev/null
python manage.py shell -c 'from apps.core.tests.factories import create_student,create_admin; create_student(); create_admin(); user=create_student(email="invite@example.com",access_code="INVITE",must_set_password=True,status="pending"); print(user.pk)' >"$temp/student.txt"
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
