#!/usr/bin/env bash
# Imprime o IP LAN e as URLs da homologação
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

Uso na rede (homologação):
  ./scripts/up-homolog.sh

URLs no celular (mesma Wi-Fi, Chrome):
  Admin: http://$IP:3010/login
  Aluno: http://$IP:3010/aluno/login
  API:   http://$IP:8010/api/docs/

O admin entra com o e-mail e a senha de .homolog-credentials.
A aluna é criada no painel (Nova aluna) e entra com e-mail e código.
EOF
