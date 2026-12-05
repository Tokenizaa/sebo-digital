# Fundação da Plataforma Operacional — Sebo Digital

## Objetivo

Evoluir o repositório existente para uma plataforma de gestão omnichannel real, mantendo o painel arquitetural e o onboarding atuais intactos.

**Regra de isolamento:** a interface atual de arquitetura/onboarding permanece preservada. A plataforma operacional será criada em uma rota e em módulos próprios, sem substituir a página atual nem alterar os fluxos públicos de onboarding.

## Produto

Um único sistema operacional para o sebo: cadastro e rastreabilidade do acervo, relacionamento com pessoas, vendas, pedidos, financeiro e publicação/sincronização de catálogo nos canais.

O banco Supabase existente continua sendo a fonte única de verdade. Não criar um segundo estoque por canal e não duplicar cadastros de livros ou clientes.

## Navegação principal proposta

Sidebar enxuta, com páginas e submenus — sem transformar cada área em uma sequência de abas:

- **Visão geral**
- **Acervo**
  - Obras e exemplares
  - Catalogação
  - Localização e etiquetas
- **Operação**
  - Aquisições
  - Estoque e movimentações
  - Reservas
  - Vendas e pedidos
- **CRM**
  - Contatos
  - Leads e oportunidades
  - Histórico de conversas e atividades
  - Retornos pendentes
- **Financeiro**
  - Caixa e movimentações
  - Recebimentos
  - Despesas e pagamentos
  - Resultado por período
- **Canais de venda**
  - Instagram Shop
  - Catálogo do WhatsApp
  - Amazon
  - Estado da conexão, catálogo publicado, erros e sincronizações
- **Relatórios**
- **Configurações**

Os itens podem ser liberados progressivamente, mas a navegação deve refletir o produto final desde o início.

## Dashboard principal

O dashboard deve responder rapidamente: o que está acontecendo, o que exige atenção e onde agir agora.

### Faixa superior
- Saudação e nome do sebo.
- Período selecionável.
- Ações rápidas: cadastrar exemplar, registrar aquisição, nova venda e adicionar contato.

### Indicadores operacionais
Exibir apenas valores consultados no banco, sem números demonstrativos apresentados como reais:
- Exemplares disponíveis.
- Vendas no período e valor total.
- Pedidos aguardando ação.
- Reservas próximas do vencimento.
- Leads/retornos pendentes.
- Saldo e compromissos financeiros, quando houver dados confiáveis.

### Área de trabalho
- **Pendências de hoje:** reservas vencendo, pedidos para separar/enviar, contatos para retornar e pagamentos próximos.
- **Vendas recentes:** canal, valor, horário e situação.
- **Movimentação do acervo:** entradas, vendas e ajustes recentes.
- **Canais:** conexão e última sincronização de Instagram, WhatsApp e Amazon.

Estados vazios devem orientar a primeira ação útil. Não preencher o dashboard com gráficos ou métricas sem dados. Cada indicador deve abrir a respectiva página filtrada.

## CRM

O CRM deve atender tanto compradores quanto pessoas que vendem, consignam ou doam livros. Uma pessoa pode ter mais de um relacionamento com o sebo; não criar contatos duplicados para representar papéis diferentes.

Capacidades previstas:
- Cadastro unificado de contatos e empresas.
- Origem do contato e canal de entrada.
- Classificação por perfil e interesses.
- Leads/oportunidades com etapa, responsável, valor estimado quando aplicável e próxima ação.
- Linha do tempo de compras, vendas ao sebo, consignações, pedidos e interações.
- Lembretes de retorno e histórico de atividades.
- Preferências e consentimento de comunicação registrados.

A modelagem atual de `customers` e `suppliers` deve ser reaproveitada. Antes de adicionar entidades novas, revisar chaves, políticas RLS e a possibilidade de uma entidade central de pessoas/organizações com papéis associados.

## ERP / operação integrada

O núcleo operacional é compartilhado:
- Uma obra bibliográfica pode ter vários exemplares físicos.
- Cada exemplar físico possui identificação, conservação, preço, custo e localização próprios.
- Todos os canais consultam a disponibilidade do mesmo exemplar.
- Reserva, venda, cancelamento e devolução atualizam o estoque por operações transacionais e deixam histórico.
- Valores monetários permanecem em centavos no banco.
- Vendas, pagamentos e despesas não podem ser tratados como indicadores financeiros equivalentes sem conciliação.

## Integrações comerciais

### Instagram Shop
Integração planejada pela infraestrutura comercial da Meta: catálogo, vínculo com conta comercial e publicação/atualização de produtos conforme elegibilidade e permissões disponíveis. A disponibilidade de recursos depende da configuração da conta, país, revisão e permissões aprovadas pela Meta.

### Catálogo do WhatsApp
Integração com WhatsApp Business Platform/Commerce para expor o catálogo e relacionar conversas/pedidos aos contatos do CRM. Não confundir catálogo visível no aplicativo com automação de mensagens ou confirmação de pedidos: são capacidades distintas.

### Amazon
Integração via Selling Partner API (SP-API), com autorização da conta vendedora, sincronização de ofertas/estoque, pedidos e notificações conforme os papéis e aprovações exigidos pela Amazon.

### Regra comum aos canais
- O catálogo central do Sebo Digital é a origem dos dados de produto.
- O canal recebe uma representação adaptada do livro/exemplar.
- A publicação precisa respeitar atributos obrigatórios, imagens, preço, condição e políticas do canal.
- Cada publicação guarda o identificador externo e o estado de sincronização.
- Webhooks e rotinas de reconciliação devem ser idempotentes.
- Falhas de integração não podem alterar silenciosamente o estoque central.
- Nenhum canal pode vender um exemplar já reservado ou vendido em outro canal; a confirmação final deve passar pelo núcleo transacional.

Tokens e segredos ficam exclusivamente no backend/armazenamento seguro, nunca em variáveis públicas do frontend.

## Arquitetura técnica

Manter o monólito modular atual:
- React + TypeScript na interface.
- Backend Node/Express para operações críticas e integrações.
- Supabase/PostgreSQL como fonte de verdade, com Auth, RLS e Storage.
- Adaptadores independentes por canal dentro de `server/integrations`.
- Serviços de domínio para estoque, pedidos, CRM e financeiro.
- Migrações SQL versionadas e testes automatizados para regras transacionais.

Não introduzir microsserviços, segundo banco, Firebase ou estoque paralelo por canal nesta fase.

## Sequência de construção

1. **Isolamento e shell da plataforma:** nova rota operacional e layout próprio; confirmar que a página arquitetural e as rotas de onboarding continuam intactas.
2. **Autenticação e autorização:** login, sessão, perfis, papéis e RLS efetivamente testados antes de expor dados operacionais.
3. **Dashboard conectado:** consultas reais, estados vazios, filtros por período e links para as páginas correspondentes.
4. **Acervo e estoque:** consolidar cadastro de obras/exemplares e operações rastreáveis.
5. **CRM:** unificar contatos, papéis, oportunidades e atividades sem duplicar pessoas.
6. **Vendas e financeiro:** pedidos, pagamentos, despesas, caixa e conciliação.
7. **Canais:** primeiro catálogo e sincronização controlada; depois pedidos/webhooks e automações por canal.

## Critérios de segurança e qualidade

- Não alterar nem remover componentes, rotas ou dados do onboarding existente.
- Não substituir a página atual de arquitetura: a plataforma operacional terá rota própria.
- Não exibir dados operacionais antes de autenticação e autorização.
- RLS habilitado em todas as tabelas expostas, com políticas de propriedade/organização adequadas.
- Operações de estoque e venda protegidas no backend/banco contra concorrência e duplicidade.
- Nenhuma credencial de Meta, WhatsApp ou Amazon no navegador.
- Testar build, navegação, permissões, estados vazios e fluxos transacionais antes de considerar um módulo concluído.
- Distinguir sempre integração apenas configurada, autorizada, sincronizada e homologada.
