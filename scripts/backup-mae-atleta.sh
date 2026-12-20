#!/usr/bin/env bash
# Execute in a trusted maintenance environment. Never store plaintext backups on public volumes.
set -euo pipefail
umask 077
: "${DATABASE_URL:?Configure a URL do Postgres por variável de ambiente segura.}"
: "${BACKUP_DIR:?Configure diretório privado, preferencialmente em volume criptografado.}"
mkdir -p "$BACKUP_DIR"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
target="$BACKUP_DIR/mae-atleta-$stamp"
tmp=$(mktemp -d "$BACKUP_DIR/.mae-atleta-$stamp.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
pg_dump --format=custom --dbname="$DATABASE_URL" --file="$tmp/db.dump"
pg_restore --list "$tmp/db.dump" >/dev/null
# Ensure this is run from repository root; custom deploy paths may need adjustment.
docker compose -f docker-compose.prod.yml --env-file .env.production exec -T api tar -C /app/media -czf - . >"$tmp/media.tar.gz"
tar -tzf "$tmp/media.tar.gz" >/dev/null
(cd "$tmp"; sha256sum db.dump media.tar.gz >SHA256SUMS)
mv "$tmp" "$target"
trap - EXIT
printf 'Backup consistente de arquivos criado em %s; transfira para destino externo criptografado e teste restauração.\n' "$target"
