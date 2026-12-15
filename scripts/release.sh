#!/bin/sh
# Run on the Linux application host, from a reviewed checkout. Never sources the env file.
set -eu
cd "$(dirname "$0")/.."
case "${1:-}" in
  ''|--preflight) apply=no ;;
  --apply)
    if [ "${2:-}" != --backup-confirmed ]; then
      echo 'Confirme o backup restaurável do PostgreSQL e das mídias com --backup-confirmed.' >&2
      exit 2
    fi
    apply=yes ;;
  *) echo 'Uso: sh scripts/release.sh [--preflight | --apply --backup-confirmed]' >&2; exit 2 ;;
esac
[ -s .env.production ] || { echo 'Falta .env.production no host.' >&2; exit 1; }
prod() { docker compose --env-file .env.production -f docker-compose.prod.yml "$@"; }
check_api() {
  prod run --rm --no-deps -T --user biagym --entrypoint python api manage.py "$@"
}
prod config --quiet
prod build api web
prod run --rm --no-deps -T --user biagym --entrypoint python api - <<'PY'
import os
from urllib.parse import urlsplit

url = urlsplit(os.getenv('FRONTEND_URL', ''))
hosts = [s.strip() for s in os.getenv('ALLOWED_HOSTS', '').split(',')]
if url.scheme != 'https' or url.hostname not in hosts or url.path not in ('', '/'):
    raise SystemExit('Configure FRONTEND_URL como origem HTTPS de um domínio em ALLOWED_HOSTS.')
PY
check_api check --deploy --fail-level WARNING
check_api migrate --plan
if [ "$apply" = no ]; then
  echo 'Pré-verificação concluída. Nenhum serviço substituído ou migração aplicada.'
  exit 0
fi
prod up -d --no-build --wait --wait-timeout 180 api web
prod exec -T --user biagym api python manage.py migrate --check
prod exec -T --user biagym api python - <<'PY'
import os
from urllib.parse import urlsplit
import requests

origin = os.environ['FRONTEND_URL'].rstrip('/')
if urlsplit(origin).scheme != 'https':
    raise SystemExit('FRONTEND_URL deve usar HTTPS.')
for path in ('/api/health/', '/login', '/aluno'):
    reply = requests.get(origin + path, allow_redirects=False, timeout=15)
    if reply.status_code != 200:
        raise SystemExit(f'{path}: HTTP {reply.status_code}')
    if path == '/api/health/':
        if not reply.json().get('ready'):
            raise SystemExit('API indisponível.')
    elif 'id="root"' not in reply.text:
        raise SystemExit(f'{path}: não retornou o HTML da aplicação.')
    print(f'{path}: OK')
PY
echo 'Verifique login dos dois perfis, reprodução e histórico no navegador.'
