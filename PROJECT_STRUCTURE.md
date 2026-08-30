# BiaGym - Estrutura Completa do Projeto

Monorepo oficial — apenas estas pastas na raiz:

| Pasta | Descrição |
|-------|-----------|
| `biagym-backend/` | API Django 4.2 + DRF |
| `admin-web/` | Painel admin + portal aluno (Vite + React) |
| `biagym-mobile/` | App do aluno (Expo) |
| `telas/` | Mockups e referências de UI |

## 📁 Estrutura de Diretórios

```
biagym/
├── biagym-backend/                    # Django REST API
│   ├── config/
│   │   ├── settings.py               # Configurações do Django
│   │   ├── urls.py                   # URLs principais
│   │   ├── wsgi.py                   # WSGI config
│   │   ├── asgi.py                   # ASGI config
│   │   └── celery.py                 # Configuração do Celery
│   ├── apps/
│   │   ├── users/                    # Usuários e autenticação
│   │   │   ├── models.py            # User, AccessCode
│   │   │   ├── serializers.py       # Serializers
│   │   │   ├── views.py             # ViewSets
│   │   │   ├── permissions.py       # Permissões customizadas
│   │   │   └── urls.py              # URLs de usuários
│   │   ├── programs/                 # Programas de treino
│   │   │   ├── models.py            # Program
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   └── urls.py
│   │   ├── workouts/                 # Treinos individuais
│   │   │   ├── models.py            # Workout
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   └── urls.py
│   │   ├── assignments/              # Atribuições de conteúdo
│   │   │   ├── models.py            # StudentAssignment
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   └── urls.py
│   │   ├── progress/                 # Progresso e favoritos
│   │   │   ├── models.py            # WorkoutProgress, Favorite
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── services.py          # ProgressService
│   │   │   └── urls.py
│   │   ├── notifications/            # Sistema de notificações
│   │   │   ├── models.py            # Notification
│   │   │   ├── serializers.py
│   │   │   ├── views.py
│   │   │   ├── services.py          # NotificationService
│   │   │   └── urls.py
│   │   └── core/                     # Utilitários core
│   │       ├── utils.py             # Helpers
│   │       ├── pagination.py        # Configurações de paginação
│   │       └── exceptions.py        # Exception handlers
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
│
├── biagym-mobile/                     # Expo React Native App
│   ├── app.json                      # Configuração do Expo
│   ├── package.json                  # Dependências
│   ├── tsconfig.json                 # TypeScript config
│   ├── tailwind.config.js            # Tailwind CSS
│   ├── babel.config.js               # Babel config
│   ├── src/
│   │   ├── screens/                  # Telas do app
│   │   │   ├── OnboardingScreen.tsx
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── RegisterScreen.tsx
│   │   │   ├── HomeScreen.tsx
│   │   │   ├── WorkoutsScreen.tsx
│   │   │   ├── WorkoutDetailScreen.tsx
│   │   │   ├── VideoPlayerScreen.tsx
│   │   │   ├── WorkoutCompleteScreen.tsx
│   │   │   ├── ProgramsScreen.tsx
│   │   │   ├── ProgramDetailScreen.tsx
│   │   │   ├── ProgressScreen.tsx
│   │   │   ├── FavoritesScreen.tsx
│   │   │   ├── HistoryScreen.tsx
│   │   │   ├── ProfileScreen.tsx
│   │   │   ├── SettingsScreen.tsx
│   │   │   └── NotificationsScreen.tsx
│   │   ├── components/               # Componentes reutilizáveis
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── WorkoutCard.tsx
│   │   │   ├── ProgramCard.tsx
│   │   │   ├── VideoPlayer.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── Loader.tsx
│   │   ├── services/                 # Serviços de API
│   │   │   ├── api.ts               # Axios config
│   │   │   ├── authService.ts       # Auth
│   │   │   ├── workoutService.ts    # Workouts
│   │   │   ├── programService.ts    # Programs
│   │   │   ├── progressService.ts   # Progress
│   │   │   ├── notificationService.ts
│   │   │   └── dashboardService.ts
│   │   ├── store/                    # State management
│   │   │   ├── authStore.ts         # Zustand auth store
│   │   │   └── workoutStore.ts      # Zustand workout store
│   │   ├── hooks/                    # Custom hooks
│   │   │   ├── useAuth.ts
│   │   │   ├── useWorkouts.ts
│   │   │   └── useNotifications.ts
│   │   ├── types/                    # TypeScript types
│   │   │   └── index.ts             # Todos os types
│   │   ├── constants/                # Constantes
│   │   │   └── index.ts             # Colors, screens, etc
│   │   ├── utils/                    # Utilitários
│   │   │   ├── storage.ts           # SecureStore wrapper
│   │   │   ├── formatters.ts        # Formatadores de data/tempo
│   │   │   └── validators.ts        # Validações
│   │   └── navigation/               # Configuração de navegação
│   │       ├── AppNavigator.tsx
│   │       ├── AuthNavigator.tsx
│   │       └── TabNavigator.tsx
│   └── assets/                       # Imagens e fontes
│
└── admin-web/                         # React Web Admin (Vite + React)
    ├── package.json
    ├── tsconfig.json
    ├── tailwind.config.js
    ├── src/
    │   ├── pages/                    # Páginas do admin
    │   │   ├── Dashboard/
    │   │   ├── Students/
    │   │   │   ├── StudentList.tsx
    │   │   │   ├── StudentDetail.tsx
    │   │   │   └── StudentAssign.tsx
    │   │   ├── Programs/
    │   │   │   ├── ProgramList.tsx
    │   │   │   ├── ProgramForm.tsx
    │   │   │   └── ProgramDetail.tsx
    │   │   ├── Workouts/
    │   │   │   ├── WorkoutList.tsx
    │   │   │   ├── WorkoutForm.tsx
    │   │   │   └── WorkoutDetail.tsx
    │   │   ├── AccessCodes/
    │   │   │   ├── CodeList.tsx
    │   │   │   └── CodeGenerate.tsx
    │   │   └── Analytics/
    │   ├── components/               # Componentes reutilizáveis
    │   │   ├── ui/                   # shadcn/ui components
    │   │   ├── layout/
    │   │   │   ├── Header.tsx
    │   │   │   ├── Sidebar.tsx
    │   │   │   └── Footer.tsx
    │   │   ├── data-table/
    │   │   ├── charts/
    │   │   └── forms/
    │   ├── services/                 # API services
    │   │   ├── api.ts
    │   │   ├── authService.ts
    │   │   ├── studentService.ts
    │   │   ├── programService.ts
    │   │   └── workoutService.ts
    │   ├── hooks/                    # Custom hooks
    │   ├── store/                    # Context/Zustand
    │   ├── types/                    # TypeScript types
    │   └── utils/                    # Helpers
    └── public/
│
└── telas/                             # Mockups e referências de UI
```

## 🔑 Modelos de Dados

### Backend Django Models

#### User (apps/users/models.py)
- Custom User model
- Roles: admin, student
- Status: pending, active, blocked
- Fields: email, access_code, avatar, streak, fitness data

#### Program (apps/programs/models.py)
- Programs de treino
- Fields: title, description, cover, duration_weeks, level
- Relacionamento: User (created_by), Workouts

#### Workout (apps/workouts/models.py)
- Treinos individuais
- Fields: title, description, video_url, thumbnail, duration, level, type, equipment
- Relacionamento: Program (opcional), User (created_by)

#### StudentAssignment (apps/assignments/models.py)
- Atribuição de conteúdo a alunos
- Fields: user, program (opcional), workout (opcional), assigned_by, status
- Status: active, completed, locked

#### WorkoutProgress (apps/progress/models.py)
- Progresso dos treinos
- Fields: user, workout, completed_at, duration_seconds, calories

#### Favorite (apps/progress/models.py)
- Favoritos de treinos
- Fields: user, workout

#### Notification (apps/notifications/models.py)
- Notificações para alunos
- Fields: user, title, message, type, reference_id, is_read

#### AccessCode (apps/users/models.py)
- Códigos de acesso para cadastro
- Fields: code, user, created_by, is_used, expires_at

## 🌐 API Endpoints

### Auth
- `POST /api/users/login_with_code/` - Login com email + código
- `POST /api/users/` - Registro de aluno
- `POST /api/users/token/refresh/` - Refresh JWT

### Students
- `GET /api/users/dashboard/student/` - Dashboard do aluno
- `GET /api/programs/student_programs/` - Programas atribuídos
- `GET /api/workouts/library/` - Biblioteca de treinos
- `GET /api/workouts/{id}/` - Detalhes do treino
- `POST /api/workouts/{id}/complete/` - Concluir treino
- `POST /api/workouts/{id}/favorite/` - Favoritar
- `GET /api/workouts/favorites/` - Lista favoritos
- `GET /api/progress/workout-progress/stats/` - Estatísticas
- `GET /api/progress/workout-progress/history/` - Histórico
- `GET /api/notifications/` - Notificações

### Admin
- `GET /api/users/` - Listar usuários
- `PATCH /api/users/{id}/status/` - Mudar status
- `GET /api/users/{id}/assignments/` - Ver atribuições
- `POST /api/access-codes/generate/` - Gerar códigos
- `GET /api/access-codes/` - Listar códigos
- `CRUD /api/programs/` - Gerenciar programas
- `CRUD /api/workouts/` - Gerenciar treinos
- `POST /api/assignments/bulk_assign/` - Atribuir em massa

## 📱 Telas do Mobile

1. **OnboardingScreen** - Slide intro
2. **LoginScreen** - Email + Código
3. **RegisterScreen** - Cadastro com código
4. **HomeScreen** - Dashboard pessoal
5. **WorkoutsScreen** - Biblioteca de treinos
6. **WorkoutDetailScreen** - Detalhes do treino
7. **VideoPlayerScreen** - Player de vídeo
8. **WorkoutCompleteScreen** - Tela de conclusão
9. **ProgramsScreen** - Lista de programas
10. **ProgramDetailScreen** - Detalhes do programa
11. **ProgressScreen** - Estatísticas e gráficos
12. **FavoritesScreen** - Treinos favoritos
13. **HistoryScreen** - Histórico de treinos
14. **ProfileScreen** - Perfil do usuário
15. **SettingsScreen** - Configurações
16. **NotificationsScreen** - Lista de notificações

## 🌐 Páginas do Admin Web

1. **Dashboard** - Visão geral com métricas
2. **Students** - Gestão de alunos
   - Listar, ativar/bloquear, ver progresso
   - Atribuir programas/treinos
3. **Programs** - Gestão de programas
   - Criar, editar, desativar
   - Gerenciar treinos dentro do programa
4. **Workouts** - Gestão de treinos
   - Criar, editar, upload de vídeo
   - Configurar equipamentos
5. **AccessCodes** - Gestão de códigos
   - Gerar em lote
   - Ver status
6. **Analytics** - Relatórios e métricas

## 🔐 Fluxo de Segurança

1. Admin gera códigos de acesso
2. Aluno se cadastra com código válido
3. Conta fica status `pending`
4. Admin aprova (muda status para `active`)
5. Admin atribui conteúdo via `StudentAssignment`
6. Aluno só vê conteúdo atribuído
7. Backend valida todas as requisições
8. JWT tokens com role claim
9. Refresh tokens para sessão persistente

## 🚀 Deploy

### Backend
- Heroku, Render, Railway
- PostgreSQL production
- Supabase Storage para vídeos
- Redis para Celery
- Gunicorn + Whitenoise

### Mobile
- EAS Build
- App Store e Google Play
- Over-the-air updates

### Admin Web
- Vercel, Netlify
- Build estático ou SSR
- Configurar CORS

## 📊 Stack Completa

| Layer | Tecnologia |
|-------|-----------|
| Backend | Django + DRF + PostgreSQL |
| Mobile | Expo + React Native + TypeScript + NativeWind |
| Admin | React + TypeScript + Tailwind + shadcn/ui |
| Auth | JWT (SimpleJWT) |
| Storage | Supabase Storage |
| Queue | Celery + Redis |
| API Docs | drf-spectacular (Swagger/ReDoc) |