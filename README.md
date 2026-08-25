# BiaGym — Sistema de Gestão de Treinos

Sistema completo para gestão de treinos com separação clara entre **Admin** (Web) e **Alunos** (Mobile).

## Arquitetura

```
BiaGymApp/
├── biagym-backend/   # Django REST Framework + PostgreSQL
├── biagym-mobile/    # Expo + React Native (App dos alunos)
├── admin-web/        # Vite + React + Tailwind (Painel Admin)
└── telas/            # Mockups de UI e documentação técnica
```

## Stack

| Camada | Tecnologias |
|--------|------------|
| Backend | Django 4.2, DRF, SimpleJWT, dj-rest-auth, allauth |
| Mobile | Expo 50, React Native 0.73, React Navigation, Zustand, Axios |
| Admin | Vite + React 18, TypeScript, Tailwind CSS, Recharts, Zustand |

---

## Setup Rápido

### 1. Backend

```bash
cd biagym-backend
python -m venv venv
# Windows: venv\Scripts\activate  |  Mac/Linux: source venv/bin/activate
pip install -r requirements.txt

# Configurar variáveis de ambiente
cp .env.example .env
# Edite .env com suas configurações

# Banco de dados
python manage.py makemigrations
python manage.py migrate

# Criar contas iniciais de admin e aluno teste
python manage.py seed_users

# Rodar servidor
python manage.py runserver
```

API disponível em: `http://localhost:8000`  
Docs (Swagger): `http://localhost:8000/api/docs/`

### 2. Admin Web

```bash
cd admin-web
npm install

# Configurar variáveis de ambiente
cp .env.example .env.local
# .env.local já vem com VITE_API_URL=http://localhost:8000

npm run dev
```

Painel disponível em: `http://localhost:3000`

### 3. Mobile

```bash
cd biagym-mobile
npm install

# Configurar variáveis de ambiente
cp .env.example .env
# Para dispositivo físico, altere EXPO_PUBLIC_API_URL para o IP da sua máquina

npx expo start
```

---

## Fluxo de Autenticação

### Alunos (Mobile)
1. Admin gera código de acesso no painel (`/access-codes/generate`)
2. Admin ativa a conta do aluno em `/students`
3. Aluno abre o app, insere e-mail + código de acesso → `POST /api/users/login_with_code/`

### Admin (Web)
- Login com e-mail + senha via `POST /api/auth/login/`
- Retorna JWT access + refresh tokens

---

## Endpoints Principais

| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/users/login_with_code/` | Login do aluno (e-mail + código) |
| POST | `/api/auth/login/` | Login do admin (e-mail + senha) |
| POST | `/api/auth/token/refresh/` | Renovar token JWT |
| GET | `/api/users/dashboard/student/` | Dashboard do aluno |
| GET/POST | `/api/programs/` | Programas |
| GET/POST | `/api/workouts/` | Treinos |
| GET/POST | `/api/assignments/` | Atribuições |
| GET/POST | `/api/users/access-codes/` | Códigos de acesso |
| POST | `/api/users/access-codes/generate/` | Gerar códigos |

---

## Variáveis de Ambiente

Cada projeto tem um `.env.example` com todas as variáveis necessárias documentadas:

- `biagym-backend/.env.example`
- `biagym-mobile/.env.example`
- `admin-web/.env.example`
- supagase - 304050xx@F#&*|!23%G