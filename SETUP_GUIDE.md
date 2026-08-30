# BiaGym - Guia de Instalação e Configuração

## Estrutura do monorepo

```
biagym/
├── biagym-backend/   # API Django 4.2 + DRF
├── admin-web/        # Painel admin + portal aluno
├── biagym-mobile/    # App do aluno (Expo)
└── telas/            # Mockups (somente referência visual)
```

Cada app tem seu próprio `package.json` ou `requirements.txt`. Não há `package.json` na raiz.

## 📋 Pré-requisitos

- Node.js 18+
- Python 3.10+
- PostgreSQL 14+
- Git
- Expo CLI (`npm install -g expo-cli`)
- Conta no Supabase (para storage de vídeos)

---

## 🚀 Instalação do Backend (Django)

```bash
# Navegue para a pasta do backend
cd biagym-backend

# Crie ambiente virtual
python -m venv venv

# Ative o ambiente
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Instale dependências
pip install -r requirements.txt

# Copie o arquivo de ambiente
# Edite com suas configurações
# Copie para .env e preencha

# Crie banco de dados PostgreSQL
createdb biagym

# Rode as migrations
python manage.py makemigrations
python manage.py migrate

# Crie os usuários padrão (Admin e Aluno Teste)
python manage.py seed_users

# Rode o servidor
python manage.py runserver
```

### Variáveis de Ambiente (.env)

```
DEBUG=True
SECRET_KEY=django-insecure-sua-secret-key-aqui
DATABASE_URL=postgresql://postgres:senha@localhost:5432/biagym
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ORIGINS=http://localhost:19006,http://localhost:3000,http://localhost:8000
JWT_SECRET_KEY=seu-jwt-secret
JWT_ACCESS_TOKEN_LIFETIME=60
JWT_REFRESH_TOKEN_LIFETIME=10080
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_KEY=seu-service-key
SUPABASE_BUCKET=biagym-videos
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0
FRONTEND_URL=http://localhost:3000
MOBILE_URL=exp://localhost:19000
```

---

## 📱 Instalação do Mobile (Expo)

```bash
# Navegue para a pasta mobile
cd biagym-mobile

# Instale dependências
npm install

# Configure variáveis de ambiente
# Crie .env com:

EXPO_PUBLIC_API_URL=http://localhost:8000/api
EXPO_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
EXPO_PUBLIC_SUPABASE_BUCKET=biagym-videos

# Inicie o Expo
npx expo start
```

### Executar no Emulator

```bash
# Pressione i para iOS
# Pressione a para Android
```

### Executar no Dispositivo Físico

```bash
# Instale o app Expo Go no seu celular
# Escaneie o QR code mostrado no terminal
```

---

## 🌐 Instalação do Admin Web

```bash
# Navegue para a pasta admin
cd admin-web

# Instale dependências
npm install

# Configure variáveis de ambiente
# Crie .env.local com:

VITE_API_URL=http://localhost:8000/api

# Inicie o servidor de desenvolvimento
npm run dev
```

---

## 🔑 Fluxo de Primeiro Uso

### 1. Configurar Admin
```bash
# O script `seed_users` já gera um admin padrão
# Acesse o painel Admin Web em http://localhost:3000 (ou 3001)
# Login com o admin gerado (fabiano.freitas@gmail.com / 260281xx)
```

### 2. Gerar Códigos de Acesso
```bash
# Via API:
POST /api/access-codes/generate/
{
  "quantity": 10,
  "expires_days": 30
}

# Ou via Django Admin:
# Users > Access Codes > Add
```

### 3. Criar Programa e Treinos
```bash
# Via API:
POST /api/programs/
{
  "title": "Programa Iniciante",
  "description": "...",
  "duration_weeks": 4,
  "level": "iniciante"
}

POST /api/workouts/
{
  "program": "program-id",
  "title": "Treino 1",
  "description": "...",
  "video_url": "https://...",
  "duration_minutes": 30,
  "level": "iniciante",
  "type": "casa",
  "equipment": ["banco", "halteres"]
}
```

### 4. Cadastro de Aluno
```bash
# Aluno usa o app:
# 1. Vê onboarding
# 2. Faz cadastro com código de acesso
# 3. Status fica como "pending"
```

### 5. Ativar Aluno e Atribuir Conteúdo
```bash
# Admin aprova aluno:
PATCH /api/users/{id}/status/
{
  "status": "active"
}

# Atribui programa/treinos:
POST /api/assignments/bulk_assign/
{
  "user_ids": ["user-id"],
  "program_ids": ["program-id"],
  "workout_ids": ["workout-id"],
  "notes": "Bem-vindo!"
}
```

### 6. Aluno Acessa
```bash
# Aluno faz login:
POST /api/users/login_with_code/
{
  "email": "aluno@email.com",
  "access_code": "ABC12345"
}

# Recebe JWT tokens
# Acessa dashboard
# Vê apenas conteúdo atribuído
```

---

## 🧪 Testar API

### Swagger UI
```
http://localhost:8000/api/docs/
```

### ReDoc
```
http://localhost:8000/api/redoc/
```

### Exemplo com cURL
```bash
# Gerar códigos
curl -X POST http://localhost:8000/api/access-codes/generate/ \
  -H "Content-Type: application/json" \
  -d '{"quantity": 5, "expires_days": 30}'

# Login
curl -X POST http://localhost:8000/api/users/login_with_code/ \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@biagym.com", "access_code": "ADMINCODE"}'

# Dashboard (precisa de token)
curl -X GET http://localhost:8000/api/users/dashboard/student/ \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 🐛 Troubleshooting

### Backend
```bash
# Erro de migração
python manage.py makemigrations --empty
python manage.py migrate --fake

# Erro de CORS
Verifique CORS_ORIGINS no .env

# Erro de banco
python manage.py dbshell
# Ou reinicie PostgreSQL
```

### Mobile
```bash
# Limpar cache
npx expo start -c

# Reinstalar node_modules
rm -rf node_modules package-lock.json
npm install

# Problema de build
npx expo install --fix
```

---

## 📚 Documentação Adicional

- [Django REST Framework](https://www.django-rest-framework.org/)
- [Expo Documentation](https://docs.expo.dev/)
- [React Native](https://reactnative.dev/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Supabase](https://supabase.com/docs)

---

## 🆘 Suporte

Para questões específicas:
1. Verifique os logs do backend
2. Use o Swagger para testar endpoints
3. Verifique o console do Expo para erros
4. Consulte a documentação da tecnologia específica