# BiaGym – Lógica Técnica Completa (Admin + Aluno)
**Versão:** 2.0  
**Data:** 24/08/2026  
**Foco:** Separação clara entre Admin e Aluno + conteúdo personalizado por aluno

---

## 1. Regra Principal de Negócio

- **Admin** possui acesso total: cria, edita, exclui e **atribui** programas e treinos para cada aluno individualmente.
- **Aluno** só visualiza e consome o conteúdo que o Admin atribuiu especificamente para ele.
- Não existe catálogo geral liberado para todos os alunos.
- Cada aluno tem sua própria **Área de Trabalho** personalizada.
- O Admin controla 100% do que cada aluno pode ver e fazer.

---

## 2. Papéis (Roles)

| Role     | Descrição                                      |
|----------|------------------------------------------------|
| `admin`  | Acesso total ao sistema (painel de gestão)     |
| `student`| Acesso restrito ao conteúdo atribuído a ele    |

---

## 3. Regras de Permissão

| Ação                              | Admin | Aluno                          |
|-----------------------------------|-------|--------------------------------|
| Criar / editar / excluir Programas| ✅    | ❌                             |
| Criar / editar / excluir Treinos  | ✅    | ❌                             |
| Atribuir conteúdo a aluno         | ✅    | ❌                             |
| Gerenciar códigos de acesso       | ✅    | ❌                             |
| Ver catálogo geral                | ✅    | ❌                             |
| Ver apenas conteúdo atribuído     | -     | ✅                             |
| Assistir vídeo                    | ✅    | ✅ (somente se atribuído)      |
| Registrar progresso               | ✅    | ✅ (somente o próprio)         |
| Ver progresso de outros alunos    | ✅    | ❌                             |
| Bloquear / ativar aluno           | ✅    | ❌                             |

---

## 4. Modelo de Dados

### Tabelas principais

**users**
- id
- name
- email
- password_hash
- role (`admin` | `student`)
- status (`pending` | `active` | `blocked`)
- access_code
- avatar_url
- created_at
- updated_at

**programs**
- id
- title
- description
- cover_image
- duration_weeks
- level
- created_by (admin_id)
- is_active
- created_at
- updated_at

**workouts**
- id
- program_id (nullable)
- title
- description
- video_url
- thumbnail_url
- duration_minutes
- level (`iniciante` | `intermediario` | `avancado`)
- calories_estimate
- type (`casa` | `academia` | `hiit` | `mobilidade` | etc)
- equipment (json)
- created_by
- is_active
- created_at
- updated_at

**student_assignments**
- id
- user_id (aluno)
- program_id (nullable)
- workout_id (nullable)
- assigned_by (admin_id)
- assigned_at
- status (`active` | `completed` | `locked`)
- notes (observações do admin)

**workout_progress**
- id
- user_id
- workout_id
- completed_at
- duration_seconds
- calories
- created_at

**favorites**
- id
- user_id
- workout_id
- created_at

**notifications**
- id
- user_id
- title
- message
- type (`treino` | `programa` | `streak` | `sistema`)
- reference_id
- is_read
- created_at

**access_codes**
- id
- code
- user_id (nullable – quando vinculado)
- created_by
- is_used
- expires_at
- created_at

---

## 5. Fluxo Geral do Sistema

1. Admin cria **Programas** e **Treinos**.
2. Admin gera **Códigos de Acesso**.
3. Aluno se cadastra usando um Código de Acesso.
4. Admin vincula o aluno (ativa a conta) e **atribui** Programas/Treinos específicos.
5. Aluno faz login e só vê o conteúdo que foi atribuído a ele.
6. Aluno realiza treinos → progresso é registrado.
7. Admin acompanha o progresso de cada aluno.

---

## 6. Lógica do Lado Admin

### 6.1 Dashboard Admin
- Visão geral:
  - Total de alunos
  - Alunos ativos / pendentes / bloqueados
  - Treinos concluídos hoje / semana
  - Programas mais utilizados
- Lista rápida de alunos recentes e atividades.

### 6.2 Gestão de Alunos
- Listar todos os alunos (com filtros: status, nome, email).
- Ver detalhes de um aluno:
  - Dados pessoais
  - Status da conta
  - Programas e treinos atribuídos
  - Progresso completo
  - Histórico de treinos
- Ações:
  - Ativar / Bloquear aluno
  - Gerar ou reenviar Código de Acesso
  - Atribuir / Remover Programas e Treinos
  - Adicionar observação interna

### 6.3 Gestão de Programas
- Criar novo Programa (título, descrição, capa, duração, nível).
- Editar / Desativar Programa.
- Dentro do Programa: adicionar, ordenar e remover Treinos.
- Visualizar quantos alunos estão usando aquele Programa.

### 6.4 Gestão de Treinos
- Criar Treino avulso ou dentro de um Programa.
- Campos: título, descrição, vídeo, thumbnail, duração, nível, calorias, tipo, equipamentos.
- Upload de vídeo (Supabase Storage ou similar).
- Editar / Desativar Treino.
- Ver em quantos alunos aquele treino está atribuído.

### 6.5 Atribuição de Conteúdo
- Tela específica ou modal:
  - Selecionar aluno
  - Selecionar um ou mais Programas
  - Selecionar Treinos avulsos
  - Adicionar observação (opcional)
- Ao atribuir → cria registros em `student_assignments` e gera notificação para o aluno.

### 6.6 Gestão de Códigos de Acesso
- Gerar novos códigos (único ou em lote).
- Ver status: disponível / usado / expirado.
- Vincular manualmente a um aluno.
- Invalidar código.

### 6.7 Acompanhamento de Progresso
- Ver progresso individual de qualquer aluno.
- Filtrar por período.
- Exportar relatório simples (opcional).

---

## 7. Lógica do Lado Aluno (Telas do App)

### 7.1 Onboarding
- Aparece apenas na primeira abertura.
- Salva `hasSeenOnboarding = true`.
- Botão “Começar” → Login.

### 7.2 Login
- Campos: E-mail + Código de Acesso.
- Valida se o código está vinculado a um aluno com status `active`.
- Sucesso → salva token + dados do usuário → vai para Home (Área de Trabalho).
- Erro → mensagem clara (“Código inválido” ou “Conta ainda não liberada pelo Admin”).

### 7.3 Cadastro de Aluno
- Campos: Nome, E-mail, Senha, Confirmar Senha, Código de Acesso.
- Validações básicas + verifica se o código existe e está disponível.
- Após cadastro → status `pending`.
- Aluno só vê conteúdo depois que o Admin ativar e atribuir treinos.

### 7.4 Recuperar Senha
- Fluxo padrão de reset por e-mail.

### 7.5 Home (Área de Trabalho do Aluno)
- Endpoint: `GET /student/dashboard`
- Mostra **somente** o que foi atribuído:
  - Meus Programas
  - Próximo treino recomendado
  - Progresso geral
  - Avisos do Admin
- Não existe catálogo geral.

### 7.6 Treinos (Biblioteca)
- Lista apenas treinos presentes em `student_assignments` do aluno.
- Filtros funcionam dentro do conteúdo liberado.
- Clique → Detalhes do Treino.

### 7.7 Detalhes do Programa
- Só carrega se o programa foi atribuído ao aluno.
- Mostra progresso individual + lista de treinos com status.

### 7.8 Detalhes do Treino
- Só acessível se atribuído.
- Exibe informações + botão “Iniciar Treino”.

### 7.9 Player de Vídeo
- Verifica permissão antes de carregar o vídeo.
- Ao terminar → registra progresso e vai para Conclusão de Treino.

### 7.10 Conclusão de Treino
- Salva tempo, calorias, data e atualiza streak.
- Opções: Favoritar, Compartilhar, Voltar para Home.

### 7.11 Progresso
- Dados 100% pessoais do aluno logado.

### 7.12 Favoritos
- Apenas treinos atribuídos + favoritados pelo aluno.

### 7.13 Histórico de Treinos
- Histórico pessoal agrupado por data.

### 7.14 Perfil
- Dados do aluno + status da conta.
- Botão Sair (limpa token).

### 7.15 Configurações
- Preferências + notificações + sair da conta.

### 7.16 Assinatura / Planos (opcional)
- Pode existir para monetização.
- Mesmo após pagamento, o Admin continua controlando a liberação de conteúdo.

### 7.17 Notificações
- Notificações personalizadas geradas pelo sistema ou pelo Admin.

---

## 8. Endpoints Sugeridos

### Autenticação
| Método | Endpoint                  | Descrição                    |
|--------|---------------------------|------------------------------|
| POST   | /auth/login               | Login (admin ou student)     |
| POST   | /auth/register            | Cadastro de aluno            |
| POST   | /auth/forgot-password     | Recuperar senha              |

### Aluno
| Método | Endpoint                          | Descrição                          |
|--------|-----------------------------------|------------------------------------|
| GET    | /student/dashboard                | Área de trabalho personalizada     |
| GET    | /student/programs                 | Programas atribuídos               |
| GET    | /student/workouts                 | Treinos atribuídos                 |
| GET    | /student/workouts/:id             | Detalhes do treino (com validação) |
| POST   | /student/workouts/:id/complete    | Registrar conclusão                |
| GET    | /student/progress                 | Progresso do aluno                 |
| GET    | /student/favorites                | Favoritos                          |
| POST   | /student/favorites                | Adicionar favorito                 |
| DELETE | /student/favorites/:id            | Remover favorito                   |
| GET    | /student/history                  | Histórico                          |
| GET    | /student/notifications            | Notificações                       |

### Admin
| Método | Endpoint                              | Descrição                              |
|--------|---------------------------------------|----------------------------------------|
| GET    | /admin/dashboard                      | Visão geral                            |
| GET    | /admin/students                       | Listar alunos                          |
| GET    | /admin/students/:id                   | Detalhes + progresso do aluno          |
| PATCH  | /admin/students/:id/status            | Ativar / Bloquear aluno                |
| POST   | /admin/students/:id/assign            | Atribuir programas/treinos             |
| DELETE | /admin/students/:id/assign/:assignment_id | Remover atribuição                 |
| GET    | /admin/programs                       | Listar programas                       |
| POST   | /admin/programs                       | Criar programa                         |
| PUT    | /admin/programs/:id                   | Editar programa                        |
| GET    | /admin/workouts                       | Listar treinos                         |
| POST   | /admin/workouts                       | Criar treino                           |
| PUT    | /admin/workouts/:id                   | Editar treino                          |
| POST   | /admin/access-codes                   | Gerar códigos                          |
| GET    | /admin/access-codes                   | Listar códigos                         |

---

## 9. Regras Importantes de Segurança

- Todas as rotas de aluno devem validar no backend se o conteúdo foi realmente atribuído àquele `user_id`.
- Nunca confiar apenas no frontend para esconder informações.
- Status `pending` impede qualquer visualização de treinos.
- Códigos de acesso devem ser únicos e de uso controlado.
- Tokens JWT devem conter a role (`admin` ou `student`) para controle de acesso nas rotas.

---

## 10. Resumo do Fluxo Completo

**Admin:**
1. Cria Programas e Treinos
2. Gera Códigos de Acesso
3. Aluno se cadastra
4. Admin ativa o aluno e atribui conteúdo
5. Acompanha o progresso

**Aluno:**
1. Faz cadastro com código
2. Aguarda liberação
3. Acessa apenas o que foi liberado
4. Realiza treinos e gera progresso
5. Recebe notificações personalizadas

---

**Documento completo e pronto para desenvolvimento.**  
Pode ser usado diretamente no frontend (React Native) e no backend (Supabase / Node / etc).
