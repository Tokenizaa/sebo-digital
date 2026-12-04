export type SectionId =
  | 'overview'
  | 'database'
  | 'rules-security'
  | 'structure-migrations'
  | 'decisions-checklist';

export type TableDomain =
  | 'Todos'
  | 'Identidade & RBAC'
  | 'Pessoas'
  | 'Acervo & Exemplares'
  | 'Aquisição & Estoque'
  | 'Vendas & Financeiro'
  | 'Governança';

export interface TableColumnSpec {
  name: string;
  type: string;
  constraint?: string;
  note: string;
}

export interface TableSpec {
  name: string;
  domain: Exclude<TableDomain, 'Todos'>;
  purpose: string;
  rlsPolicySummary: string;
  keyConstraints: string[];
  columns: TableColumnSpec[];
}

export interface BusinessRuleSpec {
  code: string;
  category: string;
  title: string;
  enforcement: string;
  description: string;
}

export interface RoleSpec {
  slug: string;
  title: string;
  scope: string;
  discountCap: string;
  permissions: string;
}

export interface RiskSpec {
  title: string;
  impact: 'Alto' | 'Médio';
  probability: 'Alta' | 'Média' | 'Baixa';
  mitigation: string;
}

export interface BusinessDecisionQuestion {
  id: string;
  number: string;
  topic: string;
  question: string;
  schemaImpact: string;
  options: string[];
}

export interface ProjectMilestone {
  id: string;
  stage: string;
  label: string;
  completedByFoundation: boolean;
}

export const INTERFACES_MATRIX = [
  {
    name: 'Administração',
    audience: 'Direção e Gerência',
    objective: 'Gestão financeira, margens de aquisição, auditoria, equipe e permissões.',
    devices: 'Desktop',
  },
  {
    name: 'Operação',
    audience: 'Estoquistas, Compradores e Caixa',
    objective: 'Catalogação por exemplar, avaliação de lotes, endereçamento em estante e PDV.',
    devices: 'Desktop, Tablet no balcão e Celular no corredor',
  },
  {
    name: 'Comercial',
    audience: 'Clientes finais',
    objective: 'Busca no catálogo disponível com estado real de conservação, fotos e reservas.',
    devices: 'Web responsiva (Desktop e Mobile)',
  },
];

export const DIRECTORY_TREE = `sebo-platform/
├── docs/
│   ├── ARCHITECTURE.md            # Monólito modular, topologia e 3 interfaces
│   ├── DATABASE.md                # Modelo relacional (Obra vs. Exemplar Único)
│   ├── BUSINESS_RULES.md          # Regras transacionais e rastreabilidade
│   ├── AUTH_AND_RLS.md            # Supabase Auth, RBAC (6 perfis) e políticas RLS
│   ├── MIGRATIONS_AND_STANDARDS.md# Fluxo Dev/Homolog/Prod, padrões e testes
│   ├── RISKS_AND_DECISIONS.md     # Matriz de riscos e 4 decisões pendentes
│   ├── MODULES.md                 # Escopo dos 8 módulos integrados
│   └── ROADMAP.md                 # Plano em 8 etapas verificáveis
├── supabase/
│   ├── config.toml                # Configuração local Supabase CLI
│   ├── seed.sql                   # Roles, canais, categorias e parâmetros base
│   └── migrations/
│       ├── 0001_initial_schema.sql# 23 tabelas, enums e índices parciais únicos
│       └── 0002_rls_policies.sql  # RLS em 100% das tabelas + view pública
├── server/
│   ├── index.ts                   # Fábrica do servidor Express modular
│   ├── middleware/auth.ts         # Extração Bearer JWT e guardas RBAC
│   ├── routes/health.ts           # Status de configuração sem expor segredos
│   ├── services/                  # Camada futura de regras transacionais
│   └── integrations/              # Adaptadores futuros (pagamentos, fiscal, etc.)
├── src/
│   ├── components/                # Shell e componentes visuais reutilizáveis
│   ├── data/                      # Especificação estruturada da arquitetura
│   ├── lib/supabaseConfig.ts      # Leitura segura de variáveis VITE_*
│   ├── modules/                   # Espaço modular (catalog, acquisitions, sales...)
│   └── types/domain.ts            # Enums e interfaces alinhados ao PostgreSQL
├── tests/                         # Estratégia de testes unitários, concorrência e RLS
├── .env.example                   # Variáveis requeridas (sem chaves secretas)
└── README.md`;

export const DATABASE_TABLES: TableSpec[] = [
  {
    name: 'books',
    domain: 'Acervo & Exemplares',
    purpose: 'Cadastro bibliográfico normalizado da obra/edição. Compartilhado entre múltiplos exemplares.',
    rlsPolicySummary: 'Leitura pública liberada; escrita exclusiva para admin, gerente, estoquista e comprador.',
    keyConstraints: ['Índices em isbn_13, isbn_10 e busca full-text em português no título'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador único da obra' },
      { name: 'isbn_13 / isbn_10', type: 'TEXT', note: 'Códigos bibliográficos quando existentes' },
      { name: 'title / subtitle', type: 'TEXT', constraint: 'NOT NULL', note: 'Título principal e subtítulo' },
      { name: 'authors', type: 'TEXT[]', constraint: 'NOT NULL', note: 'Lista ordenada de autores' },
      { name: 'publisher / publication_year', type: 'TEXT / INT', note: 'Editora e ano de publicação' },
      { name: 'category_id', type: 'UUID', constraint: 'FK categories', note: 'Gênero principal no acervo' },
    ],
  },
  {
    name: 'book_copies',
    domain: 'Acervo & Exemplares',
    purpose: 'Unidade física individualizada. Cada exemplar usado tem etiqueta, conservação, fotos, custo e preço próprios.',
    rlsPolicySummary: 'Tabela interna restrita à equipe; clientes consultam via view catalog_available_copies (sem custo).',
    keyConstraints: [
      'internal_code UNIQUE gerado por sequência (SB-YYYY-000001)',
      'CHECK: status disponivel exige sale_price_cents > 0',
    ],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador único do exemplar físico' },
      { name: 'book_id', type: 'UUID', constraint: 'FK books', note: 'Obra bibliográfica vinculada' },
      { name: 'internal_code', type: 'TEXT', constraint: 'UNIQUE', note: 'Código de etiqueta / leitor de barras' },
      { name: 'condition_grade', type: 'copy_condition', constraint: 'NOT NULL', note: 'novo_lacrado, otimo, bom, regular, avariado' },
      { name: 'origin_type', type: 'copy_origin', constraint: 'NOT NULL', note: 'compra, consignacao, doacao, troca, acervo_inicial' },
      { name: 'acquisition_cost_cents', type: 'BIGINT', constraint: 'CHECK >= 0', note: 'Custo em centavos (oculto do cliente)' },
      { name: 'sale_price_cents', type: 'BIGINT', constraint: 'CHECK >= 0', note: 'Preço de venda vigente em centavos' },
      { name: 'location_id', type: 'UUID', constraint: 'FK locations', note: 'Estante/prateleira física atual' },
      { name: 'status', type: 'copy_status', constraint: 'NOT NULL', note: 'em_avaliacao, disponivel, reservado, vendido, devolvido...' },
    ],
  },
  {
    name: 'book_copy_photos',
    domain: 'Acervo & Exemplares',
    purpose: 'Fotografias reais de cada exemplar armazenadas no Supabase Storage.',
    rlsPolicySummary: 'Leitura pública apenas quando o exemplar está disponivel e listado online.',
    keyConstraints: ['FK CASCADE para book_copies'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da foto' },
      { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar fotografado' },
      { name: 'storage_path', type: 'TEXT', constraint: 'NOT NULL', note: 'Caminho no bucket do Supabase Storage' },
      { name: 'is_cover / sort_order', type: 'BOOL / INT', note: 'Foto principal e ordem de exibição' },
    ],
  },
  {
    name: 'locations',
    domain: 'Acervo & Exemplares',
    purpose: 'Endereçamento físico em salas, estantes e prateleiras da loja/depósito.',
    rlsPolicySummary: 'Leitura pela equipe; gestão por admin, gerente e estoquista.',
    keyConstraints: ['code UNIQUE (ex.: A-03-P2)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do endereço' },
      { name: 'code', type: 'TEXT', constraint: 'UNIQUE', note: 'Código curto da prateleira' },
      { name: 'zone / shelf / level', type: 'TEXT', note: 'Setor, estante e nível' },
    ],
  },
  {
    name: 'categories',
    domain: 'Acervo & Exemplares',
    purpose: 'Taxonomia hierárquica de gêneros literários e áreas temáticas.',
    rlsPolicySummary: 'Leitura pública; escrita restrita a admin, gerente e estoquista.',
    keyConstraints: ['slug UNIQUE', 'Auto-referência parent_id'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da categoria' },
      { name: 'parent_id', type: 'UUID', constraint: 'FK categories', note: 'Categoria pai opcional' },
      { name: 'name / slug', type: 'TEXT', constraint: 'UNIQUE', note: 'Nome legível e identificador URL' },
    ],
  },
  {
    name: 'acquisitions',
    domain: 'Aquisição & Estoque',
    purpose: 'Lotes e processos de entrada de livros (compra, consignação, doação ou troca).',
    rlsPolicySummary: 'Restrita a admin, gerente e comprador.',
    keyConstraints: ['acquisition_number UNIQUE (AQ-YYYY-00001)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do lote de aquisição' },
      { name: 'supplier_id', type: 'UUID', constraint: 'FK suppliers', note: 'Vendedor, doador ou consignante' },
      { name: 'modality', type: 'copy_origin', constraint: 'NOT NULL', note: 'Modalidade da entrada' },
      { name: 'status', type: 'acquisition_status', constraint: 'NOT NULL', note: 'rascunho, em_avaliacao, proposta_enviada, aprovada, concluida' },
      { name: 'total_offered_cents / total_paid_cents', type: 'BIGINT', note: 'Proposta e valor efetivamente pago' },
    ],
  },
  {
    name: 'acquisition_items',
    domain: 'Aquisição & Estoque',
    purpose: 'Itens avaliados em uma aquisição antes e depois da geração do exemplar físico.',
    rlsPolicySummary: 'Leitura para comprador, estoquista, gerente e admin.',
    keyConstraints: ['book_copy_id UNIQUE quando convertido em exemplar'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do item avaliado' },
      { name: 'acquisition_id', type: 'UUID', constraint: 'FK acquisitions', note: 'Lote pai' },
      { name: 'book_copy_id', type: 'UUID', constraint: 'FK UNIQUE', note: 'Exemplar físico gerado na aprovação' },
      { name: 'offered_cost_cents / suggested_sale_price_cents', type: 'BIGINT', note: 'Custo ofertado e preço sugerido' },
    ],
  },
  {
    name: 'inventory_movements',
    domain: 'Aquisição & Estoque',
    purpose: 'Razão imutável (append-only) de toda entrada, transferência, reserva, venda ou ajuste de exemplar.',
    rlsPolicySummary: 'Leitura e inserção pela equipe; proibido UPDATE/DELETE.',
    keyConstraints: ['Índice composto (book_copy_id, created_at DESC)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do evento' },
      { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar movimentado' },
      { name: 'movement_type', type: 'movement_type', constraint: 'NOT NULL', note: 'Tipo da movimentação' },
      { name: 'previous_status / new_status', type: 'copy_status', note: 'Transição de estado registrada' },
      { name: 'from_location_id / to_location_id', type: 'UUID', constraint: 'FK locations', note: 'Origem e destino físico' },
      { name: 'actor_id / reason', type: 'UUID / TEXT', constraint: 'NOT NULL', note: 'Responsável e justificativa' },
    ],
  },
  {
    name: 'reservations',
    domain: 'Aquisição & Estoque',
    purpose: 'Bloqueio temporário de exemplar com prazo obrigatório de validade.',
    rlsPolicySummary: 'Equipe lê e gerencia; cliente lê apenas suas próprias reservas.',
    keyConstraints: ['Índice único parcial: apenas 1 reserva status=ativa por book_copy_id'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da reserva' },
      { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar reservado' },
      { name: 'customer_id', type: 'UUID', constraint: 'FK customers', note: 'Cliente solicitante' },
      { name: 'status', type: 'reservation_status', constraint: 'NOT NULL', note: 'ativa, convertida, expirada, cancelada' },
      { name: 'expires_at', type: 'TIMESTAMPTZ', constraint: 'NOT NULL', note: 'Prazo limite antes da liberação automática' },
    ],
  },
  {
    name: 'sales',
    domain: 'Vendas & Financeiro',
    purpose: 'Cabeçalho de vendas presenciais (PDV) ou consolidadas de canais digitais.',
    rlsPolicySummary: 'Leitura pela equipe; escrita por vendedor, gerente e admin.',
    keyConstraints: ['sale_number UNIQUE (VD-YYYY-000001)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da venda' },
      { name: 'channel_id', type: 'UUID', constraint: 'FK channels', note: 'Canal de origem (PDV, site, WhatsApp...)' },
      { name: 'customer_id / seller_id', type: 'UUID', note: 'Cliente e operador responsável' },
      { name: 'subtotal_cents / discount_cents / total_cents', type: 'BIGINT', note: 'Totais calculados no servidor' },
      { name: 'status', type: 'sale_status', constraint: 'NOT NULL', note: 'aberta, concluida, cancelada, devolvida' },
    ],
  },
  {
    name: 'sale_items',
    domain: 'Vendas & Financeiro',
    purpose: 'Vínculo entre uma venda e os exemplares físicos específicos vendidos.',
    rlsPolicySummary: 'Leitura pela equipe; escrita controlada por vendedor, gerente e admin.',
    keyConstraints: ['Índice único parcial: UNIQUE (book_copy_id) WHERE is_active = TRUE (impede venda dupla)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do item vendido' },
      { name: 'sale_id', type: 'UUID', constraint: 'FK sales', note: 'Venda associada' },
      { name: 'book_copy_id', type: 'UUID', constraint: 'FK book_copies', note: 'Exemplar físico vendido' },
      { name: 'final_price_cents', type: 'BIGINT', constraint: 'CHECK >= 0', note: 'Valor líquido do item' },
      { name: 'is_active', type: 'BOOLEAN', constraint: 'DEFAULT TRUE', note: 'Desativado apenas em cancelamento/devolução' },
    ],
  },
  {
    name: 'orders',
    domain: 'Vendas & Financeiro',
    purpose: 'Pedidos de canais digitais com etapas de pagamento, separação, envio e rastreamento.',
    rlsPolicySummary: 'Cliente lê os próprios pedidos; equipe acompanha separação e despacho.',
    keyConstraints: ['order_number UNIQUE (PD-YYYY-000001)', 'sale_id UNIQUE opcional'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do pedido digital' },
      { name: 'customer_id / channel_id', type: 'UUID', constraint: 'NOT NULL', note: 'Comprador e canal digital' },
      { name: 'status', type: 'order_status', constraint: 'NOT NULL', note: 'aguardando_pagamento, pago, separacao, enviado, entregue' },
      { name: 'shipping_cost_cents / tracking_code', type: 'BIGINT / TEXT', note: 'Frete e código de rastreio' },
    ],
  },
  {
    name: 'payments',
    domain: 'Vendas & Financeiro',
    purpose: 'Pagamentos recebidos e estornos vinculados a vendas presenciais ou pedidos digitais.',
    rlsPolicySummary: 'Acesso restrito a vendedor, gerente e admin.',
    keyConstraints: ['CHECK exige vínculo com sale_id ou order_id'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da transação financeira' },
      { name: 'payment_method', type: 'payment_method', constraint: 'NOT NULL', note: 'dinheiro, pix, cartao_debito, cartao_credito, vale_troca' },
      { name: 'status', type: 'payment_status', constraint: 'NOT NULL', note: 'pendente, confirmado, estornado, falhou' },
      { name: 'amount_cents / installments', type: 'BIGINT / INT', note: 'Valor e número de parcelas' },
    ],
  },
  {
    name: 'expenses',
    domain: 'Vendas & Financeiro',
    purpose: 'Despesas operacionais e pagamentos de lotes de aquisição.',
    rlsPolicySummary: 'Acesso exclusivo a admin e gerente.',
    keyConstraints: ['amount_cents > 0'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador da despesa' },
      { name: 'category / description', type: 'TEXT', constraint: 'NOT NULL', note: 'Classificação contábil e descrição' },
      { name: 'acquisition_id / supplier_id', type: 'UUID', note: 'Vínculo opcional com aquisição/fornecedor' },
      { name: 'amount_cents / status', type: 'BIGINT / ENUM', note: 'Valor e situação de pagamento' },
    ],
  },
  {
    name: 'customers',
    domain: 'Pessoas',
    purpose: 'Base unificada de clientes físicos e digitais, incluindo saldo de crédito/vale-troca.',
    rlsPolicySummary: 'Cliente acessa somente o próprio registro; equipe acessa para atendimento.',
    keyConstraints: ['store_credit_cents >= 0'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do cliente' },
      { name: 'auth_user_id', type: 'UUID', constraint: 'UNIQUE FK', note: 'Conta Supabase Auth quando possui login' },
      { name: 'full_name / phone / whatsapp', type: 'TEXT', note: 'Dados de contato' },
      { name: 'store_credit_cents', type: 'BIGINT', note: 'Crédito para trocas em loja' },
    ],
  },
  {
    name: 'suppliers',
    domain: 'Pessoas',
    purpose: 'Vendedores de livros usados, doadores, consignantes e fornecedores.',
    rlsPolicySummary: 'Restrito a comprador, estoquista, gerente e admin (protege dados LGPD e chave PIX).',
    keyConstraints: ['supplier_type IN (pessoa_fisica, pessoa_juridica, instituicao)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do fornecedor' },
      { name: 'name / supplier_type', type: 'TEXT', constraint: 'NOT NULL', note: 'Identificação e tipo' },
      { name: 'document_number / pix_key', type: 'TEXT', note: 'Dados para pagamento de compras/consignação' },
    ],
  },
  {
    name: 'profiles',
    domain: 'Identidade & RBAC',
    purpose: 'Espelho de auth.users diferenciando colaboradores internos (is_staff) de clientes.',
    rlsPolicySummary: 'Usuário lê seu próprio perfil; admin/gerente lê toda equipe.',
    keyConstraints: ['PK compartilhada com auth.users(id)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK/FK auth.users', note: 'Mesmo UUID do Supabase Auth' },
      { name: 'full_name / email', type: 'TEXT', constraint: 'NOT NULL', note: 'Identificação do usuário' },
      { name: 'is_staff / is_active', type: 'BOOLEAN', note: 'Define acesso às telas operacionais' },
    ],
  },
  {
    name: 'roles',
    domain: 'Identidade & RBAC',
    purpose: 'Catálogo das 6 funções operacionais e respectivo teto de desconto permitido.',
    rlsPolicySummary: 'Leitura para equipe autenticada.',
    keyConstraints: ['slug UNIQUE (admin, gerente, comprador, estoquista, vendedor, marketing)'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do papel' },
      { name: 'slug / name', type: 'role_slug / TEXT', constraint: 'UNIQUE', note: 'Código e nome da função' },
      { name: 'max_discount_percent', type: 'NUMERIC(5,2)', note: 'Teto de desconto no PDV' },
    ],
  },
  {
    name: 'user_roles',
    domain: 'Identidade & RBAC',
    purpose: 'Associação N:N permitindo que um colaborador acumule funções na loja.',
    rlsPolicySummary: 'Gerenciamento exclusivo pelo perfil admin.',
    keyConstraints: ['UNIQUE (user_id, role_id)'],
    columns: [
      { name: 'user_id', type: 'UUID', constraint: 'FK profiles', note: 'Colaborador' },
      { name: 'role_id', type: 'UUID', constraint: 'FK roles', note: 'Função atribuída' },
      { name: 'assigned_by', type: 'UUID', constraint: 'FK profiles', note: 'Admin que concedeu o acesso' },
    ],
  },
  {
    name: 'channels',
    domain: 'Governança',
    purpose: 'Canais comerciais ativos (PDV Loja, Site, WhatsApp, Marketplaces).',
    rlsPolicySummary: 'Leitura de canais ativos; gestão por admin e gerente.',
    keyConstraints: ['slug UNIQUE'],
    columns: [
      { name: 'id', type: 'UUID', constraint: 'PK', note: 'Identificador do canal' },
      { name: 'slug / name', type: 'TEXT', constraint: 'UNIQUE', note: 'Identificador e nome do canal' },
      { name: 'is_physical / is_active', type: 'BOOLEAN', note: 'Diferencia loja física de canais digitais' },
    ],
  },
  {
    name: 'integration_providers',
    domain: 'Governança',
    purpose: 'Registro de provedores conectados sem armazenar chaves secretas no cliente.',
    rlsPolicySummary: 'Acesso exclusivo a admin.',
    keyConstraints: ['provider_key UNIQUE'],
    columns: [
      { name: 'provider_key', type: 'TEXT', constraint: 'UNIQUE', note: 'Chave do provedor externo' },
      { name: 'category / is_enabled', type: 'TEXT / BOOL', note: 'pagamento, marketplace, mensageria, fiscal, frete' },
      { name: 'public_config', type: 'JSONB', note: 'Configurações não sensíveis' },
    ],
  },
  {
    name: 'app_settings',
    domain: 'Governança',
    purpose: 'Parâmetros globais configuráveis (validade padrão de reservas, prefixo de etiqueta, janela de devolução).',
    rlsPolicySummary: 'Leitura pela equipe; escrita por admin e gerente.',
    keyConstraints: ['key PRIMARY KEY'],
    columns: [
      { name: 'key', type: 'TEXT', constraint: 'PK', note: 'Nome do parâmetro' },
      { name: 'value', type: 'JSONB', constraint: 'NOT NULL', note: 'Valor tipado em JSONB' },
    ],
  },
  {
    name: 'audit_logs',
    domain: 'Governança',
    purpose: 'Trilha imutável (append-only) de alterações críticas de preço, estoque, vendas e permissões.',
    rlsPolicySummary: 'Leitura restrita a admin e gerente; proibido UPDATE/DELETE.',
    keyConstraints: ['Índice (entity_table, entity_id, created_at DESC)'],
    columns: [
      { name: 'actor_id / action', type: 'UUID / TEXT', note: 'Quem executou e qual ação' },
      { name: 'entity_table / entity_id', type: 'TEXT / UUID', note: 'Registro afetado' },
      { name: 'old_data / new_data', type: 'JSONB', note: 'Snapshot antes e depois' },
    ],
  },
];

export const BUSINESS_RULES: BusinessRuleSpec[] = [
  {
    code: 'RN-01',
    category: 'Acervo',
    title: 'Separação rigorosa Obra vs. Exemplar',
    enforcement: 'Modelo relacional (books 1:N book_copies)',
    description: 'Dados bibliográficos ficam em books; preço, estado de conservação, fotos, origem e localização física pertencem exclusivamente a cada exemplar em book_copies.',
  },
  {
    code: 'RN-02',
    category: 'Acervo',
    title: 'Código interno único por exemplar',
    enforcement: 'Sequência PostgreSQL + constraint UNIQUE',
    description: 'Cada exemplar físico recebe um internal_code exclusivo (ex.: SB-2026-000001) para impressão de etiqueta e leitura no caixa.',
  },
  {
    code: 'RN-03',
    category: 'Vendas',
    title: 'Proibição absoluta de venda duplicada',
    enforcement: 'Transação ACID (FOR UPDATE) + Índice único parcial',
    description: 'Um book_copy_id só pode existir em uma única linha ativa de sale_items. Tentativas simultâneas entre PDV e e-commerce falham de forma segura para a segunda transação.',
  },
  {
    code: 'RN-04',
    category: 'Estoque',
    title: 'Nenhuma alteração de estoque sem movimentação',
    enforcement: 'Serviço transacional + tabela append-only',
    description: 'Entradas, transferências de estante, reservas, vendas, devoluções e perdas gravam registro obrigatório em inventory_movements com usuário e motivo.',
  },
  {
    code: 'RN-05',
    category: 'Reservas',
    title: 'Validade obrigatória e liberação automática',
    enforcement: 'NOT NULL expires_at + índice único parcial',
    description: 'Reservas possuem prazo explícito (ex.: 48h). Após o vencimento, o exemplar volta a disponivel com registro de liberacao_reserva.',
  },
  {
    code: 'RN-06',
    category: 'Financeiro',
    title: 'Cálculos financeiros validados no servidor',
    enforcement: 'Backend Node.js + valores em centavos (BIGINT)',
    description: 'Subtotais, descontos e totais nunca confiam em valores enviados pelo navegador; são recalculados no backend respeitando o teto do perfil.',
  },
  {
    code: 'RN-07',
    category: 'Governança',
    title: 'Auditoria imutável de ações sensíveis',
    enforcement: 'Tabela audit_logs sem permissão de UPDATE/DELETE',
    description: 'Alteração de preço, cancelamento de venda, ajuste manual de inventário e mudança de permissões registram snapshot antes/depois.',
  },
];

export const RBAC_ROLES: RoleSpec[] = [
  {
    slug: 'admin',
    title: 'Administrador',
    scope: 'Direção / TI',
    discountCap: '100%',
    permissions: 'Acesso integral, gestão de usuários/papéis, configurações globais, integrações e leitura de audit_logs.',
  },
  {
    slug: 'gerente',
    title: 'Gerente',
    scope: 'Gestão de Loja',
    discountCap: '30%',
    permissions: 'Aprovar descontos acima do teto, cancelar vendas, gerenciar despesas, aprovar inventários e consultar auditoria.',
  },
  {
    slug: 'comprador',
    title: 'Comprador / Avaliador',
    scope: 'Aquisições',
    discountCap: '0%',
    permissions: 'Cadastrar fornecedores/vendedores, avaliar conservação de lotes, emitir propostas e registrar custos de entrada.',
  },
  {
    slug: 'estoquista',
    title: 'Estoquista',
    scope: 'Acervo & Logística',
    discountCap: '0%',
    permissions: 'Cadastrar obras/exemplares, fotografar, definir estante, imprimir etiquetas, movimentar estoque e fazer inventário.',
  },
  {
    slug: 'vendedor',
    title: 'Vendedor / Caixa',
    scope: 'PDV & Comercial',
    discountCap: '10%',
    permissions: 'Consultar disponibilidade, criar reservas, operar caixa/PDV, registrar pagamentos e atender clientes.',
  },
  {
    slug: 'marketing',
    title: 'Marketing',
    scope: 'Catálogo & Divulgação',
    discountCap: '0%',
    permissions: 'Curadoria editorial, fotos de vitrine e consulta a clientes com opt-in, sem acesso a custos ou financeiro.',
  },
];

export const RISKS_LIST: RiskSpec[] = [
  {
    title: 'Venda simultânea do mesmo exemplar entre loja física e site',
    impact: 'Alto',
    probability: 'Alta',
    mitigation: 'Trava pessimista na transação de venda + índice único parcial em sale_items(book_copy_id) WHERE is_active = TRUE.',
  },
  {
    title: 'Divergência entre localização cadastrada e prateleira real',
    impact: 'Alto',
    probability: 'Média',
    mitigation: 'Exigir location_id na disponibilização do exemplar e registrar transferências via inventory_movements.',
  },
  {
    title: 'Vazamento de custo de aquisição ou dados PIX de vendedores',
    impact: 'Alto',
    probability: 'Média',
    mitigation: 'RLS em 100% das tabelas + exposição pública restrita à view catalog_available_copies sem colunas financeiras.',
  },
  {
    title: 'Lentidão na catalogação individual de lotes grandes',
    impact: 'Alto',
    probability: 'Alta',
    mitigation: 'Preenchimento automático da obra por ISBN + reaproveitamento rápido de metadados bibliográficos entre exemplares.',
  },
  {
    title: 'Reservas vencidas travando exemplares procurados',
    impact: 'Médio',
    probability: 'Alta',
    mitigation: 'Campo expires_at obrigatório em reservations e liberação automática para disponivel após expiração.',
  },
];

export const BUSINESS_DECISIONS: BusinessDecisionQuestion[] = [
  {
    id: 'acquisition-modalities',
    number: '01',
    topic: 'Modalidades de Aquisição',
    question: 'O sebo compra livros diretamente, aceita consignação, recebe doações ou utiliza crédito/troca?',
    schemaImpact: 'Define fluxos financeiros de acerto com consignantes e regras de uso de store_credit_cents em customers.',
    options: [
      'Apenas compra direta e doação',
      'Compra, doação e troca (crédito em loja)',
      'Compra, consignação, doação e troca (todas)',
    ],
  },
  {
    id: 'existing-catalog',
    number: '02',
    topic: 'Catálogo Existente e Identificação',
    question: 'Os livros vendidos hoje digitalmente possuem base cadastrada para importação ou serão catalogados do zero?',
    schemaImpact: 'Define script de importação inicial, formato do internal_code e mapeamento de categorias.',
    options: [
      'Temos planilha / base em outro sistema para importar',
      'Começaremos a catalogação individualizada do zero',
      'Base parcial (apenas títulos sem código individual)',
    ],
  },
  {
    id: 'physical-hardware',
    number: '03',
    topic: 'Equipamentos da Loja Física',
    question: 'A operação física utilizará leitor de código de barras e impressora térmica de etiquetas?',
    schemaImpact: 'Define layout de impressão (Code128/QR) no módulo Acervo e atalhos de leitura contínua no PDV.',
    options: [
      'Sim, leitor de código de barras e impressora térmica',
      'Apenas leitor de código de barras inicialmente',
      'Operação manual por código interno / busca no início',
    ],
  },
  {
    id: 'team-structure',
    number: '04',
    topic: 'Tamanho da Equipe e Acúmulo de Papéis',
    question: 'Quantas pessoas operarão a plataforma e haverá acúmulo de funções entre compra, estoque e caixa?',
    schemaImpact: 'Valida o modelo user_roles (N:N) permitindo múltiplos papéis sem perder auditoria individual.',
    options: [
      'Equipe enxuta (1 a 3 pessoas acumulando funções)',
      'Equipe média (4 a 8 pessoas com papéis separados)',
      'Equipe maior (mais de 8 operadores / turnos)',
    ],
  },
];

export const PROJECT_MILESTONES: ProjectMilestone[] = [
  { id: 'm1', stage: 'Etapa 1', label: 'Definir nome e identidade provisória', completedByFoundation: true },
  { id: 'm2', stage: 'Etapa 1', label: 'Definir arquitetura, estrutura de diretórios e documentação técnica', completedByFoundation: true },
  { id: 'm3', stage: 'Etapa 1', label: 'Criar repositório GitHub oficial e conectar ao AI Studio', completedByFoundation: false },
  { id: 'm4', stage: 'Etapa 1', label: 'Criar projeto Supabase de Desenvolvimento e configurar variáveis (.env)', completedByFoundation: false },
  { id: 'm5', stage: 'Etapa 2', label: 'Revisar e aprovar o modelo de dados (23 tabelas + decisões de negócio)', completedByFoundation: false },
  { id: 'm6', stage: 'Etapa 2', label: 'Aplicar migrações iniciais (0001_initial_schema.sql e 0002_rls_policies.sql)', completedByFoundation: false },
  { id: 'm7', stage: 'Etapa 3', label: 'Implementar autenticação Supabase Auth, gestão de perfis e testes de RLS', completedByFoundation: false },
  { id: 'm8', stage: 'Etapa 4', label: 'Construir shell navegável da interface principal (Admin, Operação e Comercial)', completedByFoundation: false },
  { id: 'm9', stage: 'Etapa 5', label: 'Implementar primeiro módulo funcional: Acervo (obras, exemplares e fotos)', completedByFoundation: false },
  { id: 'm10', stage: 'Etapa 5', label: 'Validar persistência real de ponta a ponta no Supabase', completedByFoundation: false },
];
