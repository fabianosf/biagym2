# BiaGym API

Django 5.2 e Django REST Framework. Siga as instruções de [instalação, demonstração e testes](../README.md) e de [implantação](../deploy/RELEASE.md). As versões instaladas no contêiner são as de `requirements.lock`.

A interface usa cookies HttpOnly e CSRF. No primeiro acesso, o código valida a conta pendente; só a criação da senha conclui a ativação. A renovação é feita em `POST /api/auth/token/refresh/`, e o encerramento em `POST /api/auth/logout/`.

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
- `POST /api/users/access-codes/generate/` - Gerar códigos de acesso
- `GET /api/users/access-codes/` - Listar códigos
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
