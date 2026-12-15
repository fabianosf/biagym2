#!/bin/bash
# Instalação nova no host captei.shop. Não importa nem apaga a base antiga.
set -Eeuo pipefail
umask 077
cd "$(dirname "$0")/.."
[[ $EUID == 0 && $PWD == /opt/maeatleta-local ]] || { echo 'Use /opt/maeatleta-local como root.'; exit 1; }
unset COMPOSE_PROJECT_NAME LOCAL_PG_PASSWORD DATABASE_URL
prod(){ docker compose -p biagym-prod --env-file .env.production -f docker-compose.localpg.yml "$@"; }
api(){ prod run --rm --no-deps -T --user biagym --entrypoint python api manage.py "$@"; }
backup(){
  local dir=/root/maeatleta-backups target
  mkdir -p "$dir"
  target="$dir/$(date +%Y%m%d-%H%M%S).dump"
  prod exec -T postgres_local pg_dump -U maeatleta -d maeatleta -Fc > "$target.tmp"
  prod exec -T postgres_local pg_restore -l < "$target.tmp" >/dev/null
  mv "$target.tmp" "$target"
  echo "Backup PostgreSQL: $target"
}
if [[ ${1:-} == backup ]]; then backup; exit; fi
trap 'echo "Interrompido na linha $LINENO. Não apague volumes. Verifique os serviços antes de repetir."' ERR
volume=biagym-prod_prod_media_data
[[ $(docker inspect biagym-prod-api-1 --format '{{range .Mounts}}{{if eq .Destination "/app/media"}}{{.Name}}{{end}}{{end}}') == "$volume" ]]
docker inspect biagym-prod-web-1 >/dev/null
if [[ ! -e .env.production ]]; then
  if docker volume inspect biagym-prod_local_pg16 >/dev/null 2>&1; then
    echo "Volume já existe sem configuração local. Não será sobrescrito."; exit 1
  fi
  python3 - <<'PY'
import secrets
from pathlib import Path
pw=secrets.token_hex(32)
with Path('.env.production').open('x') as f:
    f.write(f"""LOCAL_PG_PASSWORD={pw}
DATABASE_URL=postgresql://maeatleta:{pw}@postgres_local:5432/maeatleta
SECRET_KEY={secrets.token_urlsafe(64)}
JWT_SECRET_KEY={secrets.token_urlsafe(64)}
ALLOWED_HOSTS=captei.shop
FRONTEND_URL=https://captei.shop
CORS_ORIGINS=https://captei.shop
CSRF_TRUSTED_ORIGINS=https://captei.shop
""")
PY
fi
grep -q '@postgres_local:5432/maeatleta$' .env.production
prod config --quiet
prod build api web
prod up -d --wait postgres_local
api check --deploy --fail-level WARNING
api shell -c 'from django.conf import settings; assert settings.DATABASES["default"]["HOST"]=="postgres_local"'
api migrate --noinput
if ! api shell -c 'from apps.users.models import User; import sys; sys.exit(0 if User.objects.filter(is_superuser=True).exists() else 1)'; then
  echo "Crie seu administrador real. A senha não aparece ao digitar."
  prod run --rm --no-deps --user biagym --entrypoint python api manage.py createsuperuser </dev/tty
fi
if [[ ! -e /root/maeatleta-aluna.txt ]]; then
  read -rp "Criar aluna de teste com os três vídeos? Digite SIM ou Enter para pular: " demo </dev/tty
  if [[ $demo == SIM ]]; then
    python3 -c 'import secrets; print(secrets.token_urlsafe(24))' > /root/maeatleta-aluna.txt
  fi
fi
if [[ -s /root/maeatleta-aluna.txt ]]; then
  api shell -c "$(cat scripts/localpg_demo.py)" < /root/maeatleta-aluna.txt
fi
backup
if command -v systemctl >/dev/null && systemctl is-active --quiet cron && [[ -d /etc/cron.d ]]; then
  echo '15 3 * * * root /bin/bash /opt/maeatleta-local/scripts/localpg.sh backup >>/var/log/maeatleta-backup.log 2>&1' >/etc/cron.d/maeatleta-local
  chmod 644 /etc/cron.d/maeatleta-local
  echo 'Dump diário configurado às 03:15 do servidor. Monitore espaço e copie para fora da VPS.'
else
  echo 'Cron indisponível. Backup manual: bash /opt/maeatleta-local/scripts/localpg.sh backup'
fi
echo 'A troca desconectará usuários e usará somente o banco novo. Não há reversão automática.'
read -rp 'Digite PUBLICAR para trocar a API e o site: ' ok </dev/tty
[[ $ok == PUBLICAR ]] || exit 0
for service in api web; do
  docker image tag "$(docker inspect -f '{{.Image}}' biagym-prod-$service-1)" "biagym-backup-$service:$(date +%Y%m%d-%H%M%S)"
done
prod up --no-build -d --wait --wait-timeout 180 api web
prod exec -T api python manage.py migrate --check
curl -fsS --max-time 15 https://captei.shop/api/health/ | python3 -c 'import sys,json; assert json.load(sys.stdin)["ready"]'
for route in login aluno; do curl -fsS --max-time 15 "https://captei.shop/$route" -o /dev/null; done
echo 'API e páginas responderam. Teste o login e a reprodução no navegador.'
