# Estratégia de Testes (`tests/`)

Suíte planejada para acompanhar os módulos funcionais:

- `unit/` — Regras puras (precificação, limites de desconto por papel, validação de transição de status).
- `integration/` — Concorrência no fechamento de venda de exemplar único (`book_copy_id`), criação de movimentações e estornos.
- `rls/` — Verificação automatizada de políticas RLS por perfil (`anon`, `cliente`, `vendedor`, `estoquista`, `comprador`, `gerente`, `admin`).
