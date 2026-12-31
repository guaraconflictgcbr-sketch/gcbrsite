import type { Situacao } from '@/lib/db/esquema';
import { reais } from '@/lib/dinheiro';
import { mostrarReferencia } from '@/lib/referencia';

export const nomeDaSituacao: Record<Situacao, string> = {
  AGUARDANDO: 'Aguardando pagamento',
  PAGO: 'Pago',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
};

type Itens = { nome: string; quantidade: number }[];

export const descreverItens = (itens: Itens): string => itens.map((i) => (i.quantidade > 1 ? `${i.quantidade}x ${i.nome}` : i.nome)).join(', ');

/** Texto para colar no ticket. Não leva o nome real, porque mais gente pode ler o canal. */
export function mensagemDoTicket(p: { referencia: string; itens: Itens; totalCentavos: number; discordNick: string; nickJogo: string }): string {
  return [
    `Pedido ${mostrarReferencia(p.referencia)}`,
    `Itens: ${descreverItens(p.itens)}`,
    `Valor: ${reais(p.totalCentavos)}`,
    `Discord: ${p.discordNick}`,
    `Nick no jogo: ${p.nickJogo}`,
    'Vou mandar o comprovante do Pix aqui.',
  ].join('\n');
}
