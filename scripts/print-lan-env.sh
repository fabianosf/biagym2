#!/usr/bin/env bash
# Imprime o IP LAN e trechos prontos para o admin-web
set -euo pipefail

IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [ -z "$IP" ]; then
  IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") print $(i+1); exit}')"
fi

if [ -z "$IP" ]; then
  echo "Não foi possível detectar o IP LAN. Use: ip -4 addr"
  exit 1
fi

cat <<EOF
IP detectado: $IP

admin-web/.env.local:
  VITE_API_URL=http://$IP:8000/api
  VITE_HMR_HOST=$IP

Docker (opcional):
  LAN_HOST_IP=$IP docker compose up --build

Comandos no celular (2 terminais, sem Docker):
  cd biagym-backend && source venv/bin/activate && python manage.py runserver 0.0.0.0:8000
  cd admin-web && npm run dev

URLs no celular (mesma Wi-Fi, Chrome):
  Admin:      http://$IP:3000/login
  Aluno:      http://$IP:3000/aluno/login
  API docs:   http://$IP:8000/api/docs/
EOF
