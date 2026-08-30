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

Variáveis da API vêm do `docker-compose.yml` (`DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL`, `SECRET_KEY`, `MEDIA_ROOT`, etc.). O admin-web usa `VITE_API_URL=http://localhost:8000` (navegador no host → API exposta na porta 8000).

Para desenvolvimento local **sem** Docker, copie `biagym-backend/.env.example` → `biagym-backend/.env` e rode os serviços manualmente (seção abaixo).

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

O Vite está configurado com `host: true` — acesse pelo IP da máquina na rede local (ex.: `http://192.168.0.17:3000`).

### 3. Mobile (Expo)

```bash
cd biagym-mobile
npm install
cp .env.example .env
npx expo start --lan
```

No `.env`, use o IP da sua máquina para teste em dispositivo físico:

```env
EXPO_PUBLIC_API_URL=http://192.168.0.17:8000/api
```

Abra no **Expo Go** escaneando o QR code ou informando `exp://SEU_IP:8081`.

---

## Contas de teste

Após `python manage.py seed_users`, o terminal exibe as credenciais. Exemplo:

| Perfil | Onde entrar | Credenciais |
|--------|-------------|-------------|
| **Admin** | `http://localhost:3000/login` | E-mail e senha exibidos pelo `seed_users` |
| **Aluno (app)** | Expo Go | `aluno@teste.com` + código `TESTE001` |
| **Aluno (web)** | `http://localhost:3000/aluno/login` | `aluno@teste.com` + código `TESTE001` |

---

## Testar no celular (mesma rede Wi-Fi)

**Requisito:** PC e celular na **mesma Wi-Fi**. No telefone, **nunca** use `127.0.0.1` ou `localhost` — use o IP da máquina.

### 1. Descobrir o IP da máquina (Linux)

```bash
hostname -I | awk '{print $1}'
# ou
ip -4 addr show | grep -oP '(?<=inet\s)\d+(\.\d+){3}' | grep -v '^127\.' | head -1
```

Atalho com trechos prontos para `.env`:

```bash
chmod +x scripts/print-lan-env.sh
./scripts/print-lan-env.sh
```

Substitua `SEU_IP` abaixo pelo valor obtido (ex.: `192.168.0.17`).

### 2. Três terminais (sem Docker)

**Terminal 1 — API**

```bash
cd biagym-backend
source venv/bin/activate
python manage.py runserver 0.0.0.0:8000
```

**Terminal 2 — Admin + portal aluno**

```bash
cd admin-web
cp .env.example .env.local   # se ainda não tiver
# Edite .env.local → VITE_API_URL=http://SEU_IP:8000
npm run dev
```

**Terminal 3 — App aluno (Expo Go)**

```bash
cd biagym-mobile
cp .env.example .env
# Edite .env → EXPO_PUBLIC_API_URL=http://SEU_IP:8000/api
npx expo start --lan
```

### 3. URLs no celular

| O quê | Como abrir |
|-------|------------|
| **Admin** (Chrome/Safari) | `http://SEU_IP:3000/login` |
| **Aluno web** | `http://SEU_IP:3000/aluno/login` |
| **Aluno app** | Expo Go → QR code / `exp://SEU_IP:8081` |

### 4. O que o backend faz sozinho (`DEBUG=True`)

- Adiciona o IP LAN em `ALLOWED_HOSTS`
- `CORS_ALLOW_ALL_ORIGINS=True` (aceita admin no celular e Expo)
- `CSRF_TRUSTED_ORIGINS` inclui `http://SEU_IP:3000`
- URLs de mídia/vídeo com `localhost` são reescritas para o IP da requisição

### 5. Android / HTTP

O `app.json` já tem `"usesCleartextTraffic": true` (dev). Se o Expo Go bloquear HTTP, confira firewall do PC nas portas **8000**, **3000** e **8081**.

### 6. Credenciais de teste

Após `python manage.py seed_users`:

| Perfil | Credenciais |
|--------|-------------|
| Admin | `fabiano.freitas@gmail.com` / `260281xx` |
| Aluno | `aluno@teste.com` + código `TESTE001` |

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
| Docker | `docker-compose.yml` | `DATABASE_URL`, `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `MEDIA_ROOT` |

**Supabase** (opcional): configure `VITE_SUPABASE_*` no admin e `SUPABASE_*` no backend para armazenamento de vídeos/imagens na nuvem. Sem credenciais válidas, os uploads vão para o backend local.

---

## Scripts úteis

```bash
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
