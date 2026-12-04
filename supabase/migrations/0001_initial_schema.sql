-- 0001_initial_schema.sql
-- Fundação relacional da plataforma omnichannel do Sebo.
-- Todas as datas em TIMESTAMPTZ (UTC) e valores monetários em centavos (BIGINT).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TIPOS ENUMERADOS DE DOMÍNIO
-- ============================================================================

CREATE TYPE public.role_slug AS ENUM (
  'admin',
  'gerente',
  'comprador',
  'estoquista',
  'vendedor',
  'marketing'
);

CREATE TYPE public.copy_condition AS ENUM (
  'novo_lacrado',
  'otimo',
  'bom',
  'regular',
  'avariado'
);

CREATE TYPE public.copy_origin AS ENUM (
  'compra',
  'consignacao',
  'doacao',
  'troca',
  'acervo_inicial'
);

CREATE TYPE public.copy_status AS ENUM (
  'em_avaliacao',
  'disponivel',
  'reservado',
  'vendido',
  'devolvido',
  'extraviado',
  'descartado'
);

CREATE TYPE public.acquisition_status AS ENUM (
  'rascunho',
  'em_avaliacao',
  'proposta_enviada',
  'aprovada',
  'concluida',
  'cancelada'
);

CREATE TYPE public.movement_type AS ENUM (
  'entrada_aquisicao',
  'transferencia_local',
  'reserva',
  'liberacao_reserva',
  'saida_venda',
  'retorno_devolucao',
  'ajuste_inventario',
  'baixa_perda'
);

CREATE TYPE public.reservation_status AS ENUM (
  'ativa',
  'convertida',
  'expirada',
  'cancelada'
);

CREATE TYPE public.sale_status AS ENUM (
  'aberta',
  'concluida',
  'cancelada',
  'devolvida_parcial',
  'devolvida_total'
);

CREATE TYPE public.order_status AS ENUM (
  'aguardando_pagamento',
  'pago',
  'separacao',
  'enviado',
  'entregue',
  'cancelado'
);

CREATE TYPE public.payment_method AS ENUM (
  'dinheiro',
  'pix',
  'cartao_debito',
  'cartao_credito',
  'vale_troca',
  'transferencia'
);

CREATE TYPE public.payment_status AS ENUM (
  'pendente',
  'confirmado',
  'estornado',
  'falhou'
);

CREATE TYPE public.expense_status AS ENUM (
  'pendente',
  'pago',
  'cancelado'
);

-- ============================================================================
-- 2. IDENTIDADE, PERFIS E PERMISSÕES
-- ============================================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  is_staff BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug public.role_slug NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  max_discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (max_discount_percent >= 0 AND max_discount_percent <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_id)
);

-- ============================================================================
-- 3. CLIENTES E FORNECEDORES / VENDEDORES DE LIVROS
-- ============================================================================

CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  document_number TEXT,
  email TEXT,
  phone TEXT,
  whatsapp TEXT,
  accepts_marketing BOOLEAN NOT NULL DEFAULT FALSE,
  store_credit_cents BIGINT NOT NULL DEFAULT 0 CHECK (store_credit_cents >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  supplier_type TEXT NOT NULL DEFAULT 'pessoa_fisica' CHECK (supplier_type IN ('pessoa_fisica', 'pessoa_juridica', 'instituicao')),
  document_number TEXT,
  email TEXT,
  phone TEXT,
  pix_key TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. CATÁLOGO BIBLIOGRÁFICO, LOCALIZAÇÃO E EXEMPLARES ÚNICOS
-- ============================================================================

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  zone TEXT NOT NULL,
  shelf TEXT NOT NULL,
  level TEXT,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn_10 TEXT,
  isbn_13 TEXT,
  title TEXT NOT NULL,
  subtitle TEXT,
  authors TEXT[] NOT NULL DEFAULT '{}',
  publisher TEXT,
  publication_year INTEGER CHECK (publication_year IS NULL OR (publication_year >= 1400 AND publication_year <= 2100)),
  edition TEXT,
  language TEXT NOT NULL DEFAULT 'pt-BR',
  pages INTEGER CHECK (pages IS NULL OR pages > 0),
  synopsis TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_books_isbn_13 ON public.books(isbn_13) WHERE isbn_13 IS NOT NULL;
CREATE INDEX idx_books_isbn_10 ON public.books(isbn_10) WHERE isbn_10 IS NOT NULL;
CREATE INDEX idx_books_title ON public.books USING gin (to_tsvector('portuguese', title));

CREATE SEQUENCE IF NOT EXISTS public.book_copy_code_seq START 1;

CREATE TABLE public.book_copies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  internal_code TEXT NOT NULL UNIQUE DEFAULT ('SB-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('public.book_copy_code_seq')::TEXT, 6, '0')),
  condition_grade public.copy_condition NOT NULL,
  condition_notes TEXT,
  origin_type public.copy_origin NOT NULL,
  acquisition_cost_cents BIGINT NOT NULL DEFAULT 0 CHECK (acquisition_cost_cents >= 0),
  sale_price_cents BIGINT NOT NULL DEFAULT 0 CHECK (sale_price_cents >= 0),
  minimum_price_cents BIGINT CHECK (minimum_price_cents IS NULL OR minimum_price_cents >= 0),
  location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  status public.copy_status NOT NULL DEFAULT 'em_avaliacao',
  is_listed_online BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_disponivel_tem_preco CHECK (status <> 'disponivel' OR sale_price_cents > 0)
);

CREATE INDEX idx_book_copies_book_id ON public.book_copies(book_id);
CREATE INDEX idx_book_copies_status ON public.book_copies(status);
CREATE INDEX idx_book_copies_location ON public.book_copies(location_id);

CREATE TABLE public.book_copy_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_copy_id UUID NOT NULL REFERENCES public.book_copies(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. AQUISIÇÕES E MOVIMENTAÇÃO RASTREÁVEL DE ESTOQUE
-- ============================================================================

CREATE SEQUENCE IF NOT EXISTS public.acquisition_number_seq START 1;

CREATE TABLE public.acquisitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_number TEXT NOT NULL UNIQUE DEFAULT ('AQ-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('public.acquisition_number_seq')::TEXT, 5, '0')),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  modality public.copy_origin NOT NULL,
  status public.acquisition_status NOT NULL DEFAULT 'rascunho',
  evaluated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  total_offered_cents BIGINT NOT NULL DEFAULT 0 CHECK (total_offered_cents >= 0),
  total_paid_cents BIGINT NOT NULL DEFAULT 0 CHECK (total_paid_cents >= 0),
  notes TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.acquisition_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id UUID NOT NULL REFERENCES public.acquisitions(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  book_copy_id UUID UNIQUE REFERENCES public.book_copies(id) ON DELETE SET NULL,
  title_snapshot TEXT NOT NULL,
  isbn_snapshot TEXT,
  condition_grade public.copy_condition NOT NULL,
  offered_cost_cents BIGINT NOT NULL DEFAULT 0 CHECK (offered_cost_cents >= 0),
  suggested_sale_price_cents BIGINT NOT NULL DEFAULT 0 CHECK (suggested_sale_price_cents >= 0),
  accepted BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_copy_id UUID NOT NULL REFERENCES public.book_copies(id) ON DELETE RESTRICT,
  movement_type public.movement_type NOT NULL,
  previous_status public.copy_status,
  new_status public.copy_status NOT NULL,
  from_location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  to_location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,
  reference_type TEXT,
  reference_id UUID,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inventory_movements_copy ON public.inventory_movements(book_copy_id, created_at DESC);

-- ============================================================================
-- 6. CANAIS, RESERVAS, VENDAS, PEDIDOS E FINANCEIRO
-- ============================================================================

CREATE TABLE public.channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_physical BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_copy_id UUID NOT NULL REFERENCES public.book_copies(id) ON DELETE RESTRICT,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  channel_id UUID REFERENCES public.channels(id) ON DELETE SET NULL,
  status public.reservation_status NOT NULL DEFAULT 'ativa',
  expires_at TIMESTAMPTZ NOT NULL,
  released_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Garante no máximo 1 reserva ativa simultânea por exemplar físico
CREATE UNIQUE INDEX uniq_active_reservation_per_copy
  ON public.reservations(book_copy_id)
  WHERE status = 'ativa';

CREATE SEQUENCE IF NOT EXISTS public.sale_number_seq START 1;

CREATE TABLE public.sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_number TEXT NOT NULL UNIQUE DEFAULT ('VD-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('public.sale_number_seq')::TEXT, 6, '0')),
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE RESTRICT,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status public.sale_status NOT NULL DEFAULT 'aberta',
  subtotal_cents BIGINT NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  discount_cents BIGINT NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  total_cents BIGINT NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  notes TEXT,
  sold_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  book_copy_id UUID NOT NULL REFERENCES public.book_copies(id) ON DELETE RESTRICT,
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  discount_cents BIGINT NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  final_price_cents BIGINT NOT NULL CHECK (final_price_cents >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  returned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Regra crítica: um exemplar físico não pode estar ativo em duas vendas simultaneamente
CREATE UNIQUE INDEX uniq_active_sale_item_per_copy
  ON public.sale_items(book_copy_id)
  WHERE is_active = TRUE;

CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1;

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT ('PD-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(NEXTVAL('public.order_number_seq')::TEXT, 6, '0')),
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  sale_id UUID UNIQUE REFERENCES public.sales(id) ON DELETE SET NULL,
  status public.order_status NOT NULL DEFAULT 'aguardando_pagamento',
  shipping_method TEXT,
  shipping_cost_cents BIGINT NOT NULL DEFAULT 0 CHECK (shipping_cost_cents >= 0),
  tracking_code TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id UUID REFERENCES public.sales(id) ON DELETE RESTRICT,
  order_id UUID REFERENCES public.orders(id) ON DELETE RESTRICT,
  payment_method public.payment_method NOT NULL,
  status public.payment_status NOT NULL DEFAULT 'pendente',
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  installments INTEGER NOT NULL DEFAULT 1 CHECK (installments >= 1),
  provider_reference TEXT,
  paid_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_payment_link CHECK (sale_id IS NOT NULL OR order_id IS NOT NULL)
);

CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  acquisition_id UUID REFERENCES public.acquisitions(id) ON DELETE SET NULL,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  due_date DATE,
  paid_at TIMESTAMPTZ,
  status public.expense_status NOT NULL DEFAULT 'pendente',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. CONFIGURAÇÕES, INTEGRAÇÕES E AUDITORIA IMUTÁVEL
-- ============================================================================

CREATE TABLE public.integration_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_key TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('pagamento', 'marketplace', 'mensageria', 'fiscal', 'frete')),
  display_name TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  public_config JSONB NOT NULL DEFAULT '{}'::JSONB,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_table TEXT NOT NULL,
  entity_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_table, entity_id, created_at DESC);

-- ============================================================================
-- 8. TRIGGERS DE ATUALIZAÇÃO DE TIMESTAMP
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_customers_updated_at BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_books_updated_at BEFORE UPDATE ON public.books FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_book_copies_updated_at BEFORE UPDATE ON public.book_copies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_acquisitions_updated_at BEFORE UPDATE ON public.acquisitions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_sales_updated_at BEFORE UPDATE ON public.sales FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
