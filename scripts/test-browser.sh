#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
cleanup() {
  if [[ -n ${web:-} ]]; then kill "$web" 2>/dev/null || true; fi
  if [[ -n ${api:-} ]]; then kill "$api" 2>/dev/null || true; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
export DEBUG=True COMMERCIAL_MODE=True DATABASE_URL="sqlite:///$tmp/test.sqlite3" MEDIA_ROOT="$tmp/media"
export EMAIL_BACKEND=django.core.mail.backends.locmem.EmailBackend
export BETA_ADMIN_EMAIL=admin@example.test BETA_STUDENT_EMAIL=student@example.test
export BETA_ADMIN_PASSWORD="$(python -c 'import secrets; print(secrets.token_urlsafe(24))')"
export BETA_STUDENT_PASSWORD="$(python -c 'import secrets; print(secrets.token_urlsafe(24))')"
export PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 VITE_API_URL=/api VITE_API_PROXY_TARGET=http://127.0.0.1:8000
cd biagym-backend
python manage.py migrate --noinput >/dev/null
python manage.py shell <<'PY'
import os
from datetime import timedelta
from django.utils import timezone
from apps.core.tests.factories import create_admin, create_student
from apps.commercial.models import Subscription, Invoice
create_admin(email=os.environ['BETA_ADMIN_EMAIL'], password=os.environ['BETA_ADMIN_PASSWORD'])
student = create_student(email=os.environ['BETA_STUDENT_EMAIL'], password=os.environ['BETA_STUDENT_PASSWORD'], first_name='Mariana')
sub = Subscription.objects.create(user=student, external_id='sample', product_id='sample')
now = timezone.now()
Invoice.objects.create(subscription=sub, external_id='sample', version=1, status='paid', paid_at=now, paid_until=now+timedelta(days=1))
PY
python manage.py runserver 127.0.0.1:8000 --noreload &
api=$!
cd ../admin-web
node node_modules/vite/bin/vite.js --host 127.0.0.1 &
web=$!
for i in {1..30}; do
  kill -0 "$api" "$web"
  if curl -fsS "$PLAYWRIGHT_BASE_URL/api/commercial/config/" 2>/dev/null | grep -q commercial_mode; then break; fi
  sleep 1
done
kill -0 "$api" "$web"
npm run test:e2e -- --workers=1
