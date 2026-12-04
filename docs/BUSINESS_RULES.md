# Regras de Negócio Fundamentais — Sebo Omnichannel

Todas as regras abaixo devem ser garantidas **no servidor e no banco de dados** (constraints, triggers e funções transacionais), nunca dependendo exclusivamente de validações no navegador.

## 1. Acervo e Exemplares

- **RN-01 — Unicidade do exemplar físico:** Todo exemplar (`book_copies`) possui código interno único (`internal_code`) gerado de forma determinística e sequencial, usado na etiqueta física e no leitor de código de barras.
- **RN-02 — Separação Obra vs. Exemplar:** Alterar dados bibliográficos em `books` (ex.: correção de autor ou ano) reflete em todos os exemplares associados; alterar preço, conservação, fotos ou localização afeta **apenas** o `book_copy` específico.
- **RN-03 — Precificação obrigatória para disponibilização:** Um exemplar não pode passar para o status `disponivel` se `sale_price_cents <= 0` ou sem estado de conservação definido (`condition_grade`).

## 2. Estoque e Rastreabilidade

- **RN-04 — Nenhuma mutação de estoque sem rastro:** Toda criação, transferência de estante, reserva, venda, devolução, extravio ou descarte de um exemplar **deve** registrar uma linha correspondente em `inventory_movements` com usuário responsável (`actor_id`), motivo e referência (`acquisition_id`, `sale_id`, `reservation_id`).
- **RN-05 — Bloqueio de venda duplicada (Concorrência Omnichannel):**
  - Um exemplar só pode ser vendido se seu status atual for `disponivel` ou `reservado` (para o mesmo cliente da reserva ativa).
  - Na finalização de venda (PDV ou pedido digital), o backend executa transação atômica com `SELECT ... FOR UPDATE` sobre `book_copies`, valida o status, atualiza para `vendido` e insere em `sale_items` protegido por índice único parcial (`WHERE is_active = true`).
  - Tentativa simultânea de compra no balcão e no site resulta em sucesso para a primeira transação confirmada e erro explícito de indisponibilidade para a segunda.

## 3. Reservas e Validade

- **RN-06 — Prazo de validade obrigatório:** Toda reserva (`reservations`) exige `expires_at` calculado a partir de `app_settings` (ex.: 24h ou 48h).
- **RN-07 — Liberação automática:** Reservas vencidas não podem bloquear indefinidamente o exemplar. Um processo agendado (ou verificação transacional antes da venda/listagem) marca reservas expiradas como `expirada`, retorna o exemplar para `disponivel` e grava um registro em `inventory_movements`.

## 4. Aquisições (Compra, Consignação, Doação, Troca)

- **RN-08 — Entrada vinculada à origem:** Nenhum lote entra no estoque sem passar por `acquisitions` com modalidade definida (`compra`, `consignacao`, `doacao`, `troca`) e vínculo com `supplier_id` (exceto inventário inicial auditado).
- **RN-09 — Consignação rastreável:** Exemplares em consignação devem manter `origin_type = 'consignacao'` e `acquisition_item_id` para permitir acerto financeiro com o consignante após a venda efetiva.
- **RN-10 — Conferência antes da publicação:** Itens recebidos entram inicialmente como `em_avaliacao` ou geram `book_copies` somente após aprovação da avaliação e definição de preço e localização.

## 5. Vendas, Devoluções e Financeiro

- **RN-11 — Cálculos financeiros no servidor:** Subtotais, descontos permitidos por perfil, totais de venda e troco/parcelamento são recalculados no servidor a partir dos preços vigentes em `book_copies` e das regras de desconto do perfil.
- **RN-12 — Cancelamento e devolução:** Cancelar uma venda ou registrar devolução não apaga `sales` nem `sale_items`: cria evento de estorno em `payments`, muda o status da venda/item, retorna o exemplar para `devolvido` (ou `em_avaliacao` para nova triagem de conservação) e registra movimentação de estoque e log de auditoria.
- **RN-13 — Limite de desconto por função:** Vendedores possuem teto configurável de desconto (ex.: até 10%); descontos superiores ou alterações retroativas exigem perfil `gerente` ou `admin`.

## 6. Auditoria

- **RN-14 — Operações sensíveis auditadas:** Alteração de preço de exemplar já publicado, cancelamento de venda, ajuste manual de inventário, alteração de função de usuário e exportação de dados financeiros gravam snapshot antes/depois em `audit_logs`.
