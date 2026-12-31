'use server';

import { revalidatePath } from 'next/cache';
import { botLigado } from '@/lib/ambiente';
import { pedirTicket } from '@/lib/bot';
import { banco } from '@/lib/db';
import { buscarPedido } from '@/lib/pedidos';
import { contaAtual } from '@/lib/sessao';

export type RespostaDoTicket = { erro: string } | null;

export async function abrirTicket(_: RespostaDoTicket, dados: FormData): Promise<RespostaDoTicket> {
  const conta = await contaAtual();
  if (!conta) return { erro: 'A sua sessão terminou. Entre de novo.' };
  const pedido = await buscarPedido(banco(), String(dados.get('referencia') ?? ''), conta.id);
  if (!pedido || !botLigado()) return { erro: 'Não deu para pedir o ticket. Recarregue a página.' };
  const r = await pedirTicket(banco(), pedido.id);
  revalidatePath('/pedidos', 'layout');
  if (r === 'limite') return { erro: 'Este pedido já abriu muitos tickets. Fale com a equipe no Discord.' };
  if (r === 'semDiscord') return { erro: 'Conecte o Discord à sua conta para o bot abrir o ticket.' };
  if (r === 'situacao') return { erro: 'Este pedido já foi encerrado.' };
  return null;
}
