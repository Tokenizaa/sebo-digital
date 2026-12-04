# Módulos Integrados da Plataforma

A plataforma é estruturada como um único sistema modular compartilhando o mesmo núcleo de dados PostgreSQL/Supabase:

1. **`dashboard`** — Visão executiva e operacional diária (indicadores de acervo disponível, aquisições recentes, reservas a vencer e resumo de vendas).
2. **`catalog` (Acervo — Primeiro módulo funcional na Etapa 5)** — Gestão de obras bibliográficas (`books`), cadastro individualizado de exemplares (`book_copies`), busca por ISBN, estado de conservação, fotografias no Supabase Storage, precificação, código interno, impressão de etiquetas e localização física.
3. **`acquisitions` (Aquisições)** — Fluxo de entrada de lotes/livros por compra, consignação, doação ou troca, avaliação de conservação, geração de proposta e conversão aprovada em exemplares no estoque.
4. **`inventory` (Estoque e Localização)** — Mapa de estantes/prateleiras (`locations`), movimentações rastreáveis (`inventory_movements`), transferências de endereço, controle de reservas e inventário rotativo.
5. **`sales` (Vendas e PDV)** — Frente de caixa responsiva (leitura de código interno/ISBN, carrinho, formas de pagamento, baixa transacional de estoque, devoluções/cancelamentos e histórico).
6. **`customers` (Clientes e Fornecedores)** — Base unificada de compradores, vendedores/doadores/consignantes, histórico de reservas, pedidos e preferências.
7. **`finance` (Financeiro)** — Controle de pagamentos recebidos, pagamentos a fornecedores de livros, despesas operacionais e margem realizada por exemplar vendido.
8. **`marketing` (Expansão e Canais)** — Curadoria de catálogo online, sincronização com canais digitais (e-commerce próprio, WhatsApp, marketplaces) e campanhas opt-in.
