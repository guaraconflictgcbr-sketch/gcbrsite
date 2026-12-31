export type NivelVip = 1 | 2 | 3 | 4 | 5;
export type Patente = 'Sargento' | 'Capitão' | 'Major' | 'Coronel' | 'General';

type Base = { id: string; nome: string; precoCentavos: number };
export type ProdutoVip = Base & { tipo: 'vip'; nivel: NivelVip; titulo: string; patente: Patente };
export type ProdutoItem = Base & { tipo: 'item'; descricao: string };
export type Produto = ProdutoVip | ProdutoItem;

export const DIAS_DE_VIP = 30;
export const MAXIMO_POR_ITEM = 20;

const vip = (nivel: NivelVip, titulo: string, patente: Patente, precoCentavos: number): ProdutoVip => ({
  tipo: 'vip',
  id: `vip-${nivel}`,
  nivel,
  titulo,
  nome: `VIP ${titulo}`,
  patente,
  precoCentavos,
});

export const vips: ProdutoVip[] = [
  vip(1, 'Mercenário', 'Sargento', 2500),
  vip(2, 'Especialista', 'Capitão', 5000),
  vip(3, 'Guardião', 'Major', 7500),
  vip(4, 'Legionário', 'Coronel', 10000),
  vip(5, 'Guará Wolf', 'General', 13000),
];

export const itens: ProdutoItem[] = [
  { tipo: 'item', id: 'patch-rhs', nome: 'Patch RHS', precoCentavos: 1500, descricao: 'O patch RHS da comunidade para o seu uniforme.' },
  { tipo: 'item', id: 'patch-grs', nome: 'Patch GRS', precoCentavos: 1500, descricao: 'O patch GRS da comunidade para o seu uniforme.' },
  { tipo: 'item', id: 'camiseta', nome: 'Camiseta personalizada', precoCentavos: 3000, descricao: 'A arte é combinada com você no ticket.' },
];

/** Uma linha da comparação. `true` é incluído e `false` não incluído, na ordem dos níveis. */
export type Beneficio = { nome: string; niveis: [Valor, Valor, Valor, Valor, Valor]; frase?: (valor: string) => string };
type Valor = boolean | string;

export const beneficios: Beneficio[] = [
  { nome: 'Patente', niveis: ['Sargento', 'Capitão', 'Major', 'Coronel', 'General'], frase: (v) => `Patente de ${v}` },
  { nome: 'Patches VIP', niveis: ['1', '2', '3', '3', '4'], frase: (v) => (v === '1' ? '1 patch VIP' : `${v} patches VIP`) },
  { nome: 'Nick holográfico no Discord', niveis: [true, true, true, true, true] },
  { nome: 'Bunker de comando no Discord', niveis: [false, true, true, true, true] },
  { nome: 'Bunker de comando no servidor', niveis: [false, false, true, true, true] },
  { nome: 'Camiseta personalizada', niveis: [false, false, 'Ou uma bandeira', true, true], frase: () => '1 camiseta personalizada ou 1 bandeira' },
  { nome: 'Votação VIP', niveis: [false, false, false, true, true] },
  { nome: 'Sorteios VIP', niveis: [false, false, false, true, true] },
  { nome: 'Tatuagem personalizada', niveis: [false, false, false, true, true] },
  { nome: 'Bandeira móvel personalizada', niveis: [false, false, false, false, true] },
];

/** O que um nível inclui, em frases, marcando o que muda em relação ao nível anterior. */
export function beneficiosDoNivel(nivel: NivelVip): { texto: string; novo: boolean }[] {
  return beneficios.flatMap((b) => {
    const valor = b.niveis[nivel - 1];
    if (!valor) return [];
    const texto = valor === true ? b.nome : (b.frase?.(valor) ?? valor);
    return [{ texto, novo: nivel > 1 && b.niveis[nivel - 2] !== valor }];
  });
}

const porId = new Map<string, Produto>([...vips, ...itens].map((p) => [p.id, p]));
export const produto = (id: string): Produto | undefined => porId.get(id);
export const vipDoNivel = (nivel: number): ProdutoVip | undefined => vips.find((v) => v.nivel === nivel);
