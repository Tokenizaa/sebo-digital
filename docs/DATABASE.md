# Modelo de Dados — Sebo Omnichannel

## 1. Princípio Fundamental: Obra Bibliográfica vs. Exemplar Físico

Em uma livraria de livros novos, o SKU costuma representar apenas o título/ISBN. Em um **sebo de livros usados**, dois exemplares do mesmo ISBN podem ter estados de conservação diferentes, dedicatórias, anotações, edições ou tiragens distintas, fotos reais próprias, custos de aquisição diferentes e preços de venda diferentes.

Por isso, o núcleo do acervo é estritamente dividido em duas entidades:

- **`books` (Obra Bibliográfica / Edição):** Título, subtítulo, autor(es), editora, ano de publicação, edição, idioma, número de páginas, ISBN-10/ISBN-13 e categoria principal.
- **`book_copies` (Exemplar Físico Único):** Cada unidade física no acervo, vinculada a uma `book`, com:
  - `internal_code` (código interno único/etiqueta, ex.: `SB-2026-000142`),
  - `condition_grade` (`novo_lacrado`, `otimo`, `bom`, `regular`, `avariado`),
  - `condition_notes` (marcas de uso, grifos, assinatura, oxidação),
  - `origin_type` (`compra`, `consignacao`, `doacao`, `troca`, `acervo_inicial`),
  - `acquisition_cost_cents`, `sale_price_cents`, `minimum_price_cents`,
  - `location_id` (estante/prateleira/caixa),
  - `photos` (URLs/paths no Supabase Storage em `book_copy_photos`),
  - `status` (`em_avaliacao`, `disponivel`, `reservado`, `vendido`, `devolvido`, `extraviado`, `descartado`).

---

## 2. Mapa Completo de Entidades

### A. Identidade, Perfis e Permissões
- `profiles`: Espelho operacional de `auth.users` (`id`, `full_name`, `email`, `phone`, `active`, `created_at`).
- `roles`: Catálogo de funções (`admin`, `gerente`, `comprador`, `estoquista`, `vendedor`, `marketing`).
- `user_roles`: Associação N:N entre `profiles` e `roles` com escopo opcional e atribuição auditada.

### B. Pessoas e Parceiros Comerciais
- `customers`: Clientes da loja física e digital (`full_name`, `document_number`, `email`, `phone`, `whatsapp`, `notes`, `accepts_marketing`).
- `suppliers`: Pessoas físicas ou jurídicas que vendem, doam ou consignam livros ao sebo (`name`, `supplier_type`, `document_number`, `phone`, `email`, `pix_key`, `notes`).

### C. Acervo e Localização Física
- `categories`: Categorias e gêneros hierárquicos (`id`, `parent_id`, `name`, `slug`).
- `locations`: Endereçamento físico (`code`, `zone`, `shelf`, `level`, `description`, `is_active`). Ex.: `A-03-P2` (Sala A, Estante 03, Prateleira 2).
- `books`: Cadastro bibliográfico normalizado.
- `book_copies`: Exemplares físicos individualizados (unidade comercializável).
- `book_copy_photos`: Fotos reais de cada exemplar físico (capa, lombada, miolo, avarias).

### D. Aquisição e Estoque Rastreável
- `acquisitions`: Processo/lote de entrada (`acquisition_number`, `supplier_id`, `modality`, `status`, `evaluated_by`, `total_offered_cents`, `total_paid_cents`, `notes`, `completed_at`).
- `acquisition_items`: Livros avaliados dentro de uma aquisição (`acquisition_id`, `book_id`, `book_copy_id`, `condition_grade`, `offered_cost_cents`, `suggested_sale_price_cents`, `accepted`).
- `inventory_movements`: Razão imutável de toda alteração de estado/localização de um exemplar (`book_copy_id`, `movement_type`, `previous_status`, `new_status`, `from_location_id`, `to_location_id`, `reference_type`, `reference_id`, `actor_id`, `reason`, `created_at`).
- `reservations`: Reservas temporárias com prazo de expiração (`book_copy_id`, `customer_id`, `channel_id`, `status`, `expires_at`, `created_by`, `released_at`).

### E. Operação Comercial, Pedidos e Financeiro
- `channels`: Canais de venda (`pdv_loja`, `ecommerce_proprio`, `whatsapp`, `estante_virtual`, `mercado_livre`, `amazon`).
- `sales`: Vendas presenciais (PDV) ou consolidadas (`sale_number`, `channel_id`, `customer_id`, `seller_id`, `status`, `subtotal_cents`, `discount_cents`, `total_cents`, `sold_at`).
- `sale_items`: Exemplares vendidos (`sale_id`, `book_copy_id` com `UNIQUE` parcial para vendas ativas, `unit_price_cents`, `discount_cents`, `final_price_cents`).
- `orders`: Pedidos digitais antes/durante expedição (`order_number`, `channel_id`, `customer_id`, `sale_id`, `status`, `shipping_method`, `shipping_cost_cents`, `tracking_code`, `expires_at`).
- `payments`: Registros financeiros de entrada/estorno (`sale_id`, `order_id`, `payment_method`, `status`, `amount_cents`, `installments`, `provider_reference`, `paid_at`).
- `expenses`: Despesas operacionais e pagamentos de aquisições (`category`, `description`, `supplier_id`, `acquisition_id`, `amount_cents`, `due_date`, `paid_at`, `status`).

### F. Governança, Integrações e Auditoria
- `integration_providers`: Registro de integrações configuradas (gateways, marketplaces, WhatsApp, fiscal) sem armazenar segredos em texto puro no cliente.
- `app_settings`: Parâmetros operacionais (prazo padrão de reserva em horas, prefixo de código interno, política de devolução).
- `audit_logs`: Trilha imutável de ações sensíveis (`actor_id`, `action`, `entity_table`, `entity_id`, `old_data`, `new_data`, `ip_address`, `created_at`).

---

## 3. Relacionamentos Principais

- `categories (1) ── (N) books`
- `books (1) ── (N) book_copies`
- `locations (1) ── (N) book_copies`
- `book_copies (1) ── (N) book_copy_photos`
- `suppliers (1) ── (N) acquisitions`
- `acquisitions (1) ── (N) acquisition_items ── (0..1) book_copies`
- `book_copies (1) ── (N) inventory_movements`
- `book_copies (1) ── (N) reservations` (no máximo 1 `ativa` por exemplar)
- `sales (1) ── (N) sale_items ── (1) book_copies` (no máximo 1 venda `concluida` ativa por exemplar)
- `orders (0..1) ── (1) sales`
- `sales (1) ── (N) payments`

## 4. Convenções de Modelagem no PostgreSQL

- **Chaves primárias:** `UUID` (`gen_random_uuid()`).
- **Valores monetários:** Inteiros em centavos (`BIGINT` ou `INTEGER` `*_cents`) para eliminar erros de ponto flutuante.
- **Datas e horários:** `TIMESTAMPTZ` em UTC.
- **Imutabilidade:** `inventory_movements` e `audit_logs` são *append-only* (sem `UPDATE`/`DELETE` via API).
