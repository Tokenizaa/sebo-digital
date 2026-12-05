-- 0003_onboarding_schema.sql
-- Tabelas de Onboarding do Sebo para coleta estruturada de informações do negócio
-- via link compartilhável com preservação imutável das respostas originais.

CREATE TYPE public.onboarding_status AS ENUM (
  'em_andamento',
  'concluido'
);

CREATE TABLE public.onboarding_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_token TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  respondent_name TEXT,
  respondent_role TEXT,
  respondent_contact TEXT,
  status public.onboarding_status NOT NULL DEFAULT 'em_andamento',
  current_step_id TEXT NOT NULL DEFAULT 'aquisicao',
  draft_answers JSONB NOT NULL DEFAULT '{}'::JSONB,
  -- Snapshot imutável das respostas enviadas originalmente pela proprietária
  original_submission JSONB,
  submitted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_onboarding_sessions_status ON public.onboarding_sessions(status, updated_at DESC);

CREATE TABLE public.onboarding_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.onboarding_sessions(id) ON DELETE CASCADE,
  step_id TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  storage_path TEXT NOT NULL,
  note TEXT,
  is_in_original_submission BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_onboarding_attachments_session ON public.onboarding_attachments(session_id, step_id);

CREATE TRIGGER trg_onboarding_sessions_updated_at
  BEFORE UPDATE ON public.onboarding_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Proteção RLS: acesso administrativo direto apenas para admin/gerente.
-- O acesso público por share_token é mediado exclusivamente pelo backend (/api/onboarding/session/:token).
ALTER TABLE public.onboarding_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "onboarding_sessions_admin_all" ON public.onboarding_sessions
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente'));

CREATE POLICY "onboarding_attachments_admin_all" ON public.onboarding_attachments
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente'));
