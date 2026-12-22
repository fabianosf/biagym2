# BiaGym — Sistema de Gestão de Treinos

Plataforma de gestão de treinos, com painel **administrativo** e **portal do aluno** no navegador. O backend centraliza usuários, programas, treinos, atribuições e analytics.

Repositório: [github.com/fabianosf/biagym2](https://github.com/fabianosf/biagym2)

## Arquitetura

Monorepo com três pastas na raiz — não há backend alternativo nem `package.json` na raiz.

```
biagym/
├── biagym-backend/   # API Django REST Framework
├── admin-web/        # Painel admin + portal aluno (Vite + React)
└── telas/            # Mockups e referências de UI
```

## Stack

| Camada | Tecnologias |
|--------|-------------|
| **Backend** | Django 4.2, DRF, SimpleJWT, dj-rest-auth, django-allauth |
| **Admin Web** | Vite, React 18, TypeScript, Tailwind CSS, Recharts, Zustand |
| **Banco** | SQLite (dev) ou PostgreSQL (prod) |
| **Mídia** | Upload local via API ou Supabase Storage (opcional) |

## Funcionalidades

### Admin (`admin-web`)
- Dashboard e analytics com métricas de alunos, treinos e engajamento
- Gestão de alunos, programas, treinos e códigos de acesso
- Atribuição individual ou em lote (programas/treinos → alunos)
- Upload de vídeos e imagens
- Dark mode e i18n (PT/EN)
- Layout responsivo (desktop e celular)

### Aluno (`admin-web` → `/aluno`)
- Primeiro acesso: e-mail + código do treinador → cria a senha
- Depois: login com e-mail + senha em `/aluno`
- Treinos e programas atribuídos, player de vídeo, favoritos, histórico e progresso

---

## Pré-requisitos

- **Opção A (Docker):** Docker + Docker Compose
- **Opção B (local):** Python 3.11+, Node.js 18+, npm

---

## Usar na rede

O caminho de uso é a homologação: Postgres, `DEBUG` desligado, senha do admin gerada na hora e vídeos que permanecem depois do restart.

```bash
./scripts/up-homolog.sh
```

Na primeira subida, o e-mail e a senha do admin ficam em `.homolog-credentials` (não vai para o git).

| Quem | URL |
|------|-----|
| Admin | `http://SEU_IP:3010/login` |
| Aluno | `http://SEU_IP:3010/aluno` |
| API | `http://SEU_IP:3010/api/` (same-origin via gateway) |

O admin cria a aluna em **Nova aluna**, entrega o e-mail e o código, sobe o vídeo e atribui o treino ou o programa. A aluna usa o código **uma vez** para criar a senha; nas próximas vezes entra com e-mail e senha.

O compose de desenvolvimento (`docker compose up`, portas 3000 e 8000, `seed_users`) fica para o notebook. Não é o acesso de quem vai testar.

## Setup com Docker de desenvolvimento (API + Admin Web + PostgreSQL)

Na raiz do monorepo:

```bash
# Subir tudo (primeira vez ou após mudanças)
docker compose up --build

# Subir em background
docker compose up --build -d

# Parar
docker compose down

# Restart
docker compose restart
```

| Serviço | URL |
|---------|-----|
| Admin | `http://localhost:3000` |
| Login admin | `http://localhost:3000/login` |
| Portal aluno | `http://localhost:3000/aluno` |
| API | `http://localhost:8000` |
| Swagger | `http://localhost:8000/api/docs/` |

Criar usuários de teste (com a stack rodando):

```bash
docker compose exec api python manage.py seed_users
```

Variáveis da API vêm do `docker-compose.yml` (`DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL`, `SECRET_KEY`, `MEDIA_ROOT`, etc.).

> **Teste no celular:** use a [homologação](#usar-na-rede). O compose desta seção é o de desenvolvimento no PC.

Para testar admin no celular **com Docker**, descubra o IP (`./scripts/print-lan-env.sh`) e suba assim:

```bash
LAN_HOST_IP=192.168.0.17 docker compose up --build
```

Isso injeta o IP em `VITE_API_URL` e `VITE_HMR_HOST` do serviço `admin-web`. A API já aceita hosts LAN (`DJANGO_ALLOW_ALL_HOSTS=True`).

Para desenvolvimento local **sem** Docker, copie `biagym-backend/.env.example` → `biagym-backend/.env` e rode os serviços manualmente (seção [Setup rápido](#setup-rápido-local-sem-docker) e [Usar no celular (LAN)](#usar-no-celular-lan)).

> **Celery/Redis:** configurados no projeto, mas **não há tasks em uso** — o Compose sobe `api`, `admin-web` e `postgres` (sem worker Redis).

> **Build estático** (fora do Compose): `cd admin-web && npm run build` com `VITE_API_URL` apontando para a API.

---

## Setup rápido (local, sem Docker)

### 1. Backend

```bash
cd biagym-backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
python manage.py migrate
python manage.py seed_users       # cria admin e aluno de teste
python manage.py runserver 0.0.0.0:8000
```

| Serviço | URL |
|---------|-----|
| API | `http://localhost:8000` |
| Swagger | `http://localhost:8000/api/docs/` |

> Em `DEBUG=True`, o IP da rede local é adicionado automaticamente ao `ALLOWED_HOSTS` para testes no celular.

### 2. Admin Web

```bash
cd admin-web
npm install
cp .env.example .env.local
npm run dev
```

| Área | URL |
|------|-----|
| Admin | `http://localhost:3000` |
| Login admin | `http://localhost:3000/login` |
| Portal aluno | `http://localhost:3000/aluno` |

O Vite está configurado com `host: true` e porta `3000` — no PC use `http://localhost:3000`; no celular use o IP da máquina (detalhes na seção [Usar no celular (LAN)](#usar-no-celular-lan)).

---

## Usar no celular (LAN)

Guia para testar na mesma Wi-Fi: admin e aluno no Chrome do celular. Não é deploy na nuvem — é IP local + HTTP.

### Checklist

- [ ] **Mesma Wi-Fi** — PC/notebook e celular na mesma rede (evite guest network / isolamento AP).
- [ ] **IP da máquina** — no celular use `http://192.168.x.x:...`, **nunca** `localhost` nem `127.0.0.1`.
- [ ] **Firewall** — libere no PC a porta **3010** (SPA + API same-origin).
- [ ] **Android + HTTP** — a homologação na rede local usa HTTP sem TLS. Se a API ou o vídeo falharem só no celular, confira o firewall.
- [ ] **Credenciais** — na primeira subida, leia o admin em `.homolog-credentials`. A aluna é criada no painel, em Nova aluna.

### Caminho de uso: homologação

```bash
chmod +x scripts/up-homolog.sh scripts/print-lan-env.sh
./scripts/print-lan-env.sh
./scripts/up-homolog.sh
```

| Perfil | Onde abrir | URL |
|--------|------------|-----|
| **Admin** | Chrome ou Safari no celular | `http://SEU_IP:3010/login` |
| **Aluno** | Chrome ou Safari no celular | `http://SEU_IP:3010/aluno` |

Fluxo do produto: admin cria a aluna e recebe o código → sobe o vídeo → atribui o treino ou o programa → a aluna cria a senha com o código → depois entra com e-mail e senha.

#### 4. O que o backend faz em `DEBUG=True`

- Detecta IP LAN em `ALLOWED_HOSTS`
- CORS permissivo para dev (`CORS_ALLOW_ALL_ORIGINS`)
- `CSRF_TRUSTED_ORIGINS` inclui `http://SEU_IP:3000`
- URLs de mídia salvas com `localhost` são reescritas para o IP da requisição (vídeos no celular)

### Desenvolvimento no notebook

`docker compose up` sobe a API em `8000` e o Vite em `3000`, com `DEBUG` ligado. O `seed_users` cria o admin e a aluna de teste desse ambiente. Quem for usar de verdade fica na [homologação](#usar-na-rede).

Opcional — `.env` na raiz do monorepo (lido pelo Compose):

```env
LAN_HOST_IP=192.168.0.17
```

Veja `.env.example` na raiz.

---

## Contas de teste

Após `python manage.py seed_users` (ou `docker compose exec api python manage.py seed_users`), o terminal exibe as credenciais. Resumo:

| Perfil | Onde entrar | Credenciais |
|--------|-------------|-------------|
| **Admin (homologação)** | `http://SEU_IP:3010/login` | E-mail e senha em `.homolog-credentials` |
| **Aluno** | `http://SEU_IP:3010/aluno` | E-mail + senha (após criar senha com o código) |

---

## Fluxo de autenticação

Sessão via **JWT em cookies httpOnly** (`biagym-access` / `biagym-refresh`), não em `localStorage`. O front envia cookies same-site e header CSRF nas mutações. Tokens não ficam expostos a JS de terceiros.

### Admin
1. Login com e-mail + senha → `POST /api/auth/login/`
2. Sessão em cookies httpOnly + CSRF

### Aluno
1. Admin cria a aluna (conta ativa e código gerados na hora)
2. Aluna valida o código → `POST /api/users/login_with_code/` → recebe `must_set_password`
3. Aluna define a senha → `POST /api/users/set_password_with_code/`
4. Próximos acessos: e-mail + senha → `POST /api/users/login_with_password/` (mesmos cookies)
5. Código já usado não serve de novo; o treinador emite outro se precisar resetar a senha

---

## Endpoints principais

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/login/` | Login admin (cookies) |
| POST | `/api/auth/token/refresh/` | Renovar sessão (cookie) |
| POST | `/api/users/login_with_code/` | Validar código (primeiro acesso) |
| POST | `/api/users/set_password_with_code/` | Criar senha com código |
| POST | `/api/users/login_with_password/` | Login aluno com senha |
| GET | `/api/users/dashboard/student/` | Dashboard do aluno |
| GET | `/api/users/dashboard/admin/` | Analytics do admin |
| GET/POST | `/api/programs/` | Programas |
| GET/POST | `/api/workouts/` | Treinos |
| GET/POST | `/api/assignments/` | Atribuições |
| GET/POST | `/api/users/access-codes/` | Códigos de acesso |
| POST | `/api/users/access-codes/generate/` | Gerar códigos |
| POST | `/api/media/upload/` | Upload de mídia |

Documentação completa: `http://localhost:8000/api/docs/`

---

## Variáveis de ambiente

Cada projeto inclui um `.env.example`:

| Projeto | Arquivo | Variável principal |
|---------|---------|-------------------|
| Backend | `biagym-backend/.env.example` | `DATABASE_URL`, `SECRET_KEY`, `JWT_SECRET_KEY`, `MEDIA_ROOT` |
| Admin | `admin-web/.env.example` | `VITE_API_URL` (build: `npm run build`) |
| Docker | `docker-compose.yml` + `.env` opcional na raiz | `LAN_HOST_IP`, `DATABASE_URL`, `SECRET_KEY`, `DEBUG`, `MEDIA_ROOT` |

**Supabase** (opcional): configure `VITE_SUPABASE_*` no admin e `SUPABASE_*` no backend para armazenamento de vídeos/imagens na nuvem. Sem credenciais válidas, os uploads vão para o backend local.

---

## Scripts úteis

```bash
# Raiz — IP LAN + trechos .env prontos
./scripts/print-lan-env.sh

# Backend — suite de testes
cd biagym-backend && ./run_tests.sh

# Backend — recriar usuários de teste
python manage.py seed_users

# Admin — build de produção
npm run build
```

---

## Licença

Projeto privado — todos os direitos reservados.

## Mãe Atleta • acompanhamento e operação

Na ficha da aluna, atribua treinos ativos e configure séries, carga, avaliações e metas. Em Mãe Atleta, escolha a modalidade, selecione os treinos, registre as etapas e o profissional responsável. A liberação controla a exibição da orientação no perfil. Os treinos já atribuídos continuam disponíveis separadamente. Para suspender um treino, bloqueie também sua atribuição. A indicação e a revisão são responsabilidade do profissional.

Na área da aluna, abra Perfil para mensagens, metas, evolução, assinatura e privacidade. No player, registre a execução e finalize o treino para contar o dia no desafio semanal. A semana inicia na segunda em São Paulo. O WhatsApp abre uma conversa pelo telefone da aluna. Não há disparos automáticos.

Registre cada ciclo manualmente com valor e vencimento na ficha. Confirme o recebimento após conferir o pagamento. O painel exporta CSV por mês de vencimento. O registro não movimenta dinheiro nem bloqueia o acesso automaticamente.

### Implantação

- No backend, execute `python manage.py migrate` antes de iniciar a nova versão. A imagem Docker já faz isso. Para dados locais, consulte [DEMO.md](biagym-backend/DEMO.md).
- Defina WEB_ORIGIN com a origem HTTPS do frontend, DEFAULT_FROM_EMAIL, EMAIL_HOST, EMAIL_PORT, EMAIL_USE_TLS, EMAIL_HOST_USER e EMAIL_HOST_PASSWORD no ambiente de produção. Valide a entrega em uma caixa de teste. Links de senha expiram em 30 minutos.
- O serviço backup do Compose de produção exige DATABASE_URL do PostgreSQL acessível ao pg_dump 17. Salva o banco e o volume de mídia local diariamente em prod_backups, com retenção de cerca de 14 dias. Confira os logs e copie os arquivos para armazenamento externo protegido. Configure cópia separada dos objetos do Supabase.
- Para simular restauração em ambiente isolado, use `pg_restore --exit-on-error --no-owner -d banco_vazio arquivo.dump` e extraia o par correspondente com `tar -xzf arquivo.tar.gz -C diretorio_vazio`. Confira cadastros, histórico e mídia antes de qualquer troca de ambiente.
- A administração recebe pedidos de exclusão nas notificações. Verifique identidade e retenção, trate também os arquivos externos e registre o atendimento. A auditoria da ficha cobre as ações de acompanhamento. Valide políticas de privacidade e bases de tratamento antes de usar dados reais.

## Assinaturas mensais pela Hubla

A integração começa desligada. As cobranças manuais descritas acima continuam como controles separados. **Ao ligar HUBLA_ENABLED, todas as alunas precisam de uma fatura válida da Hubla ou cortesia vigente**, inclusive as antigas com baixa manual. Planeje a migração e confira as alunas e programas antes da troca. Não habilite em uma base com períodos manuais ainda vigentes sem reconciliá-los.

### Configuração

1. Faça backup, instale a versão do painel e da API e rode `python manage.py migrate`. Teste primeiro em um banco separado. Configure WEB_ORIGIN em HTTPS e SMTP para enviar o link de primeiro acesso. Não use o backend de e-mail de console com dados reais.
2. Na Hubla crie uma oferta mensal recorrente de um único produto, quantidade 1, sem período grátis, pacote ou item adicional. Configure o preço e os cupons da turma beta na Hubla. Copie o link da oferta para HUBLA_CHECKOUT_URL e, opcionalmente, o link da área de assinantes para HUBLA_PORTAL_URL. Use links oficiais HTTPS em hubla.com.br ou hub.la. O cadastro usa o mesmo e-mail da compra.
3. Configure HUBLA_PRODUCT_IDS com os IDs permitidos separados por vírgula. Em HUBLA_PROGRAM_IDS informe os UUIDs dos programas comuns a todas as ofertas mensais, também separados por vírgula. O pagamento atribui os programas ativos, preservando os bloqueios individuais. Lista vazia mantém somente as atribuições da treinadora. Confira a disponibilidade de treinos antes de vender.
4. Configure webhook 2.0.0 por produto para `https://SEU-DOMINIO/api/billing/hubla/webhook/`. Guarde HUBLA_WEBHOOK_TOKEN no ambiente privado da API. São validados x-hubla-token, x-hubla-sandbox e x-hubla-idempotency. Use HUBLA_ENABLED=True e HUBLA_SANDBOX=True em homologação. Não reutilize banco, token ou IDs de teste na produção.
5. Selecione invoice.created, invoice.payment_succeeded, invoice.payment_failed, invoice.expired, invoice.status_updated, invoice.refunded, subscription.created, subscription.activated, subscription.renewal_disabled, subscription.renewal_enabled, subscription.deactivated, subscription.expiring e subscription.expired quando disponíveis. Verifique no painel o último evento e no provedor os envios com erro. Reenvie eventos corrigidos em caso de divergência de conta ou de configuração.
6. O Compose de produção inclui o serviço reminders. Em outros ambientes agende `python manage.py remind_subscriptions` a cada hora. Um aviso interno por fatura é enviado nos três dias finais da vigência. O controle de acesso independe desse serviço.

### Regras e homologação

- Apenas invoice.payment_succeeded com status paid concede acesso. O mês é calculado a partir da maior data entre saleDate e dueDate, com ajuste para o último dia do mês seguinte. Valide esse cálculo contra o ciclo efetivo da oferta, inclusive pagamento antecipado, atraso e virada do mês. Não use com créditos, prorrogações ou ciclos especiais sem adaptar essa regra.
- O desligamento da renovação preserva o período pago. Desativação, estorno, disputa e reembolso integral podem retirar o acesso. Cancelamentos, cupons e reembolsos são operados na Hubla. O painel mostra valores brutos por moeda e o estado atual das faturas. Falhas antigas não comprovam dívida.
- Confira o fluxo no celular em /aluno, /aluno/recuperar e /aluno/planos. Para contas bloqueadas ou pendentes, confira o cadastro com a treinadora. O pagamento não remove bloqueios administrativos. A proteção de vídeo cobre /media/ servido pelo Django. Para conteúdo externo use mídia privada com URLs temporárias no provedor.
- Execute `bash scripts/test-hubla.sh` com o ambiente Python ativo, dependências do painel e Chromium do Playwright instalado. O teste usa contas fictícias e banco temporário. Faça compra controlada, renovação, falha, cancelamento e estorno na integração real antes de abrir as vendas. Para receber eventos reais configure HUBLA_SANDBOX=False no ambiente da oferta real e recrie api, web, welcomes e reminders. Não desative a integração como solução para falha de pagamento, pois isso retorna ao modelo de acesso por atribuição.

## Boas-vindas e cortesias

Depois de aplicar as migrações, inicie o serviço `welcomes` junto da API. Sem Compose, agende `python manage.py send_welcomes` pelo menos uma vez por minuto com as mesmas variáveis e o mesmo banco da API. O processo trata até 100 itens por execução. Configure SMTP, WEB_ORIGIN e CSRF_TRUSTED_ORIGINS com a origem HTTPS correta do painel e do portal. Sem o processo de envio, as mensagens ficam na fila.

- O primeiro pagamento confirmado ativa cadastros pendentes que aguardam senha, preserva bloqueios administrativos e gera boas-vindas. Novas alunas recebem o link de criação de senha, válido por 30 minutos após a geração. Alunas com senha recebem instruções de login. O aviso inclui a instalação pelo navegador. Renovações normais não repetem a mensagem.
- Em Alunas, abra a ficha e escolha os dias de cortesia, entre 1 e 365. A confirmação gera acesso temporário e um convite por e-mail. A treinadora pode encerrar uma cortesia sem cancelar uma assinatura paga. Novo código permanece disponível como alternativa manual de primeiro acesso. O código não substitui uma assinatura ou cortesia.
- A ficha mostra as cinco mensagens mais recentes. Aceito pelo serviço indica que o servidor de envio aceitou a mensagem, sem confirmação de entrega ou leitura. Há quatro tentativas, com intervalos de 1, 3 e 9 minutos. Confira as credenciais antes de repetir e-mails com falha. O processamento pode repetir uma entrega se o provedor aceitar a mensagem e a conexão cair antes de confirmar. Não registre os links, senhas ou tokens nos logs.
- Para habilitar WhatsApp, configure no backend WHATSAPP_PHONE_ID com o ID do número remetente, WHATSAPP_TOKEN com o token privado da Meta, WHATSAPP_GRAPH_VERSION com a versão suportada na conta (formato vNN.N) e WHATSAPP_TEMPLATE com o nome de um modelo aprovado em pt_BR sem variáveis nem botões dinâmicos. Sugestão de texto para aprovação na Meta — “Boas-vindas ao Mãe Atleta! Enviamos as instruções de acesso ao e-mail da compra. Confira também a pasta de spam.” Use WHATSAPP_ENABLED=True somente após configurar o modelo e as credenciais.
- O WhatsApp é opcional e desligado no sandbox. A aluna opta por uma única mensagem antes de sair do app para o checkout. O telefone brasileiro com DDD e o e-mail devem coincidir com os dados recebidos da Hubla em até 24 horas. Uma compra por link direto sem autorização usa somente e-mail. A autorização usa um identificador derivado dos dados informados. O telefone temporário sai da fila após envio, cancelamento ou falha final. Links de senha nunca seguem para o WhatsApp.
- Antes de liberar, valide o SMTP em caixa controlada, o modelo em número autorizado, o domínio em /instalar e o fluxo de cancelamento. Os testes automatizados usam caixa local temporária e simulam a API da Meta.
