# Troca de domínio e notas de produção

Este host serve a SPA e a API no **mesmo site** via Nginx (`/` → web :3010, `/api/` → API :8010).
Cookies JWT são host-only (sem `JWT_COOKIE_DOMAIN`), então mudar o domínio público não exige
alterar código — só env + Nginx + DNS.

## Não ligue o Caddy neste servidor

O perfil `caddy` em `docker-compose.prod.yml` existe para hosts sem Nginx nas portas 80/443.
Aqui o Nginx do sistema já ocupa 80/443 para vários sites. Subir o Caddy quebra o restante.

```bash
# Correto neste servidor
docker compose --env-file .env.production -f docker-compose.prod.yml up --build -d api web

# Errado (não use)
# docker compose ... --profile caddy up -d
```

## Checklist ao trocar o domínio

1. DNS A/AAAA do domínio novo → IP do servidor.
2. Certificado Let's Encrypt (ou equivalente) para o domínio novo.
3. Copiar/adaptar `deploy/nginx-captei.shop.conf` → `server_name` + caminhos SSL.
4. Em `.env.production` no servidor:
   - `ALLOWED_HOSTS=novo.dominio`
   - `CSRF_TRUSTED_ORIGINS=https://novo.dominio`
   - `CORS_ORIGINS=https://novo.dominio`
   - `FRONTEND_URL=https://novo.dominio`
   - Deixe `JWT_COOKIE_DOMAIN` vazio (host-only).
5. Rebuild do web se `VITE_API_URL` mudar (hoje: `/api` no compose).
6. `nginx -t && systemctl reload nginx`
7. Smoke: login admin e aluno; DevTools → Application → Cookies `biagym-access` HttpOnly; sem JWT no `localStorage`.
