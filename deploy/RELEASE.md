# Atualização do BiaGym

Para o layout já descrito neste repositório: host Linux com Docker Compose v2 recente, proxy HTTPS do sistema, API em 127.0.0.1:8010, web em 127.0.0.1:3010, PostgreSQL externo e volume de mídia do projeto Compose `biagym-prod`. Confirme isso no host antes de seguir. Se o layout ou o volume forem diferentes, não suba outra pilha: adapte o procedimento primeiro. Não inicie o Caddy junto do Nginx.

## Antes de publicar

1. Use o diretório do checkout correto e uma conta de implantação autorizada. Confira `git status --short`, registre o SHA da versão em execução e identifique as imagens e volumes atuais. Preserve alterações locais e mantenha cópias das imagens anteriores para reversão. Use a revisão aprovada e testada; não use `git reset --hard`.
2. Preserve o arquivo existente `.env.production` fora do Git. **Somente em instalação nova**, use `(umask 077; cp -n deploy/production.env.example .env.production)`. Preencha duas chaves diferentes (gere cada uma com `python3 -c 'import secrets; print(secrets.token_urlsafe(64))'`), `DATABASE_URL` PostgreSQL, domínio e origens HTTPS. Não troque as chaves da aplicação em uma atualização rotineira. Não coloque dados privados em `VITE_*`.
3. Verifique o [proxy, DNS e certificado](DOMAIN.md). Ajuste os domínios dos modelos ao seu host. Mantenha `/api/`, `/admin/`, `/static/` e `/media/` apontando para a API. Confirme que todos os subdomínios suportam HTTPS antes de ativar HSTS com subdomínios. Mídia local é o padrão; use o Supabase opcional só para conteúdo destinado a URLs públicas.
4. Reproduza a atualização em homologação e teste a restauração do PostgreSQL e da mídia. Agende uma janela de manutenção. O mesmo host precisa conseguir resolver e acessar o domínio HTTPS.
5. Na raiz da revisão escolhida, rode `sh scripts/release.sh --preflight`. Isso constrói as imagens (mantém os contêineres atuais), valida a configuração e lista as migrações, inclusive as de dependências do Django. O comando não executa migrações. Interrompa se houver erro ou migração inesperada.

## Publicação

Suspenda escritas durante a manutenção. Faça e confira um backup consistente do PostgreSQL, do volume de mídia e da configuração. Proteja os backups e guarde uma cópia fora do host. Depois de confirmar a restauração e revisar o plano:

```sh
sh scripts/release.sh --apply --backup-confirmed
```

O script repete a pré-verificação, atualiza apenas `api` e `web` e aguarda os dois serviços. A inicialização da API roda as migrações e coleta estáticos. O script verifica migrações pendentes, `/api/health/`, `/login` e `/aluno`. Um erro depois da troca pode deixar a nova versão parcialmente ativa: **não há reversão automática**.

Somente se for a primeira instalação e não existir administrador, use `docker compose --env-file .env.production -f docker-compose.prod.yml exec --user biagym api python manage.py createsuperuser`. Nunca execute o seed da demo em produção.

Antes de liberar o tráfego, teste logins, upload, reprodução com avanço, conclusão, histórico e saída com contas apropriadas. Confira os logs dos serviços e acompanhe erros HTTP e espaço em disco. Agende backups e teste sua restauração periodicamente.

## Reversão

Mantenha as escritas suspensas. Confira o estado das migrações e os logs. Se o esquema continuar compatível, restaure configuração e imagens da revisão anterior e recrie apenas `api` e `web`. Se houver mudança incompatível, pare a API e valide a restauração do snapshot e da mídia em uma base separada antes de apontar a versão anterior para ela. Preserve os dados mais recentes para reconciliação. Não remova volumes. Repita as verificações HTTPS e funcionais antes de reabrir.
