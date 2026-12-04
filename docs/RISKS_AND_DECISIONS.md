# Riscos Técnicos, Operacionais e Decisões Pendentes

## 1. Matriz de Riscos Identificados

| Risco | Impacto | Probabilidade | Mitigação Arquitetural |
| --- | --- | --- | --- |
| **Venda duplicada (loja física + canal digital)** | Alto (ruptura com cliente, estorno e perda de confiança) | Alta em operação omnichannel | Status único por exemplar em `book_copies`, trava transacional `SELECT ... FOR UPDATE` no fechamento da venda e índice único parcial em `sale_items`. |
| **Divergência entre estoque físico e sistema** | Alto (livro listado não encontrado na estante) | Média | Exigir `location_id` na catalogação, proibir ajuste sem `inventory_movements` e prever módulo de inventário rotativo por estante/leitor. |
| **Exposição de custo de aquisição ou dados de fornecedores** | Médio/Alto (vazamento comercial e LGPD) | Média se RLS mal configurada | Separação estrita via RLS entre visão pública do catálogo e tabelas internas (`acquisitions`, `suppliers`, `acquisition_cost_cents`). |
| **Travamento de acervo por reservas abandonadas** | Médio (perda de vendas) | Alta | Campo `expires_at` obrigatório em `reservations` e rotina automática de liberação para `disponivel`. |
| **Gargalo no cadastro inicial (tempo por livro usado)** | Alto (custo operacional da equipe) | Alta | Suporte futuro a leitura de ISBN (auto-preenchimento da obra em `books`) + duplicação rápida de dados bibliográficos para focar o operador só em estado, foto, preço e prateleira. |
| **Perda de conexão na loja física durante uso do PDV** | Médio (fila no caixa) | Baixa/Média | Mensagens claras de falha sem perda do carrinho local em memória e verificação idempotente antes de reenviar pagamento/venda. |

---

## 2. Decisões de Negócio Pendentes (Pré-requisitos para Etapa 2/5)

Antes de iniciar a implementação das telas operacionais e ajustar detalhes finais do schema, é importante confirmar estas **4 decisões operacionais**:

1. **Modalidades de Aquisição:**
   - O sebo trabalha com **compra direta**, **consignação**, **doação**, **troca (crédito em loja)** ou todas?
   - *Impacto no banco:* Define regras de acerto financeiro com consignantes e emissão de vale-troca em `customers` / `acquisitions`.
2. **Acervo Atual e Identificação:**
   - Os livros já vendidos digitalmente possuem catálogo existente (planilha, Estante Virtual, Bling, outro ERP) para importação inicial? Já possuem código interno ou etiqueta?
   - *Impacto no banco:* Define estratégia de carga inicial (`import_batch_id`), formato do `internal_code` e mapeamento de categorias.
3. **Equipamentos da Loja Física:**
   - O caixa contará com **leitor de código de barras** (USB/Bluetooth) e **impressora térmica de etiquetas** (ex.: Elgin, Zebra, Argox)? Haverá máquina de cartão integrada ou registro manual de TEF/POS?
   - *Impacto técnico:* Define padrão de etiqueta (Code128/QR Code) e atalhos de teclado/leitor no PDV e na entrada de estoque.
4. **Tamanho da Equipe e Responsabilidades:**
   - Quantas pessoas operarão o sistema no dia a dia e haverá acúmulo de funções (ex.: mesma pessoa avalia compra e opera caixa)?
   - *Impacto em RBAC:* Permite atribuir múltiplos papéis (`user_roles`) a um mesmo colaborador sem simplificar demais as trilhas de auditoria.

---

## 3. Pré-requisitos de Infraestrutura (Etapa 1)

Como definimos começar **do zero**, os próximos passos práticos de preparação externa são:

1. Criar o repositório oficial no **GitHub** e conectar este projeto.
2. Criar o projeto **Supabase (Desenvolvimento)** e obter a URL e chaves (`ANON_KEY` e `SERVICE_ROLE_KEY`).
3. Preencher as variáveis no ambiente seguro (sem commitar segredos) e executar as migrações iniciais `0001_initial_schema.sql` e `0002_rls_policies.sql`.
