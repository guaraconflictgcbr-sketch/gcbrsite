'use server';

import { banco } from '@/lib/db';
import { criarPedido, type ErroDoPedido } from '@/lib/pedidos';
import { mostrarReferencia } from '@/lib/referencia';
import { contaAtual } from '@/lib/sessao';

export type RespostaDoFechamento = { ok: true; caminho: string } | { ok: false; erro: ErroDoPedido | { tipo: 'sessao' } };

export async function fecharPedido(dados: unknown): Promise<RespostaDoFechamento> {
  const conta = await contaAtual();
  if (!conta) return { ok: false, erro: { tipo: 'sessao' } };
  const r = await criarPedido(banco(), conta, dados);
  return r.ok ? { ok: true, caminho: `/pedidos/${mostrarReferencia(r.referencia)}` } : r;
}
