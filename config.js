// Tudo o que muda com frequência fica aqui. Edite, salve e recarregue a página.
window.CONFIG = {
  // true: mostra a faixa de rascunho, os espaços provisórios e os botões de teste.
  // false: esconde tudo o que ainda não foi preenchido.
  rascunho: true,

  // Preço em reais, sem R$. Falta confirmar com o custo da gráfica.
  preco: 79.90,

  // Preço que passa a valer depois do lançamento. É dele que sai o "você economiza".
  // Só deixe aqui um valor que você vai mesmo cobrar. Vazio (0): o desconto some do site.
  precoDepois: 89.90,

  // Quantos pedidos saem pelo preço de lançamento. Aparece no topo e no preço.
  // Tem que ser verdade: vendeu essa quantidade, troque o preco para o valor de depois.
  // Com 0, a frase some.
  vagasLancamento: 30,

  // Número com 55 + DDD, só dígitos. Vazio: os botões abrem a página de teste.
  whatsapp: '',

  // Endereço do perfil, começando com https://
  instagram: '',

  // Nome e CPF ou CNPJ de quem vende. Aparece no rodapé.
  responsavel: '',

  // Dias de antecedência para o pedido.
  diasAntes: 15,

  // Destino dos outros botões. Vazio: abre a página de teste.
  links: {
    pix: '',
    termos: 'termos.html',
    privacidade: 'privacidade.html',
    'exemplo-fita': 'exemplos/bia/',
    'exemplo-filme': 'https://caiokant08.github.io/presentes/namorados/',
    'exemplo-notinha': 'https://caiokant08.github.io/presentes/amigo/'
  },

  // Modelos que já existem de verdade. Com rascunho: false, só estes aparecem no pedido.
  modelosProntos: ['fita', 'filme', 'notinha'],

  // Quantidade de fotos do pedido.
  fotos: { min: 6, max: 10 },

  // Só avaliações reais, com autorização de quem escreveu.
  // { texto: '...', nome: '...', ocasiao: 'Aniversário' }
  avaliacoes: []
};
