#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
: "${RESTIC_REPOSITORY:?Configure o destino remoto}"
: "${RESTIC_PASSWORD_FILE:?Configure o arquivo privado de senha}"
: "${DATABASE_URL:?Configure o PostgreSQL}"
command -v restic >/dev/null
export BACKUP_DIR
BACKUP_DIR=$(mktemp -d)
trap 'rm -rf "$BACKUP_DIR"' EXIT
bash scripts/backup-mae-atleta.sh
cd "$BACKUP_DIR"/mae-atleta-*
sha256sum -c SHA256SUMS
restic backup --tag mae-atleta db.dump media.tar.gz SHA256SUMS
restic check
