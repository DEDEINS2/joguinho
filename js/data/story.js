/* N.STORY · conteúdo da história (agente C).
   Lugares em ordem cronológica. Lembranças (memory.text) vêm LITERALMENTE dos textos reais de
   dedeins2.github.io (contato.html = "Nossa história", sobre.html = "Nossas datas", spotify.html)
   e das descrições do álbum fotosdede (assets/data/fotos.js). Falas de intro/after são do jogo:
   leves e brincalhonas, não são citações reais.
   Fala = { who:'felipe'|'vittorya'|'lininho'|'narrador', text }
   memory.source = de onde veio o texto (só informativo).
   date '' = lugar sem data real conhecida (a UI pode esconder o carimbo). */
(function () {
  var N = window.N || (window.N = {});
  var F = function (n) { return 'assets/fotos/foto' + n + '.webp'; };

  N.STORY = {
    intro: [
      { who: 'narrador', text: 'Era uma noite estrelada, daquelas pintadas com pinceladas de azul e amarelo...' },
      { who: 'felipe', text: 'Neneim, vem comigo? Quero te mostrar um lugar.' },
      { who: 'vittorya', text: 'Hihi, que lugar, neneim?' },
      { who: 'felipe', text: 'Uma vila onde cada estrelinha guarda uma lembrança nossa.' },
      { who: 'lininho', text: 'Miau! (o Lininho vai junto, claro)' },
      { who: 'narrador', text: 'Sigam o caminho que brilha. Cada lugar acende uma estrela do céu.' }
    ],

    places: [
      {
        id: 'escola', name: 'Escola', date: '15/03/2022', prop: 'school', order: 1,
        intro: [
          { who: 'felipe', text: 'Olha, neneim... a escola! Foi aqui que tudo começou.' },
          { who: 'vittorya', text: 'Começou com uma brincadeira entre amigos, lembra? Hihi.' },
          { who: 'felipe', text: 'Bora relembrar: me ajuda a passar o bilhetinho sem a professora ver!' }
        ],
        memory: {
          title: 'Onde tudo começou',
          text: 'Era dia 15 de março quando o destino, de uma forma inusitada, começou a brincar com os nossos caminhos. O que começou como uma simples brincadeira entre amigos logo se transformou no ponto de partida da nossa história.',
          photos: [F(1), F(3), F(10)],
          source: 'Nossa história (contato.html)'
        },
        minigame: 'mg-escola',
        after: [
          { who: 'vittorya', text: 'Bilhete entregue! Mt fofo, neneim.' },
          { who: 'lininho', text: 'Miau miau. (aprovado pelo fiscal de bilhetes)' }
        ]
      },
      {
        id: 'beijo', name: 'Primeiro beijo', date: '08/04/2022', prop: 'bench', order: 2,
        intro: [
          { who: 'vittorya', text: 'Esse banquinho... você sabe que dia é esse, né?' },
          { who: 'felipe', text: 'Claro que sei! O dia em que o mundo parou um pouquinho.' },
          { who: 'lininho', text: 'Miau? (o Lininho resolve olhar pro outro lado, por educação)' }
        ],
        memory: {
          title: 'O primeiro beijo',
          text: 'O tempo foi passando e, no dia 8 de abril, vivemos algo mágico: o nosso primeiro beijo. Naquele momento, o mundo parecia ter parado, e eu soube que algo único estava acontecendo entre nós.',
          photos: [F(2), F(22)],
          source: 'Nossa história (contato.html)'
        },
        minigame: 'mg-beijo',
        after: [
          { who: 'felipe', text: 'Ainda sinto o coração acelerar quando lembro, hihi.' },
          { who: 'vittorya', text: 'Eu também, neneim.' }
        ]
      },
      {
        id: 'casa', name: 'Casa dela', date: '17/04/2022', prop: 'house', order: 3,
        intro: [
          { who: 'felipe', text: 'A casa da neneim! Lembro que eu tava mt nervoso.' },
          { who: 'vittorya', text: 'Tava nada... tava sim, hihi. Entra, neneim!' }
        ],
        memory: {
          title: 'Primeira visita',
          text: 'Fui na casa dela pela primeira vez! Um momento especial de conhecer melhor o mundo da minha neneim.',
          photos: [F(40), F(41)],
          source: 'Nossas datas (sobre.html)'
        },
        minigame: null,
        after: [
          { who: 'lininho', text: 'Miau! (o Lininho já se sente em casa também)' }
        ]
      },
      {
        id: 'pedido', name: 'Pedido de namoro', date: '09/05/2022', prop: 'lamp', order: 4,
        intro: [
          { who: 'felipe', text: 'Neneim... preciso te perguntar uma coisa importante.' },
          { who: 'vittorya', text: 'Hmm? Pergunta, neneim!' },
          { who: 'narrador', text: 'As palavras certas estão espalhadas pelas estrelas. Ajude o Felipe a juntá-las.' }
        ],
        memory: {
          title: 'Viramos neneins',
          text: 'Então, no dia 9 de maio de 2022, começamos oficialmente nossa jornada como "neneins". Desde então, nossa história tem sido marcada por muito amor, cumplicidade, risos e, acima de tudo, pela certeza de que estamos construindo algo verdadeiro. Cada momento ao seu lado é uma bênção, e a nossa história está apenas começando. Hihi.',
          photos: [F(4), F(8), F(59)],
          source: 'Nossa história (contato.html)'
        },
        minigame: 'mg-pedido',
        after: [
          { who: 'vittorya', text: 'Sim! Mil vezes sim, hihi.' },
          { who: 'felipe', text: 'Desde então, todo dia 9 é nosso.' },
          { who: 'lininho', text: 'Miaaau! (comemoração felina)' }
        ]
      },
      {
        id: 'ponte', name: 'A ponte', date: '2022–2023', prop: 'bridgeBig', order: 5,
        intro: [
          { who: 'vittorya', text: 'A ponte... teve dias em que o caminho pareceu comprido, né?' },
          { who: 'felipe', text: 'Pareceu. Mas a gente atravessou de mãos dadas.' },
          { who: 'felipe', text: 'E com Deus do nosso lado, sempre.' }
        ],
        memory: {
          title: 'Mais fortes',
          text: 'Em 2023, enfrentamos desafios, principalmente por conta da aceitação dos nossos pais. O amor que sentimos um pelo outro, tão intenso e puro, não foi imediatamente compreendido por todos. Mas, graças a Deus, estamos juntos, e Ele sempre nos fez mais fortes. Com o tempo, aprendemos que o amor verdadeiro é capaz de superar qualquer obstáculo, e seguimos firmes, mais fortes do que nunca.',
          photos: [F(9), F(11)],
          source: 'Nossa história (contato.html)'
        },
        minigame: null,
        after: [
          { who: 'vittorya', text: 'E olha a gente aqui, do outro lado. Juntinhos.' },
          { who: 'lininho', text: 'Miau. (o Lininho encosta nos dois, bem quentinho)' }
        ]
      },
      {
        id: 'hungria', name: 'Show do Hungria', date: '', prop: 'stage', order: 6,
        intro: [
          { who: 'vittorya', text: 'Neneim, tá ouvindo? É a nossa música!' },
          { who: 'felipe', text: '"Amor e Fé"! Bora cantar junto no show!' },
          { who: 'narrador', text: 'Toque as notas quando chegarem na linha.' }
        ],
        memory: {
          title: 'A nossa música',
          text: 'Nossa Música: "Amor e Fé" - a trilha sonora da nossa história de amor.',
          photos: [F(38), F(49), F(72)],
          source: 'Nosso Wrapped (spotify.html) · álbum "Show do Hungria"'
        },
        minigame: 'mg-hungria',
        after: [
          { who: 'felipe', text: 'Que voz, neneim! Melhor que a do Hungria, hihi.' },
          { who: 'vittorya', text: 'Para, neneim, kkkk.' },
          { who: 'lininho', text: 'Miau miau miaaau! (o Lininho também tentou cantar)' }
        ]
      },
      {
        id: 'vangogh', name: 'Exposição Van Gogh', date: '', prop: 'museum', order: 7,
        intro: [
          { who: 'vittorya', text: 'Olha esse céu, neneim... parece a exposição do Van Gogh!' },
          { who: 'felipe', text: 'Vamos pintar um céu nosso? Gira o pincel pra acender as estrelas.' }
        ],
        memory: {
          title: 'Um céu de Van Gogh',
          text: 'Exposição Van Gogh com a neneim em SP.',
          photos: [F(36), F(48), F(61)],
          source: 'Álbum de fotos (fotosdede)'
        },
        minigame: 'mg-vangogh',
        after: [
          { who: 'felipe', text: 'Ficou lindo. Quase tão lindo quanto você.' },
          { who: 'lininho', text: 'Miau. (o Lininho deixou uma patinha de tinta azul)' }
        ]
      },
      {
        id: 'passeios', name: 'Campos do Jordão e Liberdade', date: '', prop: 'mountainCabin', order: 8,
        intro: [
          { who: 'felipe', text: 'Campos do Jordão, Liberdade... quanto passeio, neneim!' },
          { who: 'vittorya', text: 'E quanta comida, hihi. Fondue, lanche da Hello Kitty...' },
          { who: 'narrador', text: 'Pegue as delícias que caem do céu com a cestinha!' }
        ],
        memory: {
          title: 'Nossos passeios',
          text: 'Fondue em Campos do Jordão com a neneim. Comendo lanche da Hello Kitty na Liberdade, em SP.',
          photos: [F(14), F(15), F(26)],
          source: 'Álbum de fotos (fotosdede)'
        },
        minigame: 'mg-campos',
        after: [
          { who: 'vittorya', text: 'Cesta cheia, barriguinha cheia!' },
          { who: 'lininho', text: 'Miau? (cadê o peixinho do Lininho?)' }
        ]
      },
      {
        id: 'praia', name: 'Praia', date: '01/09/2025', prop: 'beachUmbrella', order: 9,
        intro: [
          { who: 'vittorya', text: 'O mar, neneim! A primeira vez dos neneins na praia!' },
          { who: 'felipe', text: 'Bora fazer um coração gigante na areia?' }
        ],
        memory: {
          title: 'Neneins na praia',
          text: 'Primeira vez de neneins na praia e um momento muito especial e feliz.',
          photos: [F(12), F(31)],
          source: 'Nossas datas (sobre.html)'
        },
        minigame: 'mg-praia',
        after: [
          { who: 'felipe', text: 'Nem a onda apaga esse coração.' },
          { who: 'lininho', text: 'Miau! (o Lininho não gostou da água, mas gostou da areia)' }
        ]
      },
      {
        id: 'monteverde', name: 'Monte Verde', date: '07/12/2025', prop: 'mountainCabin', order: 10,
        intro: [
          { who: 'felipe', text: 'Monte Verde! Frio, chocolate quente e a neneim do meu lado.' },
          { who: 'vittorya', text: 'Mais uma viagem dos sonhos, neneim!' }
        ],
        memory: {
          title: 'Monte Verde',
          text: 'Mais uma viagem dos sonhos! Em Monte Verde, MG, no dia 07/12/2025.',
          photos: [F(85), F(113), F(90)],
          source: 'Álbum de fotos (fotosdede)'
        },
        minigame: null,
        after: [
          { who: 'vittorya', text: 'Falta pouco... o céu tá ficando ainda mais bonito.' },
          { who: 'lininho', text: 'Miau. (o Lininho olha lá pro alto do mirante)' }
        ]
      },
      {
        id: 'mirante', name: 'Mirante', date: '', prop: 'lookout', order: 11, final: true,
        intro: [
          { who: 'felipe', text: 'Chegamos, neneim. O lugar mais alto da vila.' },
          { who: 'vittorya', text: 'Dá pra ver todas as nossas estrelas daqui...' },
          { who: 'felipe', text: 'Cada uma é uma lembrança. E ainda tem muito espaço no céu.' }
        ],
        memory: {
          title: 'O nosso sonho',
          text: 'Nosso sonho para o futuro continua sendo a nossa união, o nosso "noli", e muitas bênçãos que estão por vir. Sei que temos muito a conquistar, mas com você ao meu lado, sei que podemos enfrentar qualquer coisa.',
          photos: [F(56), F(30)],
          source: 'Nossa história (contato.html)'
        },
        minigame: null,
        after: [
          { who: 'felipe', text: 'Escrevi uma coisa pra você, minha Bubu.' },
          { who: 'lininho', text: 'Miau... (o Lininho se aconchega e fica quietinho)' }
        ]
      }
    ],

    /* Carta final: texto literal de projetos.html (primeira carta). Emojis mantidos como no original;
       a UI pode trocá-los por um coraçãozinho pixel se a fonte não tiver o glifo.
       highlight = índice do parágrafo que no original está em destaque (<strong>). */
    ending: {
      letterTitle: 'Para minha Bubu, meu amor todinho ❤️🥺',
      letter: [
        'Oiiii minha neneim, meu amor, minha princesa ❤️',
        'Hoje é um dia muito especial pra nós dois, porque tenho uma surpresa muito importante pra te entregar: o nosso novo site do amor dos neneins! 🥺❤️',
        'Talvez vc esteja se perguntando por que eu quis criar mais um cantinho pra nós, mas a verdade é que eu nunca acho que seja demais encontrar novas maneiras de demonstrar o quanto eu te amo. Eu queria construir um lugar que fosse nosso, que guardasse um pouquinho da nossa história, dos nossos sentimentos, das nossas declarações e de tudo aquilo que às vezes a correria do dia a dia não deixa a gente falar.',
        'Quero que esse site seja um refúgio nosso, um lugar pra vc entrar quando sentir saudade, quando estiver com o coração apertadinho, quando quiser receber um carinho meu ou simplesmente quando quiser lembrar o quanto é amada. Cada detalhe foi pensado com muito carinho, porque não estou entregando apenas um site, estou entregando mais uma parte do meu amor por vc.',
        'Minha Bubu, vc é tudinho pra mim. É minha felicidade, minha paz, minha companhia favorita e uma das maiores bênçãos que Deus colocou na minha vida. Eu amo seu jeitinho, seu sorriso, sua voz, suas manias, nossas brincadeiras e até aqueles momentos mais simples que acabam se tornando minhas lembranças favoritas só porque estou vivendo eles com vc.',
        'Eu quero continuar construindo nossa história, criando novos sonhos, conhecendo lugares, vivendo nossas aventuras e, um dia, olhando pra trás e vendo quantas coisas lindas conseguimos realizar juntinhos. Quero nosso cantinho, nossa família, nossos planos e muitos e muitos anos de declarações, abraços e beijinhos.',
        'E se algum dia vc duvidar do seu valor ou esquecer o quanto é especial, quero que volte aqui e se lembre: existe alguém que te escolhe todos os dias, que tem muito orgulho de vc e que é completamente apaixonado pela mulher incrível que vc é.',
        'Obrigado por ser minha parceira, minha princesa, minha rainha e meu amor. Obrigado por fazer parte da minha vida e por me permitir fazer parte da sua. Eu espero que esse novo cantinho acompanhe a gente por muito tempo e que ele fique cheio de lembranças lindas, assim como nosso coração.',
        'Esse site é nosso, mas todo o amor que coloquei nele é todinho seu. ❤️'
      ],
      highlight: [8],
      signature: 'Com todo amor do mundo,\nSeu Dudu, que ama infinitamente sua Bubu.',
      ps: 'Eu te amo muito, neneim. Hoje, amanhã e em todos os nossos dias 9. ❤️🥺',
      date: '28/11/2026'
    },

    /* Metadados dos minigames (título e instruções para quem quiser mostrar antes). */
    minigames: {
      'mg-escola':  { title: 'O bilhetinho', how: 'Passe o bilhete de carteira em carteira quando a professora não estiver olhando.' },
      'mg-beijo':   { title: 'Coração acelerado', how: 'Toque nos coraçõezinhos que sobem para encher o coração.' },
      'mg-pedido':  { title: 'As palavras certas', how: 'Toque nas estrelas na ordem certa para formar a pergunta.' },
      'mg-hungria': { title: 'Amor e Fé', how: 'Toque as notas quando chegarem na linha (← ↓ → ou toque na pista).' },
      'mg-vangogh': { title: 'Pinte o céu', how: 'Arraste o dedo/mouse (ou segure as setas) pelo céu para acender as estrelas.' },
      'mg-campos':  { title: 'Cestinha de delícias', how: 'Mova a cesta (← → ou arraste) para pegar fondue, morangos e estrelas.' },
      'mg-praia':   { title: 'Coração na areia', how: 'Toque nos pontinhos (ou aperte espaço) para desenhar um coração na areia.' }
    }
  };
})();
