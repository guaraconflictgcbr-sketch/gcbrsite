export type Temporada = {
  numero: number;
  nome: string;
  /** Primeiro dia, no horário de Brasília (AAAA-MM-DD). A equipe pode mudar no painel, e o que vale é o painel. */
  inicio: string;
  resumo: string;
  texto: string | null;
  cena: {
    /** Capa larga, com o Guará. */
    arquivo: string;
    /** Faixa menor, para a lista de temporadas. */
    faixa: string;
    descricao: string;
    /** Cor do céu, para o fundo atrás do texto no celular. */
    fundo: string;
    /** Cor do chão no desenho estreito, onde fica o nome da temporada. */
    chao: string;
    texto: 'claro' | 'escuro';
  };
};

/** Uma temporada termina quando a seguinte começa. A última dura este tanto. */
export const DIAS_DA_ULTIMA = 28;

export const temporadas: Temporada[] = [
  {
    numero: 1,
    nome: 'Egito',
    inicio: '2026-12-07',
    resumo:
      'Uma nova guerra começou no Egito. Não sabemos quem deu início ao conflito, mas contrataram um grupo militar pesado para lutar na região. Nosso objetivo é libertar a área e obter respostas.',
    texto:
      'Uma nova guerra começou no Egito. Ainda se sabe pouco sobre quem deu início ao conflito, mas quem quer que seja contratou um grupo militar pesado para combater na região. A nossa missão é libertar a área e descobrir quem está por trás disso.',
    cena: {
      arquivo: '/cenas/egito.svg',
      faixa: '/cenas/egito-faixa.svg',
      descricao: 'Um lobo-guará em pé numa duna, em alerta, com pirâmides, uma patrulha e dois helicópteros ao fundo',
      fundo: '#dc6420',
      chao: '#2a140b',
      texto: 'escuro',
    },
  },
  {
    numero: 2,
    nome: 'Leste Europeu',
    inicio: '2027-01-01',
    resumo: 'Frio, floresta e fronteira. A história da temporada sai perto do começo.',
    texto: null,
    cena: {
      arquivo: '/cenas/leste.svg',
      faixa: '/cenas/leste-faixa.svg',
      descricao: 'Um lobo-guará na neve, com um blindado, soldados e pinheiros ao fundo',
      fundo: '#3c4650',
      chao: '#1c2329',
      texto: 'claro',
    },
  },
  {
    numero: 3,
    nome: 'Beach War',
    inicio: '2027-02-07',
    resumo: 'A luta vai para o litoral. A história da temporada sai perto do começo.',
    texto: null,
    cena: {
      arquivo: '/cenas/litoral.svg',
      faixa: '/cenas/litoral-faixa.svg',
      descricao: 'Um lobo-guará numa praia com barreiras de metal, com lanchas de desembarque e navios chegando',
      fundo: '#174246',
      chao: '#241710',
      texto: 'claro',
    },
  },
];
