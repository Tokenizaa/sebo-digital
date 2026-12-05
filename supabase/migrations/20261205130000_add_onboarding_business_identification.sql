alter table public.onboarding_sessions
  add column if not exists business_name text,
  add column if not exists respondent_email text,
  add column if not exists respondent_phone text;

comment on column public.onboarding_sessions.business_name is 'Nome comercial do sebo informado no início do onboarding';
comment on column public.onboarding_sessions.respondent_email is 'E-mail de contato do responsável pelo onboarding';
comment on column public.onboarding_sessions.respondent_phone is 'WhatsApp/telefone de contato do responsável pelo onboarding';
