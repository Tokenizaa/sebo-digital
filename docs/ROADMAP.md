# Roadmap em 8 Etapas — Sebo Omnichannel

1. **Etapa 1 — Preparação do projeto *(Em andamento — Fundação Técnica)***
   - Definição arquitetural, estrutura de diretórios, documentação técnica, variáveis de ambiente e preparação para conexão com GitHub e projeto Supabase de Desenvolvimento.
2. **Etapa 2 — Modelagem do banco de dados**
   - Revisão e validação das tabelas core e complementares, criação do projeto Supabase e aplicação das migrações SQL versionadas (`0001_initial_schema.sql`, `0002_rls_policies.sql`) + `seed.sql`.
3. **Etapa 3 — Segurança e autenticação**
   - Fluxo de login/logout via Supabase Auth, criação de usuários internos, atribuição de papéis (`roles`), validação de políticas RLS e trilha de auditoria ativa.
4. **Etapa 4 — Interface principal**
   - Navegação responsiva adaptada a Administração, Operação e Comercial, estados de carregamento/erro/vazio e componentes base.
5. **Etapa 5 — Primeiro módulo funcional: Acervo**
   - Cadastro de obra (`books`) e exemplar físico (`book_copies`), leitura/busca por ISBN, upload de fotos no Supabase Storage, código interno, etiqueta, preço e localização física com persistência real.
6. **Etapa 6 — Aquisição e estoque**
   - Entrada por compra/consignação/doação, proposta de avaliação, geração em lote de exemplares, movimentações rastreáveis e conferência de inventário.
7. **Etapa 7 — Vendas e operação física**
   - PDV integrado, baixa transacional de exemplar único, reservas com validade, pagamentos, devoluções e histórico de vendas.
8. **Etapa 8 — Expansão omnichannel**
   - Portal comercial para clientes, financeiro completo, integrações externas (WhatsApp, pagamentos, fiscal, marketplaces) e recursos de BI.
