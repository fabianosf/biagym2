-- =============================================================================
-- BiaGym — Schema otimizado para Supabase (PostgreSQL 17)
-- Complementa as migrations Django com views, helpers e storage
-- =============================================================================
-- Aplicar via: Supabase SQL Editor OU psql
-- Django já cria as tabelas; este arquivo adiciona camada operacional.
-- =============================================================================

-- Extensões úteis
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- busca por similaridade (nome/email)

-- -----------------------------------------------------------------------------
-- Índices de busca textual (trigram) — admin search de alunos
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS users_email_trgm_idx
  ON users_user USING gin (email gin_trgm_ops);

CREATE INDEX IF NOT EXISTS users_firstname_trgm_idx
  ON users_user USING gin (first_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS users_lastname_trgm_idx
  ON users_user USING gin (last_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS workouts_title_trgm_idx
  ON workouts_workout USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS programs_title_trgm_idx
  ON programs_program USING gin (title gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- View: dashboard do admin (números rápidos)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW biagym_admin_stats AS
SELECT
  (SELECT COUNT(*) FROM users_user WHERE role = 'student') AS total_students,
  (SELECT COUNT(*) FROM users_user WHERE role = 'student' AND status = 'active') AS active_students,
  (SELECT COUNT(*) FROM users_user WHERE role = 'student' AND status = 'pending') AS pending_students,
  (SELECT COUNT(*) FROM users_user WHERE role = 'student' AND status = 'blocked') AS blocked_students,
  (SELECT COUNT(*) FROM programs_program WHERE is_active = true) AS active_programs,
  (SELECT COUNT(*) FROM workouts_workout WHERE is_active = true) AS active_workouts,
  (SELECT COUNT(*) FROM users_accesscode WHERE is_used = false) AS available_codes,
  (SELECT COUNT(*) FROM users_accesscode WHERE is_used = true) AS used_codes,
  (SELECT COUNT(*) FROM progress_workoutprogress) AS total_completions,
  (SELECT COUNT(*) FROM progress_workoutprogress
     WHERE completed_at >= date_trunc('month', now())) AS completions_this_month;

-- -----------------------------------------------------------------------------
-- View: progresso semanal por aluno (para ProgressScreen)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW biagym_weekly_progress AS
SELECT
  user_id,
  date_trunc('day', completed_at AT TIME ZONE 'America/Sao_Paulo')::date AS day,
  COUNT(*) AS workouts_count,
  COALESCE(SUM(duration_seconds), 0) AS total_seconds,
  COALESCE(SUM(calories), 0) AS total_calories
FROM progress_workoutprogress
WHERE completed_at >= now() - interval '90 days'
GROUP BY user_id, date_trunc('day', completed_at AT TIME ZONE 'America/Sao_Paulo')::date;

-- -----------------------------------------------------------------------------
-- Função: marcar notificações como lidas em lote
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION biagym_mark_notifications_read(p_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  updated_count integer;
BEGIN
  UPDATE notifications_notification
  SET is_read = true, read_at = now()
  WHERE user_id = p_user_id AND is_read = false;
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;

-- -----------------------------------------------------------------------------
-- Storage buckets (rodar no SQL Editor do Supabase se Storage estiver ativo)
-- -----------------------------------------------------------------------------
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES
--   ('biagym-videos', 'biagym-videos', true),
--   ('biagym-images', 'biagym-images', true)
-- ON CONFLICT (id) DO NOTHING;

-- Política pública de leitura (ajuste se quiser privado)
-- CREATE POLICY "Public read videos"
-- ON storage.objects FOR SELECT
-- USING (bucket_id IN ('biagym-videos', 'biagym-images'));

COMMENT ON VIEW biagym_admin_stats IS 'KPIs do Admin Web — Dashboard';
COMMENT ON VIEW biagym_weekly_progress IS 'Agregação diária de progresso por aluno';
