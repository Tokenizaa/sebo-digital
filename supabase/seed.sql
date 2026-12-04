-- seed.sql
-- Dados iniciais de referência (roles, canais, parâmetros operacionais e categorias base).
-- Seguro para reexecução (idempotente via ON CONFLICT DO NOTHING).

INSERT INTO public.roles (slug, name, description, max_discount_percent) VALUES
  ('admin', 'Administrador', 'Acesso completo à plataforma, usuários, permissões e auditoria.', 100.00),
  ('gerente', 'Gerente', 'Gestão operacional, aprovação de descontos, cancelamentos e financeiro.', 30.00),
  ('comprador', 'Comprador / Avaliador', 'Avaliação de lotes, negociação com vendedores e registro de aquisições.', 0.00),
  ('estoquista', 'Estoquista', 'Catalogação de obras e exemplares, fotos, etiquetas e localização física.', 0.00),
  ('vendedor', 'Vendedor / Caixa', 'Operação de PDV, reservas e atendimento presencial/digital.', 10.00),
  ('marketing', 'Marketing', 'Curadoria editorial do catálogo online e campanhas.', 0.00)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.channels (slug, name, is_physical, is_active) VALUES
  ('pdv_loja', 'PDV Loja Física', TRUE, TRUE),
  ('ecommerce_proprio', 'Site / Loja Online', FALSE, TRUE),
  ('whatsapp', 'Atendimento WhatsApp', FALSE, TRUE),
  ('estante_virtual', 'Estante Virtual', FALSE, FALSE),
  ('mercado_livre', 'Mercado Livre', FALSE, FALSE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.categories (name, slug) VALUES
  ('Literatura Brasileira', 'literatura-brasileira'),
  ('Literatura Estrangeira', 'literatura-estrangeira'),
  ('Ciências Humanas e Sociais', 'ciencias-humanas'),
  ('História e Biografias', 'historia-biografias'),
  ('Filosofia e Psicologia', 'filosofia-psicologia'),
  ('Artes e Fotografia', 'artes-fotografia'),
  ('Técnicos e Acadêmicos', 'tecnicos-academicos'),
  ('Infantojuvenil', 'infantojuvenil'),
  ('Raridades e Primeiras Edições', 'raridades')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.app_settings (key, value, description) VALUES
  ('reservation_default_hours', '48'::jsonb, 'Prazo padrão em horas para expiração automática de reservas.'),
  ('internal_code_prefix', '"SB"'::jsonb, 'Prefixo padrão das etiquetas de exemplares físicos.'),
  ('return_window_days', '7'::jsonb, 'Prazo padrão de troca ou devolução em dias.')
ON CONFLICT (key) DO NOTHING;
