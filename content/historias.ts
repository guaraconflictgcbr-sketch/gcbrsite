export type Historia = {
  slug: string;
  tipo: 'Personagem' | 'Organização';
  nome: string;
  chamada: string;
  resumo: string;
  ficha: { rotulo: string; valor: string }[];
  secoes: { titulo: string; paragrafos: string[]; itens?: string[] }[];
  citacao?: { texto: string; autor: string };
  /** Caminho em /public. Sem imagem, a página se sustenta só com texto. */
  imagem?: { arquivo: string; descricao: string };
};

export const historias: Historia[] = [
  {
    slug: 'petrikov',
    tipo: 'Personagem',
    nome: 'Dmitri Petrikov',
    chamada: 'O último herdeiro da KGB',
    resumo: 'Ex-agente da KGB, assumiu o comando das forças Barkov em 2019 e as transformou em uma estrutura extremamente rígida.',
    ficha: [
      { rotulo: 'Nome completo', valor: 'Dmitri Aleksandrovich Petrikov' },
      { rotulo: 'Nacionalidade', valor: 'Russa' },
      { rotulo: 'Antes', valor: 'KGB' },
      { rotulo: 'Hoje', valor: 'Comandante supremo das forças Barkov' },
      { rotulo: 'No comando desde', valor: '2019' },
      { rotulo: 'Temperamento', valor: 'Frio, paranoico, autoritário e cruel' },
    ],
    secoes: [
      {
        titulo: 'O homem por trás da máscara',
        paragrafos: [
          'Dmitri Petrikov nasceu na União Soviética, em uma família marcada pela rigidez militar e pela lealdade absoluta ao Estado. Entrou para a KGB, onde fez carreira em interrogatórios e operações clandestinas.',
        ],
      },
      {
        titulo: '2019, a ascensão',
        paragrafos: [
          'Em 2019, depois da morte do fundador, Petrikov assumiu a liderança das forças Barkov e transformou a organização em uma estrutura extremamente rígida.',
        ],
      },
    ],
    citacao: {
      texto: 'A União Soviética desapareceu. Seus inimigos continuam vivos. E eu ainda tenho contas a acertar.',
      autor: 'Dmitri Petrikov',
    },
  },
  {
    slug: 'grupo-barkov',
    tipo: 'Organização',
    nome: 'Grupo Barkov',
    chamada: 'Leais a um homem, não a um país',
    resumo: 'Divisão irregular das forças terrestres russas, formada em 1999 durante a anexação de Urzikstan e leal pessoalmente ao general Roman Barkov.',
    ficha: [
      { rotulo: 'Fundador', valor: 'General Roman Barkov, o “Novyy Korol”' },
      { rotulo: 'Fundação', valor: '1999' },
      { rotulo: 'Em ação', valor: '20 anos, de 1999 a 2019' },
      { rotulo: 'Alvo', valor: 'Urzikstan' },
      { rotulo: 'Situação oficial', valor: 'Inativa e repudiada' },
    ],
    secoes: [
      {
        titulo: 'Uma força dentro da força',
        paragrafos: [
          'O grupo nasceu em 1999, durante a anexação de Urzikstan. No papel, era uma divisão das forças terrestres russas. Na prática, respondia só ao general Roman Barkov.',
        ],
      },
      {
        titulo: 'O programa de armas químicas',
        paragrafos: ['Barkov passou por cima da cadeia de comando e ordenou um programa químico com três objetivos:'],
        itens: ['Não ser detectado', 'Atravessar equipamentos de proteção', 'Ser dez vezes mais letal'],
      },
    ],
  },
];
