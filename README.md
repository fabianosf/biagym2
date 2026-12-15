# BiaGym — Sistema de Gestão de Treinos

Plataforma de gestão de treinos, com painel **administrativo** e **portal do aluno** no navegador. O backend centraliza usuários, programas, treinos, atribuições e analytics.

Repositório: [github.com/fabianosf/biagym2](https://github.com/fabianosf/biagym2)

## Arquitetura

Diretórios principais (os comandos npm rodam em `admin-web`):

```
biagym/
├── biagym-backend/   # API Django REST Framework
├── admin-web/        # Painel admin + portal aluno (Vite + React)
└── telas/            # Mockups e referências de UI
```

## Stack

| Camada | Tecnologias |
|--------|-------------|
| **Backend** | Django 5.2, DRF, SimpleJWT, dj-rest-auth, django-allauth |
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

## Demonstração em uma máquina de desenvolvimento

Instale Docker com Compose v2 que suporte `up --wait`. Na raiz, em um terminal POSIX (Linux, macOS ou WSL com Docker):

```sh
sh scripts/demo.sh
```

O comando inicia PostgreSQL, API e Vite, cria duas contas fictícias e atribui o programa **Movimento em casa** à aluna. Aguarde o Vite iniciar. Abra **um perfil por vez** ou use janelas de perfis diferentes.

| Perfil | Entrada | E-mail |
|---|---|---|
| Treinadora | [Painel](http://localhost:3000/login) | treinadora@example.test |
| Aluna | [Portal](http://localhost:3000/aluno) → Começar | aluna@example.test |

As senhas aleatórias ficam em `.demo-credentials` na raiz. Guarde esse arquivo localmente para recriar os contêineres. O comando não substitui senhas de contas existentes. Não use dados reais nessa base. Para parar sem apagar volumes: `docker compose -f docker-compose.yml down`. O comando `seed_demo` requer `BIAGYM_ENV=development` e `DEBUG=True`.

Teste no portal: abra a Marcha leve, inicie a reprodução, avance, conclua e confira o histórico. Repita a mesma aula: uma nova sessão é registrada sem duplicar o percentual do programa.

| [Marcha leve](biagym-backend/demo_assets/marcha.mp4) | [Braços laterais](biagym-backend/demo_assets/bracos.mp4) | [Passos ao lado](biagym-backend/demo_assets/passos.mp4) |
|:---:|:---:|:---:|
| ![Marcha](biagym-backend/demo_assets/marcha.jpg) | ![Braços](biagym-backend/demo_assets/bracos.jpg) | ![Passos](biagym-backend/demo_assets/passos.jpg) |

São animações originais de 60 segundos, sem áudio, para demonstrar o aplicativo. Não são aulas filmadas. Antes de oferecer o material como treino, valide-o com o profissional responsável.

## Desenvolvimento sem Docker

Use Python 3.12, Node 24 e npm. Em uma base **local descartável**, sem variáveis nem arquivo de ambiente de produção:

```sh
cd biagym-backend
python3 -m venv venv
. venv/bin/activate
python -m pip install -r requirements.lock
export DEBUG=True BIAGYM_ENV=development
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000
```

Em outro terminal, a partir da raiz:

```sh
cd admin-web
npm ci
VITE_API_URL=/api npm run dev -- --host 127.0.0.1
```

Abra [o painel](http://127.0.0.1:3000/login) ou [o portal](http://127.0.0.1:3000/aluno). Nesse modo, as credenciais ficam em `biagym-backend/.demo-credentials`. Vite encaminha `/api` e `/media` para a API. Use o mesmo endereço para a sessão toda.

## Validação

Na raiz, com o ambiente Python ativado e as dependências do frontend instaladas:

```sh
(cd biagym-backend && ./run_tests.sh && python manage.py makemigrations --check --dry-run --settings=config.settings_test)
(cd admin-web && npm run lint && npm test && npm run build)
```

A suíte Django usa SQLite em memória por padrão. Para repetir no PostgreSQL, passe `TEST_DATABASE_URL` com um banco descartável cujo usuário possa criar o banco de testes. Nunca aponte esse teste para produção.

Com a demonstração local sem Docker em execução e Google Chrome com H.264 instalado (ajuste o caminho do executável):

```sh
cd admin-web
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/google-chrome BIAGYM_DEMO_FILE=../biagym-backend/.demo-credentials npm run test:e2e -- --workers=1
```

Com Docker, use `BIAGYM_DEMO_FILE=../.demo-credentials`. Os testes com login são omitidos sem essa variável; eles registram uma sessão no histórico da aluna fictícia.

## Homologação em rede local

`sh scripts/up-homolog.sh` inicia o gateway na porta 3010, com PostgreSQL e volumes próprios. O acesso administrativo fica em `.homolog-credentials`. Use somente em rede confiável: o perfil `homolog-local` é HTTP e não deve ser exposto na Internet. Não rode no mesmo host/porta da produção.

Opcionalmente, com o ambiente Python ativado, execute `python scripts/homolog_roteiro.py` no host da homologação. A cada execução ele cria uma aluna, faz upload, atribui um treino e registra uma conclusão. A senha fictícia mais recente fica em `.homolog-roteiro`.

## Produção

Consulte o [roteiro de atualização, verificação e reversão](deploy/RELEASE.md) e as [notas sobre o domínio](deploy/DOMAIN.md). O Compose de produção usa PostgreSQL externo, proxy HTTPS no host Linux, web estática e API na mesma origem. Não rode o script de demonstração no servidor.

## Fluxo de autenticação

Sessão via **JWT em cookies HttpOnly**. O frontend obtém o cookie CSRF em `GET /api/auth/csrf/` e envia o cabeçalho nas mutações.

### Admin
1. Login com e-mail + senha → `POST /api/auth/login/`
2. Sessão em cookies httpOnly + CSRF

### Aluno
1. Admin cria a aluna (conta pendente e código gerado na hora)
2. Aluna valida o código → `POST /api/users/login_with_code/` → recebe `must_set_password`
3. Aluna define a senha → `POST /api/users/set_password_with_code/`
4. Próximos acessos: e-mail + senha → `POST /api/users/login_with_password/` (cookies do portal)
5. Código já usado não serve de novo; o treinador emite outro se precisar resetar a senha

---

## Endpoints principais

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/health/` | Prontidão da API e conexão ao banco |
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

## Licença

Projeto privado — todos os direitos reservados.
