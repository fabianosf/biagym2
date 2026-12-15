#!/bin/sh
# Only the dev stack: bind a local file via stdin when recreating the API container.
set -eu
cd "$(dirname "$0")/.."
umask 077
dev() { docker compose -f docker-compose.yml "$@"; }
# Keep the host mount point owned by the caller, not the Docker daemon.
mkdir -p admin-web/node_modules
dev up --build -d --wait
if [ -f .demo-credentials ]; then
  dev exec -T --user biagym api sh -c 'umask 077; cat > /app/.demo-credentials' < .demo-credentials
fi
dev exec -T --user biagym api python manage.py seed_demo
if [ ! -f .demo-credentials ]; then
  dev exec -T --user biagym api cat /app/.demo-credentials > .demo-credentials
fi
echo 'Abra http://localhost:3000/login ou http://localhost:3000/aluno. Senhas em .demo-credentials.'
