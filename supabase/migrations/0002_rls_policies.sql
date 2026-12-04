-- 0002_rls_policies.sql
-- Habilitação obrigatória de Row Level Security (RLS) em todas as tabelas
-- e definição de funções auxiliares RBAC + visão pública segura do catálogo.

-- ============================================================================
-- 1. FUNÇÕES AUXILIARES DE AUTORIZAÇÃO
-- ============================================================================

CREATE OR REPLACE FUNCTION public.has_role(target_role public.role_slug)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND p.is_active = TRUE
      AND p.is_staff = TRUE
      AND r.slug = target_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_active = TRUE
      AND p.is_staff = TRUE
  );
$$;

-- ============================================================================
-- 2. VISÃO PÚBLICA DO CATÁLOGO (OMITE CUSTO DE AQUISIÇÃO E DADOS INTERNOS)
-- ============================================================================

CREATE OR REPLACE VIEW public.catalog_available_copies AS
SELECT
  bc.id AS copy_id,
  bc.internal_code,
  bc.condition_grade,
  bc.condition_notes,
  bc.sale_price_cents,
  bc.status,
  b.id AS book_id,
  b.isbn_10,
  b.isbn_13,
  b.title,
  b.subtitle,
  b.authors,
  b.publisher,
  b.publication_year,
  b.edition,
  b.language,
  b.pages,
  b.synopsis,
  c.name AS category_name,
  c.slug AS category_slug
FROM public.book_copies bc
JOIN public.books b ON b.id = bc.book_id
LEFT JOIN public.categories c ON c.id = b.category_id
WHERE bc.status = 'disponivel'
  AND bc.is_listed_online = TRUE;

-- ============================================================================
-- 3. HABILITAR RLS EM TODAS AS TABELAS
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_copies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_copy_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acquisitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acquisition_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 4. POLÍTICAS RLS BASE
-- ============================================================================

-- Profiles: usuário lê o próprio perfil; admin/gerente lê toda equipe
CREATE POLICY "profiles_select_self_or_manager" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.has_role('admin')
    OR public.has_role('gerente')
  );

CREATE POLICY "profiles_update_self_limited" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Roles e User Roles: leitura pela equipe; escrita exclusiva por admin
CREATE POLICY "roles_select_staff" ON public.roles
  FOR SELECT USING (public.is_staff());

CREATE POLICY "user_roles_select_self_or_admin" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.has_role('admin') OR public.has_role('gerente'));

CREATE POLICY "user_roles_admin_manage" ON public.user_roles
  FOR ALL USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));

-- Catálogo público: leitura liberada para obras, categorias e fotos de exemplares disponíveis
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (TRUE);

CREATE POLICY "categories_staff_write" ON public.categories
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('estoquista'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('estoquista'));

CREATE POLICY "books_public_read" ON public.books
  FOR SELECT USING (TRUE);

CREATE POLICY "books_staff_write" ON public.books
  FOR ALL USING (
    public.has_role('admin') OR public.has_role('gerente')
    OR public.has_role('estoquista') OR public.has_role('comprador')
  )
  WITH CHECK (
    public.has_role('admin') OR public.has_role('gerente')
    OR public.has_role('estoquista') OR public.has_role('comprador')
  );

-- Book copies: leitura direta restrita à equipe (público usa view catalog_available_copies)
CREATE POLICY "book_copies_staff_select" ON public.book_copies
  FOR SELECT USING (public.is_staff());

CREATE POLICY "book_copies_staff_write" ON public.book_copies
  FOR ALL USING (
    public.has_role('admin') OR public.has_role('gerente')
    OR public.has_role('estoquista') OR public.has_role('comprador')
  )
  WITH CHECK (
    public.has_role('admin') OR public.has_role('gerente')
    OR public.has_role('estoquista') OR public.has_role('comprador')
  );

CREATE POLICY "book_copy_photos_read" ON public.book_copy_photos
  FOR SELECT USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.book_copies bc
      WHERE bc.id = book_copy_id AND bc.status = 'disponivel' AND bc.is_listed_online = TRUE
    )
  );

CREATE POLICY "book_copy_photos_staff_write" ON public.book_copy_photos
  FOR ALL USING (
    public.has_role('admin') OR public.has_role('gerente')
    OR public.has_role('estoquista') OR public.has_role('marketing')
  )
  WITH CHECK (
    public.has_role('admin') OR public.has_role('gerente')
    OR public.has_role('estoquista') OR public.has_role('marketing')
  );

-- Localizações e Canais
CREATE POLICY "locations_staff_all" ON public.locations
  FOR ALL USING (public.is_staff())
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('estoquista'));

CREATE POLICY "channels_read_active" ON public.channels
  FOR SELECT USING (is_active = TRUE OR public.is_staff());

CREATE POLICY "channels_admin_write" ON public.channels
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente'));

-- Clientes: cliente lê o próprio cadastro; equipe lê e vendedor/gerente/admin gerenciam
CREATE POLICY "customers_select" ON public.customers
  FOR SELECT USING (auth_user_id = auth.uid() OR public.is_staff());

CREATE POLICY "customers_staff_write" ON public.customers
  FOR ALL USING (
    public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor')
  )
  WITH CHECK (
    public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor')
  );

-- Fornecedores e Aquisições: restrito à equipe de compra/gerência/admin
CREATE POLICY "suppliers_staff_select" ON public.suppliers
  FOR SELECT USING (
    public.has_role('admin') OR public.has_role('gerente') OR public.has_role('comprador') OR public.has_role('estoquista')
  );

CREATE POLICY "suppliers_staff_write" ON public.suppliers
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('comprador'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('comprador'));

CREATE POLICY "acquisitions_staff_access" ON public.acquisitions
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('comprador'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('comprador'));

CREATE POLICY "acquisition_items_staff_access" ON public.acquisition_items
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('comprador') OR public.has_role('estoquista'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('comprador'));

-- Movimentações de Estoque (append-only via equipe/backend)
CREATE POLICY "inventory_movements_staff_select" ON public.inventory_movements
  FOR SELECT USING (public.is_staff());

CREATE POLICY "inventory_movements_staff_insert" ON public.inventory_movements
  FOR INSERT WITH CHECK (public.is_staff());

-- Reservas, Vendas, Pedidos e Pagamentos
CREATE POLICY "reservations_select" ON public.reservations
  FOR SELECT USING (
    public.is_staff()
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND c.auth_user_id = auth.uid())
  );

CREATE POLICY "reservations_staff_write" ON public.reservations
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'));

CREATE POLICY "sales_staff_select" ON public.sales
  FOR SELECT USING (public.is_staff());

CREATE POLICY "sales_staff_write" ON public.sales
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'));

CREATE POLICY "sale_items_staff_select" ON public.sale_items
  FOR SELECT USING (public.is_staff());

CREATE POLICY "sale_items_staff_write" ON public.sale_items
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'));

CREATE POLICY "orders_select" ON public.orders
  FOR SELECT USING (
    public.is_staff()
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND c.auth_user_id = auth.uid())
  );

CREATE POLICY "orders_staff_write" ON public.orders
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor') OR public.has_role('estoquista'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor') OR public.has_role('estoquista'));

CREATE POLICY "payments_staff_access" ON public.payments
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente') OR public.has_role('vendedor'));

-- Despesas, Configurações, Integrações e Auditoria
CREATE POLICY "expenses_manager_access" ON public.expenses
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente'));

CREATE POLICY "integration_providers_admin" ON public.integration_providers
  FOR ALL USING (public.has_role('admin'))
  WITH CHECK (public.has_role('admin'));

CREATE POLICY "app_settings_staff_read" ON public.app_settings
  FOR SELECT USING (public.is_staff());

CREATE POLICY "app_settings_admin_write" ON public.app_settings
  FOR ALL USING (public.has_role('admin') OR public.has_role('gerente'))
  WITH CHECK (public.has_role('admin') OR public.has_role('gerente'));

-- Auditoria: somente leitura por admin/gerente; inserção controlada sem UPDATE/DELETE
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT USING (public.has_role('admin') OR public.has_role('gerente'));

CREATE POLICY "audit_logs_staff_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_staff());
