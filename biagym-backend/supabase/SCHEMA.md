# BiaGym — Schema de Banco (Supabase PostgreSQL 17)

## Decisão (YotaDB / 5 eixos)

| Eixo | Valor BiaGym | Implicação |
|------|--------------|------------|
| Volume | Centenas → milhares de alunos | PostgreSQL suficiente |
| Latência | p99 < 200ms em listagens | Índices compostos + parciais |
| Consistência | ACID (progresso + streak) | Relacional obrigatório |
| Queries | filtros, histórico por data, busca | B-Tree + trigram (pg_trgm) |
| Crescimento | single personal → multi-aluno | UUID PKs, indexes por access pattern |

**Escolha:** PostgreSQL no Supabase (pooler `us-east-1`). Sem NoSQL nesta fase.

## Domínios

```
users_user              → alunos / admin
users_accesscode        → códigos de cadastro
programs_program        → programas
workouts_workout        → treinos (+ vídeo)
assignments_studentassignment → atribuições
progress_workoutprogress → conclusões
progress_favorite       → favoritos
notifications_notification → alertas
```

## Otimizações aplicadas

- Constraints de domínio (duração > 0, rating 1–5, program OR workout)
- Unique parciais em atribuições (evita duplicata null)
- Índices compostos por access pattern (user+status, user+date, filtros de treino)
- Índices parciais (códigos disponíveis, notificações não lidas, treinos ativos)
- `pg_trgm` para busca por nome/email/título
- Views: `biagym_admin_stats`, `biagym_weekly_progress`
- Função: `biagym_mark_notifications_read(uuid)`

## Arquivos

- Models Django: `apps/*/models.py`
- SQL operacional: `supabase/schema_optimizations.sql`
- Aplicador: `supabase/apply_optimizations.py`

## Conexão

```
postgresql://postgres.vitefaxabzjswixchiie:***@aws-0-us-east-1.pooler.supabase.com:5432/postgres
```

Host direto `db.*.supabase.co` é IPv6-only — usar **Session pooler IPv4**.
