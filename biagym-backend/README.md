# BiaGym Backend API

API Django REST Framework para o sistema BiaGym.

## 🚀 Stack

- Django 4.2+
- Django REST Framework
- PostgreSQL
- JWT Authentication
- Supabase Storage (para vídeos)

## 📦 Instalação

```bash
# Criar ambiente virtual
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Instalar dependências
pip install -r requirements.txt

# Configurar .env
cp .env.example .env
# Editar .env com suas configurações

# Rodar migrations
python manage.py makemigrations
python manage.py migrate

# Criar usuários de exemplo (seed)
python manage.py seed_users

# Rodar servidor
python manage.py runserver
```

## 🔐 Autenticação

A autenticação é feita via JWT tokens.

### Login (Email + Código de Acesso)
```bash
POST /api/users/login_with_code/
Content-Type: application/json

{
  "email": "aluno@exemplo.com",
  "access_code": "ABC12345"
}
```

### Refresh Token
```bash
POST /api/users/token/refresh/
Content-Type: application/json

{
  "refresh": "seu_refresh_token"
}
```

## 📚 Endpoints Principais

### Alunos
- `GET /api/users/dashboard/student/` - Dashboard do aluno
- `GET /api/programs/student_programs/` - Programas atribuídos
- `GET /api/workouts/library/` - Biblioteca de treinos atribuídos
- `GET /api/workouts/{id}/` - Detalhes do treino
- `POST /api/workouts/{id}/complete/` - Marcar treino como concluído
- `POST /api/workouts/{id}/favorite/` - Favoritar/desfavoritar
- `GET /api/workouts/favorites/` - Lista de favoritos
- `GET /api/progress/workout-progress/history/` - Histórico de treinos
- `GET /api/notifications/` - Notificações
- `POST /api/notifications/{id}/mark_read/` - Marcar como lido

### Admin
- `POST /api/users/` - Criar usuário
- `GET /api/users/` - Listar usuários
- `PATCH /api/users/{id}/status/` - Ativar/bloquear aluno
- `GET /api/users/{id}/assignments/` - Ver atribuições do aluno
- `POST /api/access-codes/generate/` - Gerar códigos de acesso
- `GET /api/access-codes/` - Listar códigos
- `POST /api/programs/` - Criar programa
- `POST /api/workouts/` - Criar treino
- `POST /api/assignments/bulk_assign/` - Atribuir conteúdo em massa

## 📖 Documentação da API

Após rodar o servidor, acesse:
- Swagger UI: http://localhost:8000/api/docs/
- ReDoc: http://localhost:8000/api/redoc/
- Schema JSON: http://localhost:8000/api/schema/

## 🏗️ Estrutura do Projeto

```
biagym-backend/
├── config/           # Configurações do Django
├── apps/
│   ├── users/        # Usuários e autenticação
│   ├── programs/     # Programas de treino
│   ├── workouts/     # Treinos individuais
│   ├── assignments/  # Atribuições de conteúdo
│   ├── progress/     # Progresso e favoritos
│   ├── notifications/# Notificações
│   └── core/         # Utils e helpers
├── manage.py
└── requirements.txt
```

## 🔑 Roles e Permissões

- **admin**: Acesso total ao sistema
- **student**: Acesso restrito ao conteúdo atribuído

## 📡 Webhooks

A API suporta notificações via Celery para:
- Novas atribuições de conteúdo
- Atualizações de progresso
- Conquistas de streak