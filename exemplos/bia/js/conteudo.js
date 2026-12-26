/* TUDO QUE É PESSOAL FICA AQUI.
   Para fazer o site de outra pessoa: troque este arquivo, as fotos e a música.
   Exemplo com nomes e história inventados. Fotos: Vitaly Gariev, Unsplash. */
window.CONTEUDO = {
  nome: "Bia",
  de: "da Lu.",

  /* Quando se conheceram. Escreva só o que a pessoa lembrar, o contador se ajusta:
     "2022-08-20T16:20" dia e hora | "2022-08-20" só o dia | "2022-08" mês e ano | "2022" só o ano */
  conhecemos: "2022-08-20T16:20",
  // [mês, dia] de quem recebe, ou null se não souber
  aniversario: [10, 8],
  // aparece quando o céu volta até o começo (opcional)
  primeiroDia: "Dez minutos olhando pro celular. Quatro horas conversando.",

  musica: { arquivo: "audio/musica.mp3", titulo: "Sweet You", frase: "Tocou no carro, no dia da carona. Você pediu pra aumentar." },

  // {n} vira a quantidade de fotos por extenso
  fotosTitulo: "{nome}, separei {n} fotos.",
  /* src e r (largura dividida pela altura) são obrigatórios.
     leg (legenda) e verso (a história) são opcionais: só vira a foto que tem verso. */
  fotos: [
    { src: "fotos/01-cafe.jpg", r: 1.22, leg: "O primeiro café", verso: "Aqui ninguém tinha assunto ainda. Quatro horas depois, o moço estava subindo as cadeiras nas mesas e a gente não ia embora." },
    { src: "fotos/02-prova.jpg", r: .84, leg: "Véspera da prova" },
    { src: "fotos/03-taxi.jpg", r: 1.18, leg: "O último ônibus já era", verso: "Você jurou que parava um táxi no braço. Deu quarenta minutos e a gente voltou de carona. Repara que eu já estava no telefone." },
    { src: "fotos/04-aniversario.jpg", r: .93, leg: "Seu aniversário" },
    { src: "fotos/05-filme.jpg", r: 1, leg: "“É só um filme leve”", verso: "Você escolheu o filme e segurou a pipoca. Quem ficou três dias dormindo de luz acesa fui eu." },
    { src: "fotos/06-show.jpg", r: .84, leg: "O show do secador" },
    { src: "fotos/07-escada.jpg", r: .93, leg: "O dia ruim", verso: "Eu cheguei sem conseguir falar e você não perguntou nada. Fez café e sentou na escada comigo. Aqui eu já estava rindo." },
    { src: "fotos/08-banco.jpg", r: .93, leg: "O tchau que durou meia hora" }
  ],

  // de 3 a 5 pontos sobre um retrato; x e y vão de 0 a 1 dentro da foto
  manias: {
    titulo: "Coisas que só você faz",
    // rosto: centro (x, y) e raio do rosto, para a fita não passar por cima dele
    foto: { src: "fotos/09-retrato.jpg", r: .8, rosto: { x: .62, y: .41, r: .165 } },
    pontos: [
      { x: .64, y: .355, texto: "Para no meio da frase pra ver quem entrou. Vai que é conhecido." },
      { x: .68, y: .44, texto: "Começa a rir antes de contar a piada, e aí ninguém entende o final." },
      { x: .56, y: .66, texto: "Tem uma gaveta cheia de cachecol e só usa esse. Pode conferir nas fotos." },
      { x: .79, y: .73, texto: "Come o chantilly todo de colher. O café, quem termina sou eu." }
    ]
  },

  // três perguntas; certa é a posição da resposta (0, 1 ou 2); errou tem uma fala para cada opção (null na certa)
  quiz: {
    titulo: "Três nós, três perguntas",
    perguntas: [
      {
        p: "Por que a gente foi embora do primeiro café?",
        opcoes: ["Acabou o assunto", "O café estava fechando", "Ia perder o ônibus"], certa: 1,
        errou: ["Assunto só faltou nos dez primeiros minutos.", null, "Ônibus é de outro dia. Aqui foi o moço que quis ir pra casa."],
        acertou: "Isso. Coitado do moço das cadeiras."
      },
      {
        p: "No dia do último ônibus, como a gente voltou?",
        opcoes: ["De táxi", "A pé", "De carona"], certa: 2,
        errou: ["Quarenta minutos de braço esticado e nenhum parou.", "Com aquele tanto de sacola? Eu liguei pra alguém.", null],
        acertou: "Isso. O táxi está vindo até hoje."
      },
      {
        p: "Depois do filme “leve”, quem dormiu de luz acesa?",
        opcoes: ["A Lu", "A Bia", "As duas"], certa: 0,
        errou: [null, "Você dormiu que nem pedra. Eu sei porque fiquei acordada.", "Foi uma só, e não foi quem escolheu o filme."],
        acertou: "Fui eu. E na semana seguinte você escolheu de novo."
      }
    ]
  },

  carta: {
    para: "Bia,",
    texto: [
      "Eu te mando áudio de sete minutos por qualquer bobagem, mas isso aqui eu nunca te contei.",
      "No dia da escada, eu passei duas vezes na frente da sua casa antes de tocar a campainha. Estava com vergonha de chegar chorando.",
      "Você abriu a porta, olhou pra minha cara e foi fazer café. Veio com açúcar demais e eu tomei tudo.",
      "Eu não agradeci na hora e fui deixando passar. Obrigada, Bia. Eu te amo, tá?",
      "Agora, quando o dia é ruim, eu toco a campainha de primeira."
    ],
    assina: "Lu"
  },

  final: { frase: "Vou amarrar de novo. Quando der saudade, você desamarra.", assina: "Lu" },

  // só no site de exemplo. Em pedido real: exemplo: false
  exemplo: true,
  // endereço do site de vendas, quando estiver no ar
  linkVendas: "../../criar.html"
};
