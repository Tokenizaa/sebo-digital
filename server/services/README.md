# Serviços de Negócio (`server/services/`)

Camada reservada para regras transacionais executadas exclusivamente no servidor a partir da Etapa 3:

- `catalogService.ts` — Normalização de obras por ISBN e emissão sequencial de exemplares (`book_copies`).
- `acquisitionService.ts` — Avaliação de lotes e conversão atômica em exemplares com registro em `inventory_movements`.
- `inventoryService.ts` — Transferência de estante, expiração automática de reservas e inventário rotativo.
- `salesService.ts` — Fechamento transacional de vendas PDV/online com trava contra venda duplicada e cálculo de margem/desconto.
- `auditService.ts` — Registro obrigatório de trilha antes/depois em `audit_logs`.
