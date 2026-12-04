# Estratégia de Autenticação, Autorização (RBAC) e RLS

## 1. Autenticação (Supabase Auth)

- **Mecanismo único:** Supabase Auth (e-mail/senha para equipe interna e clientes no portal comercial; suporte opcional futuro a Magic Link/OAuth para clientes).
- **Gestão de sessão:** Tokens JWT emitidos pelo Supabase Auth. O frontend utiliza exclusivamente `VITE_SUPABASE_ANON_KEY`.
- **Validação no Backend Node.js:** Toda rota privada em `/api/*` exige header `Authorization: Bearer <access_token>`, valida o JWT do Supabase e resolve o perfil e as roles ativas do usuário no banco antes de executar qualquer regra de negócio.
- **Proibição absoluta:** `SUPABASE_SERVICE_ROLE_KEY` jamais pode ser enviada ao navegador ou prefixada com `VITE_`. Seu uso é restrito ao servidor backend para operações administrativas e transações protegidas.

## 2. Perfis de Acesso (RBAC)

| Perfil (`role.slug`) | Escopo Principal | Permissões Críticas |
| --- | --- | --- |
| `admin` | Direção / TI | Acesso total, gestão de usuários, permissões, configurações e auditoria. |
| `gerente` | Gestão da loja | Aprovar descontos acima do teto, cancelar vendas, gerenciar despesas, aprovar inventário e relatórios financeiros. |
| `comprador` | Avaliação e entrada | Cadastrar fornecedores, criar/avaliar aquisições, propor compra e registrar custos de aquisição. |
| `estoquista` | Acervo e logística | Cadastrar obras/exemplares, definir localização, fotografar, imprimir etiquetas, movimentar estoque e fazer inventário. |
| `vendedor` | PDV e atendimento | Consultar estoque, criar reservas, operar caixa/PDV, registrar pagamentos e atendimento comercial. |
| `marketing` | Divulgação e catálogo | Editar descrições públicas, curadoria de vitrine, campanhas e consulta a clientes opt-in (sem alterar financeiro/estoque). |
| *Cliente autenticado* | Portal comercial | Consultar apenas catálogo público (`disponivel`), gerenciar próprias reservas/pedidos e visualizar seus próprios dados. |

## 3. Políticas de Row Level Security (RLS)

**Regra inegociável:** RLS habilitado (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) em **100% das tabelas** do schema `public`.

### Princípios das Políticas

1. **Negar por padrão:** Sem política explícita, nenhum registro é legível ou gravável via PostgREST.
2. **Funções auxiliares `SECURITY DEFINER`:** Criar funções SQL estáveis como `public.has_role(text)` e `public.is_staff()` para evitar subqueries recursivas custosas e centralizar a checagem de papéis em `user_roles`.
3. **Separação Pública vs. Interna:**
   - **Catálogo público (`books`, `categories`, `book_copies` com `status = 'disponivel'`, `book_copy_photos`):** Leitura permitida para visitantes/clientes sem expor `acquisition_cost_cents`, `supplier_id` ou margens internas (expor visão pública `public_catalog_copies` ou restringir colunas sensíveis).
   - **Dados internos (`acquisitions`, `suppliers`, `expenses`, `audit_logs`):** Leitura e escrita restritas exclusivamente aos perfis internos autorizados (`is_staff()` + role específica).
   - **Dados do próprio cliente (`customers`, `orders`, `reservations`):** Cliente autenticado lê apenas registros vinculados ao seu `auth_user_id`; equipe de loja lê conforme sua função.
   - **Tabelas append-only (`inventory_movements`, `audit_logs`):** Nenhuma role de aplicação possui permissão `UPDATE` ou `DELETE`. Inserções ocorrem apenas via funções transacionais controladas ou backend autenticado.

## 4. Proteção de Operações Administrativas

- Criação, suspensão e alteração de permissões de colaboradores passam por endpoints administrativos no backend que validam que o solicitante possui role `admin`, gravam registro obrigatório em `audit_logs` e impedem que o último administrador ativo seja rebaixado.
- Endpoints mutáveis validam payloads com tipagem forte e nunca confiam em `user_id` ou `role` enviados no corpo da requisição — sempre extraem `actor_id` do token JWT verificado.
