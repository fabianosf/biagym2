# BiaGym — Sistema de Gestão de Treinos

Plataforma completa para gestão de treinos, com painel **administrativo** (web), **portal do aluno** (web) e **app mobile** (Expo). O backend centraliza usuários, programas, treinos, atribuições e analytics.

Repositório: [github.com/fabianosf/biagym2](https://github.com/fabianosf/biagym2)

## Arquitetura

Monorepo com quatro pastas na raiz — não há backend alternativo nem `package.json` na raiz.

```
biagym/
├── biagym-backend/   # API Django REST Framework
├── admin-web/        # Painel admin + portal aluno (Vite + React)
├── biagym-mobile/    # App dos alunos (Expo + React Native)
└── telas/            # Mockups e referências de UI
```

## Stack

| Camada | Tecnologias |
|--------|-------------|
| **Backend** | Django 4.2, DRF, SimpleJWT, dj-rest-auth, django-allauth |
| **Admin Web** | Vite, React 18, TypeScript, Tailwind CSS, Recharts, Zustand |
| **Mobile** | Expo 50, React Native 0.73, React Navigation, Zustand, Axios |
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

### Aluno — Mobile (`biagym-mobile`)
- Login com e-mail + código de acesso
- Dashboard com treino em destaque, programas e treinos atribuídos
- Player de vídeo, favoritos, histórico e progresso
- Dark mode e i18n (PT/EN)

### Aluno — Web (`admin-web` → `/aluno`)
- Portal web leve para alunos acessarem pelo navegador
- Login em `/aluno/login` com e-mail + código de acesso
- Visualização de treinos e programas atribuídos

---

## Pré-requisitos

- **Opção A (Docker):** Docker + Docker Compose
- **Opção B (local):** Python 3.11+, Node.js 18+, npm, Expo Go (celular)

---

## Setup com Docker (API + Admin Web + PostgreSQL)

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
| Portal aluno | `http://localhost:3000/aluno/login` |
| API | `http://localhost:8000` |
| Swagger | `http://localhost:8000/api/docs/` |

Criar usuários de teste (com a stack rodando):

```bash
docker compose exec api python manage.py seed_users
```

Variáveis da API vêm do `docker-compose.yml` (`DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL`, `SECRET_KEY`, `MEDIA_ROOT`, etc.).

> **Teste no celular:** o caminho **recomendado** é **sem Docker** (runserver + Vite local) — veja [Usar no celular (LAN)](#usar-no-celular-lan). O Compose abaixo é ótimo no PC; no telefone pode exigir `LAN_HOST_IP` e o Expo continua rodando fora do Docker.

Para testar admin no celular **com Docker**, descubra o IP (`./scripts/print-lan-env.sh`) e suba assim:

```bash
LAN_HOST_IP=192.168.0.17 docker compose up --build
```

Isso injeta o IP em `VITE_API_URL` e `VITE_HMR_HOST` do serviço `admin-web`. A API já aceita hosts LAN (`DJANGO_ALLOW_ALL_HOSTS=True`). O app Expo **sempre** usa `biagym-mobile/.env` no host — Docker não substitui isso.

Para desenvolvimento local **sem** Docker, copie `biagym-backend/.env.example` → `biagym-backend/.env` e rode os serviços manualmente (seção [Setup rápido](#setup-rápido-local-sem-docker) e [Usar no celular (LAN)](#usar-no-celular-lan)).

> **Celery/Redis:** configurados no projeto, mas **não há tasks em uso** — o Compose sobe `api`, `admin-web` e `postgres` (sem worker Redis).

> **Build estático** (fora do Compose): `cd admin-web && npm run build` com `VITE_API_URL` apontando para a API.

O Expo/mobile **não** está dockerizado — siga a seção Mobile abaixo.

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
| Portal aluno | `http://localhost:3000/aluno/login` |

O Vite está configurado com `host: true` e porta `3000` — no PC use `http://localhost:3000`; no celular use o IP da máquina (detalhes na seção [Usar no celular (LAN)](#usar-no-celular-lan)).

### 3. Mobile (Expo)

```bash
cd biagym-mobile
npm install
cp .env.example .env
npx expo start --lan
```

Configure o IP da máquina em `biagym-mobile/.env` (obrigatório no dispositivo físico). Passo a passo completo: [Usar no celular (LAN)](#usar-no-celular-lan).

---

## Usar no celular (LAN)

Guia para testar **de verdade** na mesma Wi-Fi: admin no Chrome do celular, aluno no Chrome ou Expo Go. Não é deploy na nuvem — é IP local + HTTP.

### Checklist

- [ ] **Mesma Wi-Fi** — PC/notebook e celular na mesma rede (evite guest network / isolamento AP).
- [ ] **IP da máquina** — no celular use `http://192.168.x.x:...`, **nunca** `localhost` nem `127.0.0.1`.
- [ ] **Firewall** — libere no PC as portas **8000** (API), **3000** (admin/aluno web) e **8081** (Metro/Expo).
- [ ] **Android + HTTP** — dev usa HTTP sem TLS. O `biagym-mobile/app.json` já tem `"usesCleartextTraffic": true`. Se vídeo ou API falharem só no Android, confira isso e o firewall.
- [ ] **Credenciais** — rode `python manage.py seed_users` (local ou `docker compose exec api ...`) antes de logar.

### Caminho recomendado: sem Docker

O fluxo mais simples no telefone é **API + Vite + Expo no host**, não dentro de containers.

#### 1. Descobrir o IP

```bash
chmod +x scripts/print-lan-env.sh
./scripts/print-lan-env.sh
```

Exemplo de saída: `192.168.0.17`. Use esse valor no lugar de `SEU_IP` abaixo.

#### 2. Três terminais

**Terminal 1 — API**

```bash
cd biagym-backend
source venv/bin/activate
python manage.py migrate          # primeira vez
python manage.py seed_users       # admin + aluno de teste
python manage.py runserver 0.0.0.0:8000
```

**Terminal 2 — Admin web + portal aluno**

```bash
cd admin-web
cp .env.local.example .env.local   # ou cp .env.example .env.local
```

Edite `admin-web/.env.local`:

```env
VITE_API_URL=http://SEU_IP:8000/api
VITE_HMR_HOST=SEU_IP
```

```bash
npm run dev
```

**Terminal 3 — App aluno (Expo Go)**

```bash
cd biagym-mobile
cp .env.example .env
```

Edite `biagym-mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://SEU_IP:8000/api
```

```bash
npx expo start --lan
```

> No celular, o admin-web também **detecta** o IP pelo hostname da URL (`192.168.x.x`) e monta a API em `:8000/api` — mas manter `.env.local` / `.env` corretos evita surpresas no PC e no Expo.

#### 3. Abrir no celular (Chrome / Expo Go)

| Perfil | Onde abrir | URL / app |
|--------|------------|-----------|
| **Admin** | Chrome ou Safari no celular | `http://SEU_IP:3000/login` |
| **Aluno (web)** | Chrome ou Safari no celular | `http://SEU_IP:3000/aluno/login` |
| **Aluno (app)** | Expo Go | QR code do terminal 3 ou `exp://SEU_IP:8081` |

Fluxo do produto: admin gera código → ativa aluno → aluno entra com e-mail + código (sem cadastro público).

#### 4. O que o backend faz em `DEBUG=True`

- Detecta IP LAN em `ALLOWED_HOSTS`
- CORS permissivo para dev (`CORS_ALLOW_ALL_ORIGINS`)
- `CSRF_TRUSTED_ORIGINS` inclui `http://SEU_IP:3000`
- URLs de mídia salvas com `localhost` são reescritas para o IP da requisição (vídeos no celular)

### Alternativa: Docker (PC + celular)

Use quando quiser PostgreSQL e API containerizadas no **PC**. O Expo continua **fora** do Docker.

```bash
LAN_HOST_IP=192.168.0.17 docker compose up --build
docker compose exec api python manage.py seed_users
```

| Serviço | URL no celular |
|---------|----------------|
| Admin (Chrome) | `http://192.168.0.17:3000/login` |
| Aluno web (Chrome) | `http://192.168.0.17:3000/aluno/login` |
| API | `http://192.168.0.17:8000/api/docs/` |

Configure `biagym-mobile/.env` com o mesmo IP para o Expo Go.

**Limitações:** hot-reload no celular com Vite em container pode falhar; se login ou vídeo quebrarem só no telefone com Docker, volte ao [caminho sem Docker](#caminho-recomendado-sem-docker).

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
| **Admin** | `http://SEU_IP:3000/login` (ou localhost no PC) | E-mail e senha exibidos pelo `seed_users` |
| **Aluno (app)** | Expo Go | `aluno@teste.com` + código `TESTE001` |
| **Aluno (web)** | `http://SEU_IP:3000/aluno/login` | `aluno@teste.com` + código `TESTE001` |

---

## Fluxo de autenticação

### Admin
1. Login com e-mail + senha → `POST /api/auth/login/`
2. Retorna JWT (`access` + `refresh`)

### Aluno (mobile ou portal web)
1. Admin gera código em `/access-codes/generate`
2. Admin ativa o aluno em `/students`
3. Aluno faz login com e-mail + código → `POST /api/users/login_with_code/`

---

## Endpoints principais

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/login/` | Login admin |
| POST | `/api/auth/token/refresh/` | Renovar JWT |
| POST | `/api/users/login_with_code/` | Login aluno |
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
| Mobile | `biagym-mobile/.env.example` | `EXPO_PUBLIC_API_URL` |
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

# Mobile — limpar cache do bundler
npx expo start --lan --clear
```

---

## Licença

Projeto privado — todos os direitos reservados.
