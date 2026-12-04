# Arquitetura da Plataforma — Sebo Omnichannel

## 1. Análise da Arquitetura Proposta

A escolha por um **monólito modular** sobre **React + TypeScript (frontend)**, **Node.js + Express + TypeScript (backend)** e **Supabase (PostgreSQL, Auth, Storage, RLS)** é tecnicamente a mais adequada para uma operação de livraria/sebo omnichannel pelos seguintes motivos:

1. **Consistência transacional única:** Venda no PDV físico, pedido digital, reserva de exemplar e entrada por aquisição compartilham exatamente o mesmo estoque físico unitário (`book_copies`). Em um monólito modular com PostgreSQL único, transações ACID e bloqueios pessimistas (`SELECT ... FOR UPDATE`) impedem a venda dupla de um exemplar sem necessidade de sagas distribuídas.
2. **Baixa sobrecarga operacional:** Não há justificativa de escala para microsserviços ou filas distribuídas na fase inicial. Fronteiras claras entre módulos internos permitem extrair integrações pesadas no futuro (ex.: sincronização de marketplaces) sem reescrever o núcleo.
3. **Três experiências operacionais sobre o mesmo núcleo de dados:**
   - **Administração (Direção e Gerência):** Dashboard executivo, financeiro, auditoria, usuários, margens de aquisição e configurações.
   - **Operação (Funcionários):** Catalogação rápida, avaliação de lotes/aquisições, endereçamento físico em estantes, inventário e PDV (desktop, tablet no balcão, celular no corredor).
   - **Comercial (Clientes):** Consulta de catálogo, disponibilidade real por exemplar (estado de conservação e fotos reais do exemplar), reserva e pedidos digitais.

## 2. Topologia e Fluxo de Responsabilidades

```text
[ Navegador / Tablet PDV / Mobile Estoque ]
        │
        ├── Leituras autenticadas e Storage (via RLS com ANON_KEY)
        │   └──> [ Supabase Auth / PostgREST / Storage ]
        │
        └── Operações transacionais e financeiras críticas (Bearer JWT)
            └──> [ Backend Node.js / Express (/api/*) ]
                    ├── Validação de schema + Verificação JWT + RBAC
                    ├── Regras de negócio centralizadas (services/)
                    └──> [ PostgreSQL RPC / Transações ACID (Supabase) ]
```

### Divisão Clara entre Cliente, Backend e Banco

- **Frontend (`src/`):** Renderização responsiva, formulários validados, estado de interface e leitura controlada via RLS. **Nunca** calcula preços finais de fechamento de pedido sem validação no servidor, **nunca** armazena segredos e **nunca** altera status de estoque diretamente sem passar por serviço transacional.
- **Backend (`server/`):** Orquestra operações multi-etapas e regras críticas (fechamento de venda PDV, conversão de aquisição em exemplares, estorno/devolução, expiração de reservas, webhooks de pagamento, emissão fiscal futura e integração com marketplaces).
- **Supabase (`supabase/`):** Fonte oficial de verdade para dados relacionais, integridade referencial, políticas RLS, autenticação (Supabase Auth) e armazenamento de imagens reais dos exemplares (Supabase Storage).

## 3. Fluxo de Desenvolvimento e Governança

1. **AI Studio:** Ambiente assistido de construção, refatoração e validação visual.
2. **GitHub:** Fonte oficial única do código-fonte, revisões via Pull Request e histórico de migrações.
3. **Supabase (3 ambientes):**
   - `Desenvolvimento`: Construção, testes de migração e dados fictícios.
   - `Homologação`: Validação com equipe da loja e dados simulados próximos da operação real.
   - `Produção`: Operação real da loja física e digital, sem testes manuais experimentais.

## 4. Estrutura de Diretórios Definida

```text
sebo-platform/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── AUTH_AND_RLS.md
│   ├── BUSINESS_RULES.md
│   ├── DATABASE.md
│   ├── MIGRATIONS_AND_STANDARDS.md
│   ├── MODULES.md
│   ├── RISKS_AND_DECISIONS.md
│   └── ROADMAP.md
├── supabase/
│   ├── config.toml
│   ├── seed.sql
│   └── migrations/
│       ├── 0001_initial_schema.sql
│       └── 0002_rls_policies.sql
├── server/
│   ├── index.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   └── errorHandler.ts
│   ├── routes/
│   │   └── health.ts
│   ├── services/
│   │   └── README.md
│   └── integrations/
│       └── README.md
├── src/
│   ├── components/
│   │   └── layout/
│   ├── hooks/
│   ├── lib/
│   │   └── supabase.ts
│   ├── modules/
│   │   ├── dashboard/
│   │   ├── catalog/
│   │   ├── acquisitions/
│   │   ├── inventory/
│   │   ├── sales/
│   │   ├── customers/
│   │   ├── finance/
│   │   └── marketing/
│   ├── services/
│   ├── types/
│   │   └── domain.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tests/
│   └── README.md
├── .env.example
├── package.json
└── README.md
```
