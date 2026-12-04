# Estratégia de Migrações Supabase, Padrões e Testes

## 1. Estratégia de Migrações Supabase

Toda alteração estrutural no PostgreSQL (tabelas, índices, enums, funções RPC, triggers e políticas RLS) deve ser versionada como arquivo SQL sequencial em `supabase/migrations/`.

### Fluxo entre Ambientes

| Ambiente | Origem das Alterações | Política de Dados | Promoção |
| --- | --- | --- | --- |
| **Desenvolvimento** | Alterações locais + Supabase CLI (`supabase migration new`) | Dados fictícios (`seed.sql`) | Pull Request revisado no GitHub |
| **Homologação** | Merge na branch de homologação (CI/CD aplica migrações) | Dados simulados anonimizados | Validação funcional com equipe |
| **Produção** | Apenas migrações já validadas em homologação | Dados reais da operação | Janela controlada + backup prévio |

### Regras de Migração Segura

1. Nunca editar manualmente tabelas diretamente no painel web de Produção sem gerar a migração correspondente no GitHub.
2. Nunca alterar arquivos de migração já aplicados em Homologação/Produção — toda correção gera uma nova migração incremental (`0003_...sql`).
3. Toda nova tabela criada deve incluir `ENABLE ROW LEVEL SECURITY` e políticas no mesmo PR.
4. Testar rotinas de backup e restauração periodicamente no ambiente de homologação antes de releases maiores.

---

## 2. Padrões de Desenvolvimento

### Código e Tipagem
- **TypeScript estrito** no frontend (`src/`) e no backend (`server/`).
- **Contratos compartilhados:** Enums e interfaces de domínio centralizados em `src/types/domain.ts`, espelhando fielmente os tipos do PostgreSQL (e futuramente gerados automaticamente via `supabase gen types typescript`).
- **Valores monetários:** Sempre manipulados em centavos (`integer`) no backend/banco e formatados para `BRL` apenas na camada de apresentação.
- **Separação de camadas:**
  - `routes/` recebe HTTP, valida entrada e autentica;
  - `services/` executa regras de negócio e transações;
  - `integrations/` encapsula provedores externos atrás de interfaces.

### Responsividade e UX Operacional
- Todo módulo operacional deve suportar uso em **desktop** (catalogação em lote), **tablet** (balcão/PDV) e **smartphone** (consulta de prateleira e inventário rápido).
- Estados obrigatórios em toda tela com dados: carregamento, lista vazia com ação clara, erro tratável e confirmação explícita em ações destrutivas/financeiras.

---

## 3. Estratégia de Testes

Quando os módulos funcionais começarem a ser implementados (a partir da Etapa 3/5):

1. **Testes Unitários (Regras de Negócio):**
   - Cálculo de totais, aplicação de teto de desconto por perfil, cálculo de validade de reservas e validação de transições de status de exemplar (`disponivel -> reservado -> vendido -> devolvido`).
2. **Testes de Integração e Concorrência (Banco + Backend):**
   - Simulação de duas requisições simultâneas tentando vender o mesmo `book_copy_id` (garantir que apenas 1 venda seja confirmada e a outra receba conflito `409`).
   - Verificação de criação automática de `inventory_movements` em entradas, vendas e cancelamentos.
3. **Testes de Segurança / RLS:**
   - Garantir que usuário anônimo não leia `acquisition_cost_cents`, `suppliers`, `expenses` nem `audit_logs`.
   - Garantir que `vendedor` não consiga alterar permissões de usuários nem apagar logs de auditoria.
4. **Verificação Contínua:**
   - `npm run lint` (checagem estática TypeScript) e `npm run build` obrigatórios antes de cada merge.
