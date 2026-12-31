export type Novidade = {
  slug: string;
  /** AAAA-MM-DD */
  data: string;
  titulo: string;
  resumo: string;
  paragrafos: string[];
  lista?: { titulo: string; itens: string[] };
  link?: { texto: string; href: string };
};

const todas: Novidade[] = [
  {
    slug: 'mod-de-estatisticas',
    data: '2026-12-23',
    titulo: 'Estamos fazendo um mod próprio de estatísticas',
    resumo: 'Ele vai registrar tiros, precisão e abates de cada jogador e publicar o resultado no Discord depois das missões.',
    paragrafos: [
      'O Guará Conflict está desenvolvendo um mod próprio para acompanhar o desempenho de todo mundo que joga no servidor.',
      'Depois de cada missão, o resumo vai direto para o Discord, com o ranking da partida. O mod ainda está em desenvolvimento e não tem data para entrar no servidor.',
    ],
    lista: {
      titulo: 'O que ele vai contar',
      itens: ['Tiros certos, tiros errados e a precisão de cada jogador', 'Abates por tipo de inimigo e por arma', 'Números por jogador, por esquadrão e por missão'],
    },
  },
  {
    slug: 'loja-no-ar',
    data: '2026-12-22',
    titulo: 'A loja do servidor está no ar',
    resumo: 'VIP em cinco níveis, patches e camiseta, com pagamento por Pix e entrega por ticket no Discord.',
    paragrafos: [
      'Agora dá para apoiar o servidor pelo site. São cinco níveis de VIP, os patches RHS e GRS e uma camiseta personalizada. Tudo é virtual e usado dentro do jogo.',
      'O pagamento é por Pix. Depois de pagar, abra um ticket no Discord com a referência do pedido e a equipe faz a entrega por lá.',
    ],
    link: { texto: 'Abrir a loja', href: '/loja' },
  },
  {
    slug: 'troca-de-mods',
    data: '2026-12-20',
    titulo: 'Troca de mods e servidor mais estável',
    resumo: 'Dois veículos novos, pacotes RHS e GRS atualizados e menos atraso nos comboios.',
    paragrafos: [
      'Atualizamos os pacotes do servidor para aguentar melhor as áreas de combate intenso. Os comboios ficaram com menos atraso e o inventário sincroniza melhor.',
    ],
    lista: {
      titulo: 'O que mudou',
      itens: ['Entraram o ACM A-10 Black Viper e o ACM BMP-3', 'Foram atualizados o RHS e o GRS - Modular Vests & Rigs', 'Um pacote de interface está em avaliação'],
    },
    link: { texto: 'Ver a lista de mods', href: '/mods' },
  },
];

/** Da mais recente para a mais antiga. */
export const novidades: Novidade[] = todas.toSorted((a, b) => b.data.localeCompare(a.data));
