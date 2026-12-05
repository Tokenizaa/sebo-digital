export type SectionId =
  | 'overview'
  | 'onboarding'
  | 'database'
  | 'rules-security'
  | 'structure-migrations'
  | 'decisions-checklist';

export type TableDomain =
  | 'Todos'
  | 'Acervo & Exemplares'
  | 'Aquisição & Estoque'
  | 'Vendas & Financeiro'
  | 'Pessoas'
  | 'Identidade & RBAC'
  | 'Governança';

type ColumnDefinition = {
  name: string;
  type: string;
  constraint?: string;
  note: string;
};

type TableDefinition = {
  name: string;
  domain: Exclude<TableDomain, 'Todos'>;
  purpose: string;
  rlsPolicySummary: string;
  keyConstraints: string[];
  columns: ColumnDefinition[];
};

const table = (
  name: string,
  domain: TableDefinition['domain'],
  purpose: string,
  columns: ColumnDefinition[],
  rlsPolicySummary = 'Acesso controlado por políticas RLS conforme perfil operacional.',
  keyConstraints: string[] = ['Chave primária UUID', 'Chaves estrangeiras e integridade referencial']
): TableDefinition => ({ name, domain, purpose, columns, rlsPolicySummary, keyConstraints });

export const DATABASE_TABLES: TableDefinition[] = [
  table('profiles', 'Identidade & RBAC', 'Perfil operacional vinculado à conta autenticada da equipe.', [
    { name: 'id', type: 'UUID', constraint: 'PK / FK auth.users', note: 'Identificador do usuário.' },
    { name: 'full_name', type: 'TEXT', constraint: 'NOT NULL', note: 'Nome completo.' },
    { name: 'email', type: 'TEXT', constraint: 'UNIQUE', note: 'E-mail de acesso.' },
    { name: 'phone', type: 'TEXT', note: 'Telefone de contato.' },
    { name: 'is_staff', type: 'BOOLEAN', note: 'Indica membro da equipe.' },
    { name: 'is_active', type: 'BOOLEAN', note: 'Controla a ativação do perfil.' },
  ]),
  table('roles', 'Identidade & RBAC', 'Papéis operacionais e limites de desconto.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do papel.' },
    { name: 'slug', type: 'role_slug', constraint: 'UNIQUE', note: 'Código do papel.' },
    { name: 'name', type: 'TEXT', note: 'Nome apresentado.' },
    { name: 'max_discount_percent', type: 'NUMERIC(5,2)', note: 'Limite de desconto permitido.' },
  ]),
  table('user_roles', 'Identidade & RBAC', 'Associação entre usuários e papéis, permitindo múltiplas funções por pessoa.', [
    { name: 'user_id', type: 'UUID', constraint: 'FK profiles', note: 'Pessoa vinculada.' },
    { name: 'role_id', type: 'UUID', constraint: 'FK roles', note: 'Papel atribuído.' },
    { name: 'assigned_by', type: 'UUID', note: 'Responsável pela atribuição.' },
  ]),
  table('customers', 'Pessoas', 'Cadastro central de clientes compradores e contatos relacionados ao sebo.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do cliente.' },
    { name: 'full_name', type: 'TEXT', constraint: 'NOT NULL', note: 'Nome completo.' },
    { name: 'document_number', type: 'TEXT', note: 'Documento, quando informado.' },
    { name: 'email', type: 'TEXT', note: 'E-mail.' },
    { name: 'phone / whatsapp', type: 'TEXT', note: 'Canais de contato.' },
    { name: 'accepts_marketing', type: 'BOOLEAN', note: 'Consentimento para comunicações.' },
    { name: 'store_credit_cents', type: 'BIGINT', note: 'Crédito disponível na loja.' },
  ]),
  table('suppliers', 'Pessoas', 'Cadastro de fornecedores e pessoas ou instituições que oferecem livros ao sebo.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do fornecedor.' },
    { name: 'name', type: 'TEXT', constraint: 'NOT NULL', note: 'Nome ou razão social.' },
    { name: 'supplier_type', type: 'TEXT', note: 'Pessoa física, jurídica ou instituição.' },
    { name: 'document_number', type: 'TEXT', note: 'Documento.' },
    { name: 'phone / email', type: 'TEXT', note: 'Canais de contato.' },
  ]),
  table('categories', 'Acervo & Exemplares', 'Categorias literárias organizadas hierarquicamente.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da categoria.' },
    { name: 'parent_id', type: 'UUID', constraint: 'FK categories', note: 'Categoria superior opcional.' },
    { name: 'name', type: 'TEXT', note: 'Nome da categoria.' },
    { name: 'slug', type: 'TEXT', constraint: 'UNIQUE', note: 'Identificador amigável.' },
  ]),
  table('locations', 'Acervo & Exemplares', 'Endereçamento físico dos exemplares na loja e no estoque.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da localização.' },
    { name: 'code', type: 'TEXT', constraint: 'UNIQUE', note: 'Código interno.' },
    { name: 'zone / shelf / level', type: 'TEXT', note: 'Zona, estante e nível.' },
    { name: 'is_active', type: 'BOOLEAN', note: 'Disponibilidade da localização.' },
  ]),
  table('books', 'Acervo & Exemplares', 'Registro bibliográfico da obra, separado de cada exemplar físico comercializável.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da obra.' },
    { name: 'isbn_10 / isbn_13', type: 'TEXT', note: 'Identificadores ISBN.' },
    { name: 'title', type: 'TEXT', constraint: 'NOT NULL', note: 'Título da obra.' },
    { name: 'authors', type: 'TEXT[]', note: 'Um ou mais autores.' },
    { name: 'publisher', type: 'TEXT', note: 'Editora.' },
    { name: 'publication_year', type: 'INTEGER', note: 'Ano de publicação.' },
    { name: 'category_id', type: 'UUID', constraint: 'FK categories', note: 'Categoria literária.' },
  ]),
  table('book_copies', 'Acervo & Exemplares', 'Cada unidade física tem código, conservação, origem, preço, localização e status próprios.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do exemplar.' },
    { name: 'book_id', type: 'UUID', constraint: 'FK books', note: 'Obra bibliográfica.' },
    { name: 'internal_code', type: 'TEXT', constraint: 'UNIQUE', note: 'Código único SB-.' },
    { name: 'condition_grade', type: 'copy_condition', note: 'Estado de conservação.' },
    { name: 'origin_type', type: 'copy_origin', note: 'Compra, consignação, doação, troca ou acervo inicial.' },
    { name: 'sale_price_cents', type: 'BIGINT', note: 'Preço em centavos.' },
    { name: 'location_id', type: 'UUID', constraint: 'FK locations', note: 'Localização física.' },
    { name: 'status', type: 'copy_status', note: 'Situação atual do exemplar.' },
  ], 'Leitura e escrita restritas à equipe autorizada por RLS.', ['Código interno único', 'Preço obrigatório para exemplar disponível', 'Chave estrangeira para books e locations']),
  table('book_copy_photos', 'Acervo & Exemplares', 'Fotos associadas a cada exemplar físico.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da foto.' },
    { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar fotografado.' },
    { name: 'storage_path', type: 'TEXT', note: 'Caminho no Storage.' },
    { name: 'is_cover', type: 'BOOLEAN', note: 'Indica foto principal.' },
  ]),
  table('acquisitions', 'Aquisição & Estoque', 'Processo de aquisição, avaliação e negociação de lotes ou livros com fornecedores.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da aquisição.' },
    { name: 'acquisition_number', type: 'TEXT', constraint: 'UNIQUE', note: 'Código AQ-.' },
    { name: 'supplier_id', type: 'UUID', constraint: 'FK suppliers', note: 'Pessoa que oferece os livros.' },
    { name: 'modality', type: 'copy_origin', note: 'Modalidade da aquisição.' },
    { name: 'status', type: 'acquisition_status', note: 'Etapa da negociação.' },
    { name: 'total_offered_cents', type: 'BIGINT', note: 'Valor ofertado.' },
  ]),
  table('acquisition_items', 'Aquisição & Estoque', 'Itens avaliados individualmente dentro de uma aquisição.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do item.' },
    { name: 'acquisition_id', type: 'UUID', constraint: 'FK acquisitions', note: 'Negociação de origem.' },
    { name: 'title_snapshot', type: 'TEXT', note: 'Título registrado na avaliação.' },
    { name: 'condition_grade', type: 'copy_condition', note: 'Conservação avaliada.' },
    { name: 'offered_cost_cents', type: 'BIGINT', note: 'Custo negociado.' },
    { name: 'accepted', type: 'BOOLEAN', note: 'Item aceito ou recusado.' },
  ]),
  table('inventory_movements', 'Aquisição & Estoque', 'Histórico rastreável e append-only de movimentações dos exemplares.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da movimentação.' },
    { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar movimentado.' },
    { name: 'movement_type', type: 'movement_type', note: 'Tipo de movimentação.' },
    { name: 'previous_status / new_status', type: 'copy_status', note: 'Situação anterior e nova.' },
    { name: 'actor_id', type: 'UUID', note: 'Responsável pela operação.' },
    { name: 'reason', type: 'TEXT', note: 'Motivo registrado.' },
  ]),
  table('channels', 'Vendas & Financeiro', 'Canais físicos e digitais utilizados na operação de vendas.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do canal.' },
    { name: 'slug', type: 'TEXT', constraint: 'UNIQUE', note: 'Código do canal.' },
    { name: 'name', type: 'TEXT', note: 'Nome apresentado.' },
    { name: 'is_physical', type: 'BOOLEAN', note: 'Identifica canal presencial.' },
    { name: 'is_active', type: 'BOOLEAN', note: 'Disponibilidade do canal.' },
  ]),
  table('reservations', 'Vendas & Financeiro', 'Reserva temporária de exemplar para cliente e canal.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da reserva.' },
    { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar reservado.' },
    { name: 'customer_id', type: 'UUID', constraint: 'FK customers', note: 'Cliente.' },
    { name: 'status', type: 'reservation_status', note: 'Situação da reserva.' },
    { name: 'expires_at', type: 'TIMESTAMPTZ', note: 'Expiração da reserva.' },
  ], 'Apenas uma reserva ativa simultânea por exemplar.', ['Índice único parcial por exemplar com reserva ativa']),
  table('sales', 'Vendas & Financeiro', 'Venda centralizada, independente do canal de origem.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da venda.' },
    { name: 'sale_number', type: 'TEXT', constraint: 'UNIQUE', note: 'Código VD-.' },
    { name: 'channel_id', type: 'UUID', constraint: 'FK channels', note: 'Canal de venda.' },
    { name: 'customer_id', type: 'UUID', constraint: 'FK customers', note: 'Cliente comprador.' },
    { name: 'seller_id', type: 'UUID', note: 'Responsável pela venda.' },
    { name: 'total_cents', type: 'BIGINT', note: 'Total em centavos.' },
    { name: 'status', type: 'sale_status', note: 'Situação da venda.' },
  ]),
  table('sale_items', 'Vendas & Financeiro', 'Itens e exemplares vinculados a cada venda.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do item.' },
    { name: 'sale_id', type: 'UUID', constraint: 'FK sales', note: 'Venda correspondente.' },
    { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar vendido.' },
    { name: 'final_price_cents', type: 'BIGINT', note: 'Preço final.' },
    { name: 'is_active', type: 'BOOLEAN', note: 'Indica item ativo.' },
  ], 'Índice único parcial impede que o mesmo exemplar conste em duas vendas ativas.', ['Índice único parcial por book_copy_id quando is_active = TRUE']),
  table('orders', 'Vendas & Financeiro', 'Pedido originado em canal digital ou outro canal integrado.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do pedido.' },
    { name: 'order_number', type: 'TEXT', constraint: 'UNIQUE', note: 'Código PD-.' },
    { name: 'channel_id', type: 'UUID', constraint: 'FK channels', note: 'Canal de origem.' },
    { name: 'customer_id', type: 'UUID', constraint: 'FK customers', note: 'Cliente do pedido.' },
    { name: 'sale_id', type: 'UUID', constraint: 'UNIQUE / FK sales', note: 'Venda convertida.' },
    { name: 'status', type: 'order_status', note: 'Etapa do pedido.' },
  ]),
  table('payments', 'Vendas & Financeiro', 'Pagamentos vinculados a vendas ou pedidos.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do pagamento.' },
    { name: 'sale_id / order_id', type: 'UUID', note: 'Venda ou pedido relacionado.' },
    { name: 'payment_method', type: 'payment_method', note: 'Forma de pagamento.' },
    { name: 'status', type: 'payment_status', note: 'Situação do pagamento.' },
    { name: 'amount_cents', type: 'BIGINT', note: 'Valor pago em centavos.' },
  ]),
  table('expenses', 'Vendas & Financeiro', 'Despesas e compromissos financeiros da operação.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da despesa.' },
    { name: 'category', type: 'TEXT', note: 'Categoria financeira.' },
    { name: 'description', type: 'TEXT', note: 'Descrição.' },
    { name: 'amount_cents', type: 'BIGINT', note: 'Valor em centavos.' },
    { name: 'due_date / paid_at', type: 'DATE / TIMESTAMPTZ', note: 'Vencimento e pagamento.' },
    { name: 'status', type: 'expense_status', note: 'Situação da despesa.' },
  ]),
  table('integration_providers', 'Governança', 'Configuração pública e ativação de provedores externos.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da integração.' },
    { name: 'provider_key', type: 'TEXT', constraint: 'UNIQUE', note: 'Chave do provedor.' },
    { name: 'category', type: 'TEXT', note: 'Tipo de integração.' },
    { name: 'is_enabled', type: 'BOOLEAN', note: 'Ativação.' },
    { name: 'public_config', type: 'JSONB', note: 'Configurações não secretas.' },
  ]),
  table('app_settings', 'Governança', 'Parâmetros operacionais configuráveis da plataforma.', [
    { name: 'key', type: 'TEXT', constraint: 'PK', note: 'Chave da configuração.' },
    { name: 'value', type: 'JSONB', note: 'Valor configurado.' },
    { name: 'description', type: 'TEXT', note: 'Descrição do parâmetro.' },
  ]),
  table('audit_logs', 'Governança', 'Trilha de auditoria imutável das operações relevantes.', [
    { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do evento.' },
    { name: 'actor_id', type: 'UUID', note: 'Responsável pela ação.' },
    { name: 'action', type: 'TEXT', note: 'Ação executada.' },
    { name: 'entity_table / entity_id', type: 'TEXT / UUID', note: 'Entidade afetada.' },
    { name: 'old_data / new_data', type: 'JSONB', note: 'Estado anterior e posterior.' },
  ], 'Leitura restrita a admin/gerente e inserção controlada; sem UPDATE/DELETE.', ['Registros append-only'])
];

export const BUSINESS_DECISIONS = [
  { id: 'inventory_identity', number: '01', topic: 'Identificação do acervo', question: 'Como identificar cada exemplar físico?', schemaImpact: 'Define a regra de geração e leitura do código interno.', options: ['Código interno automático SB-', 'Código de barras próprio', 'ISBN quando disponível + código interno'] },
  { id: 'pricing', number: '02', topic: 'Precificação', question: 'Como definir o preço de venda?', schemaImpact: 'Orienta campos de preço, custo e margem por exemplar.', options: ['Preço definido manualmente', 'Preço sugerido com confirmação', 'Tabela por categoria e conservação'] },
  { id: 'channels', number: '03', topic: 'Canais de venda', question: 'Quais canais entram primeiro na operação?', schemaImpact: 'Define a configuração inicial dos canais e integrações.', options: ['Loja física e WhatsApp', 'Loja física, WhatsApp e Instagram', 'Todos os canais previstos desde o início'] },
  { id: 'stock_policy', number: '04', topic: 'Controle de estoque', question: 'Quando um exemplar deve deixar de aparecer como disponível?', schemaImpact: 'Define as transições de status e reserva do exemplar único.', options: ['Ao reservar', 'Ao confirmar pagamento', 'Ao concluir a venda'] },
];

export const BUSINESS_RULES = [
  { code: 'ACV-001', category: 'Acervo', enforcement: 'PostgreSQL', title: 'Obra e exemplar são entidades distintas', description: 'Uma obra bibliográfica pode possuir vários exemplares físicos; cada exemplar tem código, conservação, origem, preço e localização próprios.' },
  { code: 'EST-001', category: 'Estoque', enforcement: 'Índice único parcial', title: 'Um exemplar não pode ser vendido duas vezes', description: 'O banco impede que o mesmo exemplar físico esteja ativo em mais de uma venda simultaneamente.' },
  { code: 'EST-002', category: 'Estoque', enforcement: 'Índice único parcial', title: 'Uma reserva ativa por exemplar', description: 'Cada exemplar pode ter no máximo uma reserva ativa por vez.' },
  { code: 'FIN-001', category: 'Financeiro', enforcement: 'PostgreSQL', title: 'Valores monetários em centavos', description: 'Custos, preços, pagamentos e totais usam inteiros em centavos para evitar erros de arredondamento.' },
  { code: 'AUD-001', category: 'Auditoria', enforcement: 'RLS / append-only', title: 'Movimentações relevantes são rastreáveis', description: 'Alterações de estoque e ações administrativas mantêm histórico com responsável e motivo.' },
];

export const RBAC_ROLES = [
  { slug: 'admin', title: 'Administrador', scope: 'Toda a plataforma', discountCap: '100%', permissions: 'Configurações, equipe, integrações, dados e auditoria.' },
  { slug: 'gerente', title: 'Gerente', scope: 'Operação completa', discountCap: '50%', permissions: 'Gestão operacional, vendas, aquisições, relatórios e equipe.' },
  { slug: 'comprador', title: 'Comprador', scope: 'Aquisição e fornecedores', discountCap: '0%', permissions: 'Cadastro de fornecedores, avaliação e negociação de aquisições.' },
  { slug: 'estoquista', title: 'Estoquista', scope: 'Acervo e estoque', discountCap: '0%', permissions: 'Cadastro de exemplares, localização e movimentações.' },
  { slug: 'vendedor', title: 'Vendedor', scope: 'Clientes e vendas', discountCap: '15%', permissions: 'Clientes, reservas, vendas e pedidos.' },
  { slug: 'marketing', title: 'Marketing', scope: 'Catálogo e divulgação', discountCap: '0%', permissions: 'Fotos, catálogo público e divulgação.' },
];

export const INTERFACES_MATRIX = [
  { name: 'Painel administrativo', audience: 'Proprietária e equipe', objective: 'Operação interna: acervo, pessoas, CRM, prospecção, aquisições e vendas.', devices: 'Desktop e tablet' },
  { name: 'Experiência pública', audience: 'Clientes e visitantes', objective: 'Consultar catálogo e iniciar relacionamento ou compra.', devices: 'Celular e desktop' },
  { name: 'Onboarding público', audience: 'Proprietária', objective: 'Compartilhar contexto operacional por link independente do dashboard.', devices: 'Celular e desktop' },
];

export const RISKS_LIST = [
  { title: 'Venda duplicada do mesmo exemplar', impact: 'Crítico', probability: 'Média', mitigation: 'Índice único parcial e transação no PostgreSQL.' },
  { title: 'Divergência de estoque entre canais', impact: 'Alto', probability: 'Alta', mitigation: 'Estoque centralizado por exemplar e atualização transacional.' },
  { title: 'Acesso indevido a dados de clientes', impact: 'Alto', probability: 'Média', mitigation: 'RLS, perfis RBAC e trilha de auditoria.' },
  { title: 'Perda do histórico de aquisição', impact: 'Médio', probability: 'Média', mitigation: 'Registro de aquisições, itens e movimentações.' },
];

export const PROJECT_MILESTONES = [
  { id: 'schema', label: 'Modelo relacional e regras de integridade documentados', stage: 'Fundação', completedByFoundation: true },
  { id: 'rls', label: 'Políticas RLS e perfis operacionais definidos', stage: 'Segurança', completedByFoundation: true },
  { id: 'onboarding', label: 'Onboarding público separado do dashboard', stage: 'Descoberta', completedByFoundation: false },
  { id: 'catalog', label: 'Módulo de acervo e exemplares', stage: 'Operação', completedByFoundation: false },
  { id: 'crm', label: 'CRM, clientes e prospecção', stage: 'Relacionamento', completedByFoundation: false },
  { id: 'sales', label: 'Vendas e integração de canais', stage: 'Comercial', completedByFoundation: false },
];

export const DIRECTORY_TREE = `src/
  App.tsx
  data/
    blueprintData.ts
  lib/
    supabaseConfig.ts
  modules/
    onboarding/
      OnboardingPublicPage.tsx
      OnboardingAdminPanel.tsx
      onboardingApi.ts
      onboardingQuestions.ts
      types.ts
server/
  routes/
    onboarding.ts
  services/
    onboardingStore.ts
supabase/
  migrations/
    0001_initial_schema.sql
    0002_rls_policies.sql`;
