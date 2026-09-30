#!/bin/sh
# Sobe a homologação. Na primeira vez gera segredo, senha do Postgres e senha do admin.
# Always refreshes LAN_HOST_IP / CORS / CSRF for the current Wi-Fi IP.
set -eu
cd "$(dirname "$0")/.."

LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [ -z "$LAN_IP" ]; then
  LAN_IP=127.0.0.1
fi

if [ ! -f .env.homolog ]; then
  SECRET="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
  JWT="$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')"
  PG="$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')"
  ADMIN_PW="$(python3 -c 'import secrets; print(secrets.token_urlsafe(18))')"
  umask 077
  cat > .env.homolog <<EOF
SECRET_KEY=${SECRET}
JWT_SECRET_KEY=${JWT}
POSTGRES_PASSWORD=${PG}
DEBUG=False
DJANGO_ALLOW_ALL_HOSTS=False
SERVE_MEDIA=True
SECURE_SSL_REDIRECT=False
LAN_HOST_IP=${LAN_IP}
ALLOWED_HOSTS=localhost,127.0.0.1,${LAN_IP}
CORS_ORIGINS=http://localhost:3010,http://127.0.0.1:3010,http://${LAN_IP}:3010
CSRF_TRUSTED_ORIGINS=http://localhost:3010,http://127.0.0.1:3010,http://${LAN_IP}:3010
FRONTEND_URL=http://${LAN_IP}:3010
HOMOLOG_ADMIN_EMAIL=admin.homolog@biagym.local
HOMOLOG_ADMIN_PASSWORD=${ADMIN_PW}
VITE_API_URL=/api
EOF
  cat > .homolog-credentials <<EOF
admin_email=admin.homolog@biagym.local
admin_password=${ADMIN_PW}
api=http://${LAN_IP}:3010/api
web=http://${LAN_IP}:3010
EOF
  echo "Credenciais novas em .homolog-credentials (não versionar)."
else
  # Refresh LAN-bound values without rotating secrets
  # shellcheck disable=SC1091
  set -a
  # shellcheck disable=SC1091
  . ./.env.homolog
  set +a
  umask 077
  tmp="$(mktemp)"
  grep -vE '^(LAN_HOST_IP|ALLOWED_HOSTS|CORS_ORIGINS|CSRF_TRUSTED_ORIGINS|FRONTEND_URL|VITE_API_URL|SECURE_SSL_REDIRECT)=' .env.homolog > "$tmp" || true
  cat >> "$tmp" <<EOF
LAN_HOST_IP=${LAN_IP}
ALLOWED_HOSTS=localhost,127.0.0.1,${LAN_IP}
CORS_ORIGINS=http://localhost:3010,http://127.0.0.1:3010,http://${LAN_IP}:3010
CSRF_TRUSTED_ORIGINS=http://localhost:3010,http://127.0.0.1:3010,http://${LAN_IP}:3010
FRONTEND_URL=http://${LAN_IP}:3010
VITE_API_URL=/api
SECURE_SSL_REDIRECT=False
EOF
  mv "$tmp" .env.homolog
  if [ -f .homolog-credentials ]; then
    ADMIN_EMAIL="$(grep '^admin_email=' .homolog-credentials | cut -d= -f2-)"
    ADMIN_PASSWORD="$(grep '^admin_password=' .homolog-credentials | cut -d= -f2-)"
    cat > .homolog-credentials <<EOF
admin_email=${ADMIN_EMAIL}
admin_password=${ADMIN_PASSWORD}
api=http://${LAN_IP}:3010/api
web=http://${LAN_IP}:3010
EOF
  fi
  echo "Atualizou IP LAN em .env.homolog → ${LAN_IP}"
fi

docker compose -f docker-compose.homolog.yml --env-file .env.homolog up --build -d

echo "Aguardando o gateway..."
i=0
while [ "$i" -lt 40 ]; do
  if curl -sf -o /dev/null "http://127.0.0.1:3010/api/auth/csrf/"; then
    echo "Homologação no ar (same-origin)."
    echo "App  http://${LAN_IP}:3010"
    echo "Aluno http://${LAN_IP}:3010/aluno"
    echo "Admin http://${LAN_IP}:3010/login"
    exit 0
  fi
  i=$((i + 1))
  sleep 3
done

echo "O gateway não respondeu a tempo. Veja: docker compose -f docker-compose.homolog.yml logs" >&2
exit 1
