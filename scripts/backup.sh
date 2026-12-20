#!/bin/sh
set -eu
umask 077
cd /backups
while :; do
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  if pg_dump --dbname="${DATABASE_URL:?}" -Fc -f "$stamp.dump.part" &&
     pg_restore -l "$stamp.dump.part" >/dev/null &&
     tar -czf "$stamp.tar.gz.part" -C /media . &&
     mv "$stamp.tar.gz.part" "$stamp.tar.gz" &&
     mv "$stamp.dump.part" "$stamp.dump"; then
    find . -type f \( -name '*.dump' -o -name '*.tar.gz' \) -mtime +13 -delete
    sleep 86400
  else
    echo "Erro no backup $stamp" >&2
    rm -f "$stamp.dump.part" "$stamp.tar.gz.part"
    sleep 1800
  fi
done
