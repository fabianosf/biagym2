#!/bin/sh
# Sobe a homologação. Na primeira vez gera segredo, senha do Postgres e senha do admin.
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
LAN_HOST_IP=${LAN_IP}
ALLOWED_HOSTS=localhost,127.0.0.1,${LAN_IP}
CORS_ORIGINS=http://localhost:3010,http://127.0.0.1:3010,http://${LAN_IP}:3010
CSRF_TRUSTED_ORIGINS=http://localhost:3010,http://127.0.0.1:3010,http://${LAN_IP}:3010
FRONTEND_URL=http://${LAN_IP}:3010
HOMOLOG_ADMIN_EMAIL=admin.homolog@biagym.local
HOMOLOG_ADMIN_PASSWORD=${ADMIN_PW}
VITE_API_URL=http://${LAN_IP}:8010/api
EOF
  cat > .homolog-credentials <<EOF
admin_email=admin.homolog@biagym.local
admin_password=${ADMIN_PW}
api=http://${LAN_IP}:8010
web=http://${LAN_IP}:3010
EOF
  echo "Credenciais novas em .homolog-credentials (não versionar)."
else
  echo "Reusando .env.homolog"
fi

docker compose -f docker-compose.homolog.yml --env-file .env.homolog up --build -d

echo "Aguardando a API..."
i=0
while [ "$i" -lt 40 ]; do
  if curl -sf -o /dev/null "http://127.0.0.1:8010/admin/login/"; then
    echo "Homologação no ar."
    echo "API  http://${LAN_IP}:8010"
    echo "Web  http://${LAN_IP}:3010/aluno"
    echo "Fora desta rede o celular precisa da URL pública com HTTPS; este compose é HTTP na LAN."
    exit 0
  fi
  i=$((i + 1))
  sleep 3
done

echo "A API não respondeu a tempo. Veja: docker compose -f docker-compose.homolog.yml logs api" >&2
exit 1
