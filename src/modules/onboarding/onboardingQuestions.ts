import type {
  OnboardingAnswersMap,
  OnboardingAttachment,
  OnboardingSessionPublic,
} from '../../types/onboarding';

export type QuestionFieldType = 'single_cards' | 'multi_cards' | 'scale_tiles' | 'long_text';

export interface QuestionOption {
  value: string;
  label: string;
  hint?: string;
}

export interface OnboardingQuestion {
  id: string;
  label: string;
  helper?: string;
  type: QuestionFieldType;
  singleSelect?: boolean;
  columns?: 2 | 3;
  options: QuestionOption[];
}

export interface OnboardingStep {
  id: string;
  number: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  noteFieldId: string;
  notePlaceholder: string;
  attachmentHint: string;
  questions: OnboardingQuestion[];
}

export const ALREADY_INCLUDED_SUMMARY = [
  'Cadastro individual de livros e exemplares',
  'Controle de acervo e estoque',
  'Clientes compradores e vendedores',
  'CRM e histórico de conversas',
  'Prospecção de oportunidades',
  'Gestão de compras, aquisições e vendas',
  'Loja digital integrada à futura loja física',
];

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'aquisicao',
    number: '01',
    shortTitle: 'Aquisição',
    title: 'Como os livros chegam até o sebo',
    subtitle: 'Marque as formas de entrada e negociação que fazem parte da sua regra comercial.',
    estimatedMinutes: 2,
    noteFieldId: 'obs_aquisicao',
    notePlaceholder: 'Alguma regra especial de compra, troca ou consignação? (opcional)',
    attachmentHint: 'Se quiser, anexe um modelo de recibo, contrato de consignação ou tabela de troca.',
    questions: [
      {
        id: 'aq_modalidades',
        label: 'Quais modalidades de entrada você usa (ou quer usar)?',
        helper: 'Pode marcar todas as que se aplicam.',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Compra direta avulsa',
            label: 'Compra direta avulsa',
            hint: 'Poucos livros comprados de clientes no dia a dia.',
          },
          {
            value: 'Compra de lotes e bibliotecas',
            label: 'Compra de lotes e bibliotecas',
            hint: 'Acervos maiores, mudanças ou coleções particulares.',
          },
          {
            value: 'Consignação',
            label: 'Consignação',
            hint: 'O dono recebe apenas depois que o livro é vendido.',
          },
          {
            value: 'Troca por crédito na loja',
            label: 'Troca por crédito na loja',
            hint: 'Cliente deixa livros e ganha vale-livro / desconto.',
          },
          {
            value: 'Doação',
            label: 'Doação',
            hint: 'Recebimento gratuito de pessoas ou instituições.',
          },
          {
            value: 'Compra de parceiros / leilões',
            label: 'Compra de parceiros / leilões',
            hint: 'Outros sebos, distribuidoras ou bazares.',
          },
        ],
      },
      {
        id: 'aq_como_negocia',
        label: 'Como os vendedores costumam oferecer os livros?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Fotos ou vídeo no WhatsApp',
            label: 'Fotos ou vídeo no WhatsApp',
            hint: 'Pré-avaliação à distância antes de receber.',
          },
          {
            value: 'Visita presencial no endereço',
            label: 'Visita presencial no endereço',
            hint: 'Avaliação e retirada de acervos maiores no local.',
          },
          {
            value: 'Entrega no balcão / ponto físico',
            label: 'Entrega no balcão / ponto físico',
            hint: 'Pessoa leva os livros para avaliação.',
          },
          {
            value: 'Envio de lista ou planilha',
            label: 'Envio de lista ou planilha',
            hint: 'Relação de títulos ou códigos ISBN.',
          },
        ],
      },
      {
        id: 'aq_formato_proposta',
        label: 'Na hora de negociar um lote, como prefere apresentar a oferta?',
        type: 'single_cards',
        columns: 3,
        options: [
          {
            value: 'Valor fechado pelo lote inteiro',
            label: 'Valor fechado do lote',
            hint: 'Ex.: R$ 400 por 80 livros.',
          },
          {
            value: 'Valor livro por livro',
            label: 'Item por item',
            hint: 'Cada título com seu preço detalhado.',
          },
          {
            value: 'Depende do tamanho do lote',
            label: 'Misto (conforme o lote)',
            hint: 'Unitário para raros; fechado para comuns.',
          },
        ],
      },
      {
        id: 'aq_regra_consignacao',
        label: 'Se trabalha com consignação, qual combinado mais se parece com o seu?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Não trabalhamos com consignação',
            label: 'Não usamos consignação',
            hint: 'Preferimos apenas compra, troca ou doação.',
          },
          {
            value: 'Repasse de 50% / 50% após a venda',
            label: 'Meio a meio (50% / 50%)',
            hint: 'Acerto feito quando o exemplar é vendido.',
          },
          {
            value: 'Percentual maior para o sebo (ex.: 60/40)',
            label: 'Maior parte para o sebo',
            hint: 'Ex.: 60% sebo / 40% dono, ou faixa combinada.',
          },
          {
            value: 'Valor combinado caso a caso',
            label: 'Combinado caso a caso',
            hint: 'Especialmente para livros raros ou coleções.',
          },
        ],
      },
      {
        id: 'aq_pagamento_vendedor',
        label: 'Como costuma pagar quem vende livros para o sebo?',
        type: 'scale_tiles',
        options: [
          { value: 'PIX', label: 'PIX' },
          { value: 'Dinheiro', label: 'Dinheiro' },
          { value: 'Crédito na loja', label: 'Crédito na loja' },
          { value: 'Transferência', label: 'Transferência' },
          { value: 'Parcelado em lotes grandes', label: 'Parcelado (lotes grandes)' },
        ],
      },
    ],
  },
  {
    id: 'avaliacao',
    number: '02',
    shortTitle: 'Avaliação',
    title: 'Conservação, qualidade e precificação',
    subtitle: 'Escolha os critérios que guiam o olhar da sua curadoria ao avaliar cada exemplar.',
    estimatedMinutes: 1,
    noteFieldId: 'obs_avaliacao',
    notePlaceholder: 'Alguma regra própria de margem, faixa de preço ou critério de qualidade? (opcional)',
    attachmentHint: 'Se tiver guia de conservação ou exemplo de precificação, pode anexar aqui.',
    questions: [
      {
        id: 'av_escala_conservacao',
        label: 'Qual escala de conservação funciona melhor no seu dia a dia?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: '5 níveis (Novo/lacrado, Ótimo, Bom, Regular, Com avaria)',
            label: '5 níveis detalhados',
            hint: 'Novo/lacrado · Ótimo · Bom · Regular · Com avaria.',
          },
          {
            value: '4 níveis (Como novo, Muito bom, Bom, Regular)',
            label: '4 níveis diretos',
            hint: 'Como novo · Muito bom · Bom · Regular.',
          },
          {
            value: '3 níveis (Ótimo, Bom, Com marcas de uso)',
            label: '3 níveis simples',
            hint: 'Mais rápido para catalogar grande volume.',
          },
          {
            value: 'Queremos definir uma escala própria depois',
            label: 'Definir juntas depois',
            hint: 'Partir do padrão de 5 níveis e ajustar no uso.',
          },
        ],
      },
      {
        id: 'av_criterios_preco',
        label: 'Como você costuma definir o preço de venda de um livro?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Pesquisa de preço em outros sebos online',
            label: 'Pesquisa online',
            hint: 'Ex.: Estante Virtual, Amazon ou Mercado Livre.',
          },
          {
            value: 'Multiplicador sobre o valor pago',
            label: 'Margem sobre o custo',
            hint: 'Ex.: vender por 2x ou 3x o valor de compra.',
          },
          {
            value: 'Faixas de preço fixas por tipo',
            label: 'Faixas fixas de preço',
            hint: 'Ex.: bolso R$ 15, romance R$ 25, promo R$ 10.',
          },
          {
            value: 'Avaliação especial para raros e esgotados',
            label: 'Critério de raridade',
            hint: 'Edição, tiragem, autógrafo ou livro fora de catálogo.',
          },
        ],
      },
      {
        id: 'av_detalhes_anotar',
        label: 'Quais marcas de uso você faz questão de registrar no exemplar?',
        type: 'scale_tiles',
        options: [
          { value: 'Grifos / anotações', label: 'Grifos / anotações' },
          { value: 'Dedicatória / assinatura', label: 'Dedicatória / assinatura' },
          { value: 'Páginas amareladas / oxidação', label: 'Oxidação / amarelado' },
          { value: 'Desgaste na capa ou lombada', label: 'Capa / lombada gasta' },
          { value: 'Carimbo ou etiqueta antiga', label: 'Carimbo antigo' },
          { value: 'Avaria por umidade / rasgo', label: 'Umidade / rasgo' },
        ],
      },
      {
        id: 'av_fora_padrao',
        label: 'O que acontece com livros recebidos em lote que não servem para o acervo principal?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Caixa ou mesa promocional baratinha',
            label: 'Mesa promocional',
            hint: 'Ex.: bazar de R$ 5 ou R$ 10.',
          },
          {
            value: 'Doação para projetos / bibliotecas',
            label: 'Doação',
            hint: 'Encaminhados para projetos sociais ou escolas.',
          },
          {
            value: 'Reciclagem / descarte',
            label: 'Reciclagem / descarte',
            hint: 'Quando estão mofados, rasgados ou incompletos.',
          },
          {
            value: 'Devolução ao vendedor',
            label: 'Devolução ao dono',
            hint: 'Separados para retirada após a triagem.',
          },
        ],
      },
    ],
  },
  {
    id: 'organizacao',
    number: '03',
    shortTitle: 'Organização',
    title: 'Categorias, localização e organização física',
    subtitle: 'Como os livros ficam distribuídos para a equipe encontrar qualquer exemplar em segundos.',
    estimatedMinutes: 2,
    noteFieldId: 'obs_organizacao',
    notePlaceholder: 'Quer citar alguma seção especial ou detalhe das estantes/caixas? (opcional)',
    attachmentHint: 'Anexe uma planilha atual do acervo, foto das estantes ou exemplo de etiqueta, se tiver.',
    questions: [
      {
        id: 'org_acervo_atual',
        label: 'Como está o cadastro dos seus livros hoje para começarmos?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Temos planilha ou lista em outro site para importar',
            label: 'Já temos planilha / base',
            hint: 'Ex.: Excel, Estante Virtual ou outro sistema.',
          },
          {
            value: 'Parte cadastrada e parte ainda sem cadastro',
            label: 'Metade cadastrado, metade não',
            hint: 'Livros online + caixas aguardando triagem.',
          },
          {
            value: 'Vamos catalogar individualmente do zero',
            label: 'Começar do zero',
            hint: 'Catalogação limpa na nova plataforma.',
          },
          {
            value: 'Acervo pequeno (menos de 500 livros)',
            label: 'Acervo inicial pequeno',
            hint: 'Fácil de revisar e etiquetar rapidamente.',
          },
        ],
      },
      {
        id: 'org_generos_fortes',
        label: 'Quais categorias têm mais força no seu sebo?',
        type: 'scale_tiles',
        options: [
          { value: 'Literatura Brasileira', label: 'Literatura Brasileira' },
          { value: 'Literatura Estrangeira', label: 'Literatura Estrangeira' },
          { value: 'História e Biografias', label: 'História e Biografias' },
          { value: 'Filosofia e Psicologia', label: 'Filosofia e Psicologia' },
          { value: 'Ciências Humanas', label: 'Ciências Humanas' },
          { value: 'Artes e Fotografia', label: 'Artes e Fotografia' },
          { value: 'Infantojuvenil', label: 'Infantojuvenil' },
          { value: 'HQs e Mangás', label: 'HQs e Mangás' },
          { value: 'Técnicos e Acadêmicos', label: 'Técnicos e Acadêmicos' },
          { value: 'Raridades / 1ªs edições', label: 'Raridades' },
          { value: 'Autoajuda / Espiritualidade', label: 'Espiritualidade' },
          { value: 'Negócios / Economia', label: 'Negócios' },
        ],
      },
      {
        id: 'org_logica_estantes',
        label: 'Como prefere organizar a localização física dos livros?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Por gênero + ordem alfabética de autor',
            label: 'Gênero + ordem alfabética',
            hint: 'Mais agradável para o cliente explorar a loja.',
          },
          {
            value: 'Por código de estante e prateleira (ex.: A-03-P2)',
            label: 'Código de estante / prateleira',
            hint: 'Ex.: Sala A, Estante 03, Prateleira 2.',
          },
          {
            value: 'Modelo misto (loja por tema + depósito por código)',
            label: 'Misto (vitrine + depósito)',
            hint: 'Estantes temáticas na frente e caixas numeradas atrás.',
          },
          {
            value: 'Por caixas numeradas (operação focada no envio)',
            label: 'Caixas numeradas',
            hint: 'Agiliza separar pedidos online.',
          },
        ],
      },
      {
        id: 'org_etiqueta_fisica',
        label: 'Como quer identificar cada exemplar fisicamente?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Etiqueta adesiva com código de barras e preço',
            label: 'Etiqueta com código de barras',
            hint: 'Ideal para leitura rápida no caixa e estoque.',
          },
          {
            value: 'Marcador de papel / etiqueta removível sem cola forte',
            label: 'Marcador ou etiqueta suave',
            hint: 'Preserva capas antigas e livros de colecionador.',
          },
          {
            value: 'Código e preço a lápis na folha de rosto',
            label: 'Anotação a lápis',
            hint: 'Tradicional de sebo, sem custo de etiqueta.',
          },
          {
            value: 'Ainda vou decidir o melhor formato',
            label: 'Definir depois',
            hint: 'Queremos testar na prática antes de escolher.',
          },
        ],
      },
      {
        id: 'org_fotos',
        label: 'Quantas fotos costumam fazer de cada exemplar?',
        type: 'single_cards',
        columns: 3,
        options: [
          {
            value: '1 a 2 fotos (capa e contracapa)',
            label: '1 a 2 fotos',
            hint: 'Mais ágil para o dia a dia.',
          },
          {
            value: '3 a 5 fotos (capa, lombada, miolo e avarias)',
            label: '3 a 5 fotos',
            hint: 'Mostra o estado real em detalhes.',
          },
          {
            value: 'Foto real só em raros ou com avaria',
            label: 'Conforme o valor',
            hint: 'Mais fotos apenas nos destaques.',
          },
        ],
      },
    ],
  },
  {
    id: 'clientes',
    number: '04',
    shortTitle: 'Clientes',
    title: 'Perfis de contatos e relacionamento',
    subtitle: 'A plataforma já separa compradores e vendedores — aqui definimos os nuances do seu público.',
    estimatedMinutes: 1,
    noteFieldId: 'obs_clientes',
    notePlaceholder: 'Existe algum tipo de cliente especial ou cuidado importante no cadastro? (opcional)',
    attachmentHint: 'Se tiver uma lista de clientes ou exemplos de etiquetas/grupos que usa no WhatsApp, pode anexar.',
    questions: [
      {
        id: 'cli_tipos_contato',
        label: 'Quais perfis de pessoas você precisa diferenciar na base?',
        type: 'scale_tiles',
        options: [
          { value: 'Leitor recorrente', label: 'Leitor recorrente' },
          { value: 'Colecionador', label: 'Colecionador' },
          { value: 'Vendedor de lotes', label: 'Vendedor de lotes' },
          { value: 'Consignante', label: 'Consignante' },
          { value: 'Doador', label: 'Doador' },
          { value: 'Professor / pesquisador', label: 'Professor / pesquisador' },
          { value: 'Sebos / livrarias parceiras', label: 'Sebo parceiro' },
          { value: 'Escola / biblioteca', label: 'Escola / biblioteca' },
        ],
      },
      {
        id: 'cli_mesma_pessoa',
        label: 'É comum a mesma pessoa comprar E também vender/trocar livros com vocês?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Sim, acontece o tempo todo',
            label: 'Sim, com muita frequência',
            hint: 'Um único cadastro deve mostrar compras, vendas e créditos.',
          },
          {
            value: 'Acontece às vezes',
            label: 'Às vezes',
            hint: 'Bom poder vincular quando ocorrer.',
          },
          {
            value: 'Raramente — são públicos bem separados',
            label: 'Raramente',
            hint: 'Quem vende geralmente não é o mesmo perfil que compra.',
          },
        ],
      },
      {
        id: 'cli_info_relacionamento',
        label: 'O que ajuda a oferecer um atendimento mais personalizado?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Gêneros e autores favoritos',
            label: 'Gêneros e autores favoritos',
            hint: 'Para avisar quando chegar algo do gosto da pessoa.',
          },
          {
            value: 'Lista de desejos / livros procurados',
            label: 'Lista de desejos',
            hint: 'Títulos específicos que o cliente pediu para avisar.',
          },
          {
            value: 'Saldo de crédito / vale-troca',
            label: 'Saldo de crédito',
            hint: 'Acompanhamento claro do valor disponível em loja.',
          },
          {
            value: 'Preferência de canal e horário',
            label: 'Canal preferido',
            hint: 'Saber se prefere WhatsApp, Instagram ou e-mail.',
          },
        ],
      },
    ],
  },
  {
    id: 'crm',
    number: '05',
    shortTitle: 'CRM e retornos',
    title: 'Conversas, retornos e clientes recorrentes',
    subtitle: 'Como você gosta de acompanhar negociações em aberto para não perder nenhuma oportunidade.',
    estimatedMinutes: 1,
    noteFieldId: 'obs_crm',
    notePlaceholder: 'Algum exemplo de conversa ou acompanhamento que você quer facilitar? (opcional)',
    attachmentHint: 'Se tiver mensagens padrão de WhatsApp ou modelos de acompanhamento, pode anexar.',
    questions: [
      {
        id: 'crm_canais_conversa',
        label: 'Onde acontecem a maioria das conversas com clientes hoje?',
        type: 'scale_tiles',
        options: [
          { value: 'WhatsApp', label: 'WhatsApp' },
          { value: 'Instagram Direct', label: 'Instagram Direct' },
          { value: 'Presencial no balcão', label: 'Presencial' },
          { value: 'E-mail', label: 'E-mail' },
          { value: 'Mensagens de marketplaces', label: 'Marketplaces' },
          { value: 'Telefone', label: 'Telefone' },
        ],
      },
      {
        id: 'crm_alertas_retorno',
        label: 'Quais lembretes de retorno seriam mais úteis no dia a dia?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Proposta de compra sem resposta',
            label: 'Proposta de compra aberta',
            hint: 'Lembrar de falar com quem ainda não respondeu sua oferta.',
          },
          {
            value: 'Chegou um livro que o cliente procurava',
            label: 'Match com lista de desejos',
            hint: 'Avisar rapidamente o leitor interessado.',
          },
          {
            value: 'Reserva próxima do vencimento',
            label: 'Reserva perto de vencer',
            hint: 'Confirmar retirada/pagamento antes de liberar o livro.',
          },
          {
            value: 'Acerto pendente com consignante',
            label: 'Acerto de consignação',
            hint: 'Avisar que um livro consignado foi vendido.',
          },
          {
            value: 'Cliente frequente que sumiu',
            label: 'Reativação de leitores',
            hint: 'Retomar contato com bons compradores.',
          },
          {
            value: 'Pós-venda / confirmação de entrega',
            label: 'Pós-venda',
            hint: 'Confirmar se o livro chegou bem e fidelizar.',
          },
        ],
      },
      {
        id: 'crm_estilo_contato',
        label: 'Qual ritmo de relacionamento combina mais com a marca do seu sebo?',
        type: 'single_cards',
        columns: 3,
        options: [
          {
            value: 'Curadoria pontual e bem pessoal',
            label: 'Pontual e pessoal',
            hint: 'Falar só quando houver algo realmente relevante.',
          },
          {
            value: 'Novidades periódicas por interesse',
            label: 'Novidades por tema',
            hint: 'Avisos semanais/quinzenais para grupos de interesse.',
          },
          {
            value: 'Contato ativo + campanhas sazonais',
            label: 'Ativo com campanhas',
            hint: 'Datas comemorativas, lançamentos e promoções.',
          },
        ],
      },
    ],
  },
  {
    id: 'prospeccao',
    number: '06',
    shortTitle: 'Prospecção',
    title: 'Busca ativa de livros e parcerias',
    subtitle: 'Quem você deseja encontrar, abordar e acompanhar para manter o acervo sempre vivo e interessante.',
    estimatedMinutes: 1,
    noteFieldId: 'obs_prospeccao',
    notePlaceholder: 'Tem algum público ou tipo de parceria que sonha em fechar? (opcional)',
    attachmentHint: 'Pode anexar listas de contatos, rascunhos de abordagem ou ideias de parceria.',
    questions: [
      {
        id: 'prosp_alvos',
        label: 'Quais pessoas ou locais você deseja prospectar?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Bibliotecas particulares e colecionadores',
            label: 'Colecionadores e bibliotecas',
            hint: 'Acervos de qualidade, mudanças ou inventários.',
          },
          {
            value: 'Professores, autores e universidades',
            label: 'Professores e universidades',
            hint: 'Livros acadêmicos, técnicos e literários.',
          },
          {
            value: 'Escolas e bibliotecas institucionais',
            label: 'Escolas e instituições',
            hint: 'Renovação de acervo, feiras ou parcerias culturais.',
          },
          {
            value: 'Cafés, espaços culturais e clubes de leitura',
            label: 'Cafés e espaços culturais',
            hint: 'Parcerias para divulgação, eventos ou estante compartilhada.',
          },
          {
            value: 'Livrarias, editoras e distribuidoras',
            label: 'Livrarias e editoras',
            hint: 'Pontas de estoque ou edições descontinuadas.',
          },
          {
            value: 'Condomínios, empresas e bazares',
            label: 'Empresas e condomínios',
            hint: 'Campanhas de coleta, compra ou doação.',
          },
        ],
      },
      {
        id: 'prosp_como_faz_hoje',
        label: 'Como essas oportunidades chegam hoje?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Principalmente por indicação e procura espontânea',
            label: 'Indicação e procura espontânea',
            hint: 'As pessoas vêm até o sebo quando precisam vender.',
          },
          {
            value: 'Redes sociais e anúncios ("compramos livros")',
            label: 'Redes sociais / divulgação',
            hint: 'Posts, stories ou anúncios locais.',
          },
          {
            value: 'Abordagem direta (WhatsApp, visita, e-mail)',
            label: 'Abordagem direta ativa',
            hint: 'Entramos em contato com potenciais parceiros.',
          },
          {
            value: 'Ainda não fazemos — queremos começar agora',
            label: 'Vamos estruturar do zero',
            hint: 'Organizar o funil de prospecção pela primeira vez.',
          },
        ],
      },
      {
        id: 'prosp_etapas',
        label: 'Como prefere acompanhar o andamento de cada oportunidade?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Simples (Identificado → Contatado → Negociando → Fechado)',
            label: 'Fluxo simples em 4 passos',
            hint: 'Identificado → Contatado → Negociando → Fechado.',
          },
          {
            value: 'Com agendamento de visita / avaliação no meio',
            label: 'Com etapa de visita/avaliação',
            hint: 'Inclui agendar ida ao local e envio de proposta.',
          },
        ],
      },
    ],
  },
  {
    id: 'vendas',
    number: '07',
    shortTitle: 'Vendas',
    title: 'Pedidos, reservas, pagamentos e entregas',
    subtitle: 'As regras do dia a dia comercial no balcão e nos canais digitais.',
    estimatedMinutes: 2,
    noteFieldId: 'obs_vendas',
    notePlaceholder: 'Alguma regra particular de frete, cupom, combo ou devolução? (opcional)',
    attachmentHint: 'Se tiver política de troca, tabela de frete ou modelo de comprovante, pode anexar.',
    questions: [
      {
        id: 'vnd_canais',
        label: 'Onde vocês vendem hoje (e onde pretendem vender)?',
        type: 'scale_tiles',
        options: [
          { value: 'Balcão / loja física', label: 'Loja física' },
          { value: 'WhatsApp', label: 'WhatsApp' },
          { value: 'Instagram', label: 'Instagram' },
          { value: 'Site próprio', label: 'Site próprio' },
          { value: 'Estante Virtual', label: 'Estante Virtual' },
          { value: 'Mercado Livre', label: 'Mercado Livre' },
          { value: 'Amazon', label: 'Amazon' },
          { value: 'Shopee', label: 'Shopee' },
          { value: 'Feiras e eventos', label: 'Feiras e eventos' },
        ],
      },
      {
        id: 'vnd_prazo_reserva',
        label: 'Quando um cliente pede para reservar um livro, por quanto tempo você segura?',
        type: 'scale_tiles',
        singleSelect: true,
        options: [
          { value: 'Não fazemos reserva', label: 'Não reservamos' },
          { value: 'Até o fim do dia', label: 'Até o fim do dia' },
          { value: '24 horas', label: '24 horas' },
          { value: '48 horas', label: '48 horas' },
          { value: '72 horas', label: '72 horas' },
          { value: 'Combinado caso a caso', label: 'Caso a caso' },
        ],
      },
      {
        id: 'vnd_pagamentos',
        label: 'Quais formas de pagamento serão aceitas?',
        type: 'scale_tiles',
        options: [
          { value: 'PIX', label: 'PIX' },
          { value: 'Dinheiro', label: 'Dinheiro' },
          { value: 'Cartão de débito', label: 'Débito' },
          { value: 'Crédito à vista', label: 'Crédito à vista' },
          { value: 'Crédito parcelado', label: 'Crédito parcelado' },
          { value: 'Link de pagamento', label: 'Link de pagamento' },
          { value: 'Crédito / vale-troca', label: 'Vale-troca da loja' },
        ],
      },
      {
        id: 'vnd_descontos',
        label: 'Como funcionam os descontos no sebo?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Desconto para pagamento no PIX / dinheiro',
            label: 'Desconto no PIX / dinheiro',
            hint: 'Ex.: 5% ou 10% à vista.',
          },
          {
            value: 'Desconto para compra de vários livros',
            label: 'Desconto por quantidade',
            hint: 'Combos ou negociação em carrinhos maiores.',
          },
          {
            value: 'Vendedor pode dar até um teto (ex.: 10%)',
            label: 'Teto livre para equipe',
            hint: 'Acima do limite precisa de aprovação.',
          },
          {
            value: 'Preço fixo (desconto só com aprovação)',
            label: 'Só com autorização',
            hint: 'Sem desconto automático no balcão.',
          },
        ],
      },
      {
        id: 'vnd_entregas',
        label: 'Quais formas de entrega você utiliza?',
        type: 'scale_tiles',
        options: [
          { value: 'Retirada na loja', label: 'Retirada na loja' },
          { value: 'Correios (Impresso / Módico)', label: 'Correios Módico' },
          { value: 'Correios (PAC / Sedex)', label: 'PAC / Sedex' },
          { value: 'Motoboy / entrega local', label: 'Entrega local' },
          { value: 'Transportadora / Melhor Envio', label: 'Transportadora' },
        ],
      },
      {
        id: 'vnd_troca_devolucao',
        label: 'Em caso de troca ou devolução na loja física, qual é a sua preferência?',
        type: 'single_cards',
        columns: 3,
        options: [
          {
            value: 'Crédito em loja (prazo de 7 dias)',
            label: 'Crédito em loja',
            hint: 'Cliente troca por outro livro ou vale.',
          },
          {
            value: 'Estorno ou crédito conforme o caso',
            label: 'Estorno ou crédito',
            hint: 'Flexível dependendo do motivo.',
          },
          {
            value: 'Apenas por defeito não informado',
            label: 'Só defeito não avisado',
            hint: 'Padrão comum para livros usados.',
          },
        ],
      },
    ],
  },
  {
    id: 'equipe',
    number: '08',
    shortTitle: 'Equipe',
    title: 'Pessoas, papéis e equipamentos da loja',
    subtitle: 'Para ajustar permissões e preparar o fluxo do computador, tablet ou celular.',
    estimatedMinutes: 1,
    noteFieldId: 'obs_equipe',
    notePlaceholder: 'Se quiser, cite os nomes ou funções das pessoas que vão usar a plataforma (opcional)',
    attachmentHint: 'Se quiser, anexe fotos dos equipamentos que já possui (leitor, impressora, maquininha).',
    questions: [
      {
        id: 'eq_tamanho',
        label: 'Quantas pessoas vão operar a plataforma no início?',
        type: 'scale_tiles',
        singleSelect: true,
        options: [
          { value: 'Apenas eu', label: 'Apenas eu' },
          { value: '2 a 3 pessoas', label: '2 a 3 pessoas' },
          { value: '4 a 6 pessoas', label: '4 a 6 pessoas' },
          { value: 'Mais de 6 pessoas', label: 'Mais de 6 pessoas' },
        ],
      },
      {
        id: 'eq_divisao',
        label: 'Como as responsabilidades funcionam na prática?',
        type: 'single_cards',
        columns: 3,
        options: [
          {
            value: 'Centralizado (eu participo de tudo)',
            label: 'Centralizado',
            hint: 'Você acompanha e executa a maior parte.',
          },
          {
            value: 'Equipe enxuta acumulando funções',
            label: 'Funções acumuladas',
            hint: 'Ex.: mesma pessoa cataloga e atende no caixa.',
          },
          {
            value: 'Papéis separados por área',
            label: 'Papéis separados',
            hint: 'Compra, estoque, caixa e divulgação distintos.',
          },
        ],
      },
      {
        id: 'eq_restricoes_dona',
        label: 'O que deve ser restrito apenas a você (ou à gerência)?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Ver custo de compra e lucro real',
            label: 'Custos e margem de lucro',
            hint: 'Equipe vê preço de venda, não o valor pago.',
          },
          {
            value: 'Aprovar descontos acima do limite',
            label: 'Descontos maiores',
            hint: 'Evita descontos sem autorização no balcão.',
          },
          {
            value: 'Cancelar vendas e fazer estornos',
            label: 'Cancelamentos e estornos',
            hint: 'Segurança no fechamento de caixa.',
          },
          {
            value: 'Alterar preço de livros já publicados',
            label: 'Mudar preços publicados',
            hint: 'Evita alterações acidentais na precificação.',
          },
          {
            value: 'Acessar despesas e financeiro completo',
            label: 'Financeiro e despesas',
            hint: 'Contas a pagar, fornecedores e resultados.',
          },
          {
            value: 'Aprovar compras de lotes maiores',
            label: 'Aprovar propostas de compra',
            hint: 'Validação final antes do pagamento ao vendedor.',
          },
        ],
      },
      {
        id: 'eq_equipamentos',
        label: 'Quais equipamentos vocês já têm ou pretendem usar na loja?',
        type: 'scale_tiles',
        options: [
          { value: 'Computador / notebook', label: 'Computador' },
          { value: 'Celular (fotos e consulta)', label: 'Celular' },
          { value: 'Tablet no balcão', label: 'Tablet' },
          { value: 'Leitor de código de barras', label: 'Leitor de código' },
          { value: 'Impressora térmica de etiquetas', label: 'Impressora de etiquetas' },
          { value: 'Impressora de cupom', label: 'Impressora de cupom' },
          { value: 'Maquininha de cartão', label: 'Maquininha de cartão' },
        ],
      },
    ],
  },
  {
    id: 'gestao',
    number: '09',
    shortTitle: 'Gestão',
    title: 'Informações e prioridades do dia a dia',
    subtitle: 'Última etapa! Escolha os indicadores que mais ajudam você a conduzir o sebo com clareza.',
    estimatedMinutes: 1,
    noteFieldId: 'obs_gestao',
    notePlaceholder: 'Algum recado final, expectativa ou prioridade que queira deixar registrada? (opcional)',
    attachmentHint: 'Use este espaço se quiser anexar qualquer arquivo extra (planilha financeira, metas, fotos).',
    questions: [
      {
        id: 'gst_painel_diario',
        label: 'O que você quer ver logo ao abrir o painel de manhã?',
        type: 'multi_cards',
        columns: 2,
        options: [
          {
            value: 'Vendas do dia e da semana',
            label: 'Vendas do dia / semana',
            hint: 'Resumo rápido de loja física e canais digitais.',
          },
          {
            value: 'Pedidos online para separar e enviar',
            label: 'Pedidos para envio',
            hint: 'Fila clara do que precisa ser embalado.',
          },
          {
            value: 'Reservas prestes a vencer',
            label: 'Reservas vencendo',
            hint: 'Para cobrar retorno ou devolver à estante.',
          },
          {
            value: 'Conversas e retornos pendentes',
            label: 'Retornos de clientes',
            hint: 'Propostas em aberto e avisos da lista de desejos.',
          },
          {
            value: 'Livros aguardando avaliação ou cadastro',
            label: 'Fila de catalogação',
            hint: 'Quanto do lote recebido já foi para a venda.',
          },
          {
            value: 'Pagamentos a fazer (compras / despesas)',
            label: 'Contas e acertos do dia',
            hint: 'Fornecedores, consignantes e vencimentos.',
          },
        ],
      },
      {
        id: 'gst_resultados_mes',
        label: 'Quais resultados mais importam na sua análise mensal?',
        type: 'scale_tiles',
        options: [
          { value: 'Lucro líquido / margem real', label: 'Lucro e margem' },
          { value: 'Vendas por canal', label: 'Vendas por canal' },
          { value: 'Gasto com compra de acervo', label: 'Gasto com compras' },
          { value: 'Despesas fixas da loja', label: 'Despesas da loja' },
          { value: 'Gêneros que mais vendem', label: 'Gêneros campeões' },
          { value: 'Livros parados há muito tempo', label: 'Livros parados' },
          { value: 'Clientes mais frequentes', label: 'Melhores clientes' },
          { value: 'Resultado da prospecção', label: 'Prospecção fechada' },
        ],
      },
      {
        id: 'gst_frequencia_analise',
        label: 'Com que frequência você costuma revisar os números da loja?',
        type: 'scale_tiles',
        singleSelect: true,
        options: [
          { value: 'Todo dia', label: 'Todo dia' },
          { value: 'Toda semana', label: 'Toda semana' },
          { value: 'A cada 15 dias', label: 'Quinzenal' },
          { value: 'Uma vez por mês', label: 'Mensal' },
        ],
      },
      {
        id: 'gst_prioridade_um',
        label: 'Se pudesse resolver UMA coisa primeiro, qual seria a prioridade nº 1?',
        type: 'single_cards',
        columns: 2,
        options: [
          {
            value: 'Organizar o acervo com localização e etiquetas',
            label: 'Organizar acervo e estantes',
            hint: 'Saber exatamente o que tem e onde está.',
          },
          {
            value: 'Acelerar avaliação e entrada de novos lotes',
            label: 'Agilizar compras e avaliação',
            hint: 'Reduzir livros parados esperando cadastro.',
          },
          {
            value: 'Controlar vendas físicas e online sem duplicar',
            label: 'Integrar vendas e reservas',
            hint: 'Baixa rápida sem risco de vender duas vezes.',
          },
          {
            value: 'Acompanhar clientes, desejos e prospecção',
            label: 'Organizar clientes e prospecção',
            hint: 'Não perder negociações nem oportunidades.',
          },
        ],
      },
      {
        id: 'gst_visao_sistema',
        label: 'Para finalizar: como você imagina o sistema de gestão ideal para o seu sebo?',
        helper: 'Conte com suas palavras o que gostaria de ter, como imagina o funcionamento, o que sente falta hoje ou qualquer ideia que queira compartilhar. Pode escrever livremente.',
        type: 'long_text',
        options: [],
      },
    ],
  },
];


export interface OnboardingFeedback {
  headline: string;
  summary: string;
  priorities: string[];
  vision: string;
  nextSteps: string[];
  pendingTopics: string[];
}

export function buildOnboardingFeedback(answers: OnboardingAnswersMap): OnboardingFeedback {
  const values = (id: string): string[] => {
    const value = answers[id];
    return Array.isArray(value) ? value : typeof value === 'string' && value.trim() ? [value] : [];
  };
  const has = (id: string, fragment: string) =>
    values(id).some((value) => value.toLowerCase().includes(fragment.toLowerCase()));
  const priorities: string[] = [];
  const nextSteps: string[] = [];
  const pendingTopics = ONBOARDING_STEPS
    .filter((step) => countStepAnswered(step, answers) < step.questions.length)
    .map((step) => step.shortTitle);

  const declaredPriority = values('gst_prioridade_um')[0];
  const vision = typeof answers.gst_visao_sistema === 'string' ? answers.gst_visao_sistema.trim() : '';
  if (declaredPriority) priorities.push(`Prioridade número 1: ${declaredPriority}`);
  const acquisitionModes = values('aq_modalidades');
  if (acquisitionModes.length) priorities.push(`Entradas de acervo: ${acquisitionModes.join(', ')}.`);
  const salesChannels = values('vnd_canais');
  if (salesChannels.length) priorities.push(`Canais de venda escolhidos: ${salesChannels.join(', ')}.`);
  const catalogStatus = values('org_acervo_atual')[0];
  if (catalogStatus) priorities.push(`Situação atual do acervo: ${catalogStatus}.`);
  const teamSize = values('eq_tamanho')[0];
  if (teamSize) priorities.push(`Equipe prevista para operar a plataforma: ${teamSize}.`);

  if (has('aq_modalidades', 'Consignação')) {
    priorities.push('A operação trabalha com consignação: o controle de acertos e repasses precisa estar bem definido.');
    nextSteps.push('Defina o percentual de cada parte, quando o repasse acontece e como tratar livros não vendidos.');
  }
  if (has('org_acervo_atual', 'planilha') || has('org_acervo_atual', 'outro site')) {
    nextSteps.push('Separe uma amostra da planilha atual e valide títulos, ISBN, preços e localização antes de importar todo o acervo.');
  } else if (has('org_acervo_atual', 'zero')) {
    nextSteps.push('Comece a catalogação por uma seção pequena e padronize categorias, conservação, preço e localização antes de ampliar.');
  }
  if (values('vnd_canais').length > 1) {
    priorities.push('As vendas acontecem em mais de um canal; a disponibilidade do mesmo exemplar precisa ser compartilhada.');
    nextSteps.push('Priorize um estoque único por exemplar e a baixa imediata após cada venda ou reserva.');
  }
  if (values('crm_alertas_retorno').length > 0) {
    nextSteps.push('Transforme os retornos escolhidos em tarefas com responsável, prazo e status para nenhuma conversa ficar esquecida.');
  }
  if (has('prosp_como_faz_hoje', 'ainda não fazemos')) {
    nextSteps.push('Monte uma lista inicial de potenciais parceiros e use o fluxo de prospecção para registrar contato, retorno e negociação.');
  }
  if (values('eq_restricoes_dona').length > 0) {
    nextSteps.push('Configure permissões por função e mantenha operações sensíveis — como custos, descontos e estornos — sob aprovação da gerência.');
  }
  if (values('gst_painel_diario').length > 0) {
    nextSteps.push('Organize o painel diário para mostrar primeiro os indicadores e pendências que você selecionou.');
  }
  if (has('av_criterios_preco', 'Pesquisa de preço')) {
    nextSteps.push('Registre a referência usada para precificar e defina quando um livro exige avaliação especial, especialmente raros e esgotados.');
  }
  if (has('cli_info_relacionamento', 'Lista de desejos')) {
    nextSteps.push('Cadastre pedidos de livros procurados e cruze a lista com as novas entradas do acervo para avisar clientes interessados.');
  }

  if (declaredPriority) {
    const normalized = declaredPriority.toLowerCase();
    if (normalized.includes('acervo')) nextSteps.unshift('Primeiro passo: escolha uma seção do acervo, padronize a localização e teste o processo de etiqueta em alguns exemplares.');
    else if (normalized.includes('avaliação') || normalized.includes('compras')) nextSteps.unshift('Primeiro passo: desenhe o fluxo de recebimento, avaliação, proposta e entrada no estoque para reduzir livros aguardando triagem.');
    else if (normalized.includes('vendas')) nextSteps.unshift('Primeiro passo: defina como balcão, site e marketplaces atualizam o mesmo exemplar para evitar venda duplicada.');
    else if (normalized.includes('clientes')) nextSteps.unshift('Primeiro passo: organize contatos, interesses, oportunidades e próximos retornos em um único histórico.');
  }

  const answered = countTotalAnswered(answers);
  const percent = Math.round((answered / TOTAL_ONBOARDING_QUESTIONS) * 100);
  const summary = declaredPriority
    ? `A prioridade declarada pelo sebo é: ${declaredPriority}. As recomendações abaixo partem dessa escolha e das demais respostas registradas.`
    : 'O retrato reúne as escolhas registradas nas nove áreas da operação. As recomendações abaixo indicam ações práticas para transformar essas definições em rotina.';
  if (nextSteps.length === 0) {
    nextSteps.push('Revise as regras comerciais e operacionais com a equipe e escolha uma rotina para padronizar primeiro.');
    nextSteps.push('Use os indicadores selecionados na gestão para acompanhar a implantação e ajustar os processos.');
  }

  return {
    headline: percent >= 80 ? 'Seu diagnóstico inicial está bem detalhado' : 'Seu retrato operacional está pronto',
    summary,
    priorities: priorities.slice(0, 5),
    vision,
    nextSteps: [...new Set(nextSteps)].slice(0, 5),
    pendingTopics,
  };
}

export const TOTAL_ONBOARDING_QUESTIONS = ONBOARDING_STEPS.reduce(
  (acc, step) => acc + step.questions.filter((question) => question.type !== 'long_text').length,
  0,
);

export const KNOWN_FIELD_IDS = new Set<string>(
  ONBOARDING_STEPS.flatMap((step) => [
    ...step.questions.map((q) => q.id),
    step.noteFieldId,
  ]),
);

export function isQuestionAnswered(value: string | string[] | undefined): boolean {
  if (!value) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return value.some((item) => item.trim().length > 0);
}

export function countStepAnswered(
  step: OnboardingStep,
  answers: OnboardingAnswersMap,
): number {
  return step.questions.filter((q) => q.type !== 'long_text' && isQuestionAnswered(answers[q.id])).length;
}

export function countTotalAnswered(answers: OnboardingAnswersMap): number {
  return ONBOARDING_STEPS.reduce((acc, step) => acc + countStepAnswered(step, answers), 0);
}

export function getLegacyAnswers(
  answers: OnboardingAnswersMap,
): { key: string; value: string | string[] }[] {
  return Object.entries(answers)
    .filter(([key, value]) => !KNOWN_FIELD_IDS.has(key) && isQuestionAnswered(value))
    .map(([key, value]) => ({ key, value }));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateTimePtBR(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function getStepTitleById(stepId: string): string {
  const found = ONBOARDING_STEPS.find((s) => s.id === stepId);
  return found ? `${found.number}. ${found.shortTitle}` : 'Anexo geral';
}

export function buildMarkdownExport(
  session: OnboardingSessionPublic,
  source: 'original' | 'draft',
): string {
  const useOriginal = source === 'original' && session.originalSubmission !== null;
  const answers = useOriginal ? session.originalSubmission!.answers : session.draftAnswers;
  const attachments: OnboardingAttachment[] = useOriginal
    ? session.originalSubmission!.attachments
    : session.attachments;
  const businessName = useOriginal
    ? session.originalSubmission!.businessName
    : session.businessName;
  const respondentEmail = useOriginal
    ? session.originalSubmission!.respondentEmail
    : session.respondentEmail;
  const respondentPhone = useOriginal
    ? session.originalSubmission!.respondentPhone
    : session.respondentPhone;
  const respondentName = useOriginal
    ? session.originalSubmission!.respondentName
    : session.respondentName;
  const respondentRole = useOriginal
    ? session.originalSubmission!.respondentRole
    : session.respondentRole;
  const respondentContact = useOriginal
    ? session.originalSubmission!.respondentContact
    : session.respondentContact;

  const lines: string[] = [
    `# Onboarding do Sebo — ${session.title}`,
    '',
    `- **Versão exportada:** ${useOriginal ? 'Envio original preservado (imutável)' : 'Rascunho / versão atual'}`,
    `- **Status:** ${session.status === 'concluido' ? 'Concluído' : 'Em andamento'}`,
    `- **Sebo:** ${businessName || 'Não informado'}`,
    `- **Responsável:** ${respondentName || 'Não informado'}${respondentRole ? ` (${respondentRole})` : ''}`,
    `- **WhatsApp:** ${respondentPhone || respondentContact || 'Não informado'}`,
    `- **E-mail:** ${respondentEmail || 'Não informado'}`,
    `- **Data do envio original:** ${formatDateTimePtBR(session.originalSubmission?.submittedAt)}`,
    `- **Última atualização:** ${formatDateTimePtBR(session.updatedAt)}`,
    `- **Total de anexos:** ${attachments.length}`,
    '',
  ];

  for (const step of ONBOARDING_STEPS) {
    lines.push(`## ${step.number}. ${step.title}`);
    lines.push('');

    for (const q of step.questions) {
      const value = answers[q.id];
      lines.push(`### ${q.label}`);
      if (Array.isArray(value) && value.length > 0) {
        for (const item of value) {
          lines.push(`- ${item}`);
        }
      } else if (typeof value === 'string' && value.trim().length > 0) {
        lines.push(`- ${value.trim()}`);
      } else {
        lines.push('_Sem seleção registrada._');
      }
      lines.push('');
    }

    const noteVal = answers[step.noteFieldId];
    if (typeof noteVal === 'string' && noteVal.trim().length > 0) {
      lines.push(`**Observação opcional:** ${noteVal.trim()}`);
      lines.push('');
    }

    const stepFiles = attachments.filter((a) => a.stepId === step.id);
    if (stepFiles.length > 0) {
      lines.push('**Anexos desta etapa:**');
      for (const file of stepFiles) {
        lines.push(
          `- \`${file.originalName}\` (${formatFileSize(file.sizeBytes)})${file.note ? ` — ${file.note}` : ''}`,
        );
      }
      lines.push('');
    }
  }

  const legacy = getLegacyAnswers(answers);
  if (legacy.length > 0) {
    lines.push('## Outras respostas preservadas (versão anterior)');
    lines.push('');
    for (const item of legacy) {
      lines.push(
        `- **${item.key}:** ${Array.isArray(item.value) ? item.value.join(', ') : item.value}`,
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}
