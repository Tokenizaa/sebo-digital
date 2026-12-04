# Sebo Omnichannel — Plataforma de Gestão

Plataforma modular omnichannel para operação integrada de um sebo especializado em livros usados (operação digital existente + futura loja física).

## Stack Principal

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, Express, TypeScript
- **Infraestrutura de Dados:** Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **Versionamento:** GitHub (fonte oficial de código)

> **Nota de estágio atual (Etapa 1 — Fundação Técnica):** Este repositório contém a especificação arquitetural, modelagem de dados, migrações iniciais SQL, regras de negócio, estratégia de autenticação/RLS e o portal interativo de arquitetura. Nenhuma credencial externa foi inventada e os módulos operacionais serão implementados sequencialmente após validação do modelo de dados e conexão ao projeto Supabase.

## Documentação Técnica

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Análise arquitetural, monólito modular, três interfaces operacionais e fluxo AI Studio / GitHub / Supabase.
- [`docs/DATABASE.md`](docs/DATABASE.md) — Modelo entidade-relacionamento completo, separação Obra (`books`) vs. Exemplar (`book_copies`), dicionário de dados e integridade transacional.
- [`docs/BUSINESS_RULES.md`](docs/BUSINESS_RULES.md) — Regras de negócio críticas (aquisição, exemplar único, movimentação rastreável, venda atômica, reservas e auditoria).
- [`docs/AUTH_AND_RLS.md`](docs/AUTH_AND_RLS.md) — Estratégia de autenticação Supabase Auth, matriz RBAC (6 perfis) e políticas de Row Level Security.
- [`docs/MIGRATIONS_AND_STANDARDS.md`](docs/MIGRATIONS_AND_STANDARDS.md) — Estratégia de migrações Supabase, ambientes (Dev/Homolog/Prod), padrões de código e testes.
- [`docs/RISKS_AND_DECISIONS.md`](docs/RISKS_AND_DECISIONS.md) — Riscos técnicos/operacionais e as 4 decisões de negócio pendentes antes da implementação funcional.
- [`docs/MODULES.md`](docs/MODULES.md) — Escopo dos módulos integrados sobre o núcleo compartilhado.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Plano em 8 etapas com entregas verificáveis.

## Estrutura de Diretórios

```text
sebo-platform/
├── docs/                   # Documentação técnica e decisões de arquitetura
├── supabase/
│   ├── migrations/         # Migrações SQL versionadas (DDL + RLS + funções atômicas)
│   ├── seed.sql            # Dados iniciais de referência (perfis, categorias, canais)
│   └── config.toml         # Configuração base para Supabase CLI local
├── server/                 # Backend Node.js/TypeScript (regras transacionais e integrações)
│   ├── middleware/         # Validação JWT Supabase, RBAC e tratamento de erros
│   ├── routes/             # Endpoints REST por domínio
│   ├── services/           # Regras de negócio e transações server-side
│   └── integrations/       # Gateways futuros (pagamentos, fiscal, WhatsApp, marketplaces)
├── src/
│   ├── components/         # Componentes visuais reutilizáveis e layout shell
│   ├── modules/            # Módulos funcionais (dashboard, catalog, acquisitions, etc.)
│   ├── lib/                # Cliente Supabase (sem chaves secretas) e utilitários
│   ├── hooks/              # Hooks compartilhados
│   ├── services/           # Clientes HTTP para API backend e consultas seguras
│   └── types/              # Contratos TypeScript compartilhados com o banco
├── tests/                  # Estrutura para testes unitários, integração e RLS
├── .env.example            # Variáveis de ambiente necessárias (sem segredos)
└── README.md
```

## Configuração Inicial (Quando o projeto Supabase estiver criado)

1. Copie `.env.example` para `.env` (ou configure os segredos no ambiente).
2. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com as chaves públicas do projeto Supabase de **Desenvolvimento**.
3. Preencha `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` exclusivamente no ambiente do servidor.
4. Execute `npm install` e `npm run dev` para abrir o portal de arquitetura na porta `3000`.
