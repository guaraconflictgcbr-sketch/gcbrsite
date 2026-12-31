'use server';

import { revalidatePath } from 'next/cache';
import { banco } from '@/lib/db';
import { situacoes, type Situacao } from '@/lib/db/esquema';
import { nomeDaSituacao } from '@/lib/exibicao';
import { mudarSituacao } from '@/lib/pedidos';
import { exigirEquipe } from '@/lib/sessao';
import { salvarDias, type ResultadoDosDias } from '@/lib/temporadas-do-painel';

export type RespostaDaMudanca = { erro: string } | null;

const situacao = (valor: FormDataEntryValue | null): Situacao | undefined => situacoes.find((s) => s === valor);

export async function mudarPedido(_: RespostaDaMudanca, dados: FormData): Promise<RespostaDaMudanca> {
  const autor = await exigirEquipe();
  const de = situacao(dados.get('de'));
  const para = situacao(dados.get('para'));
  if (!de || !para) return { erro: 'Não entendi a mudança. Recarregue a página.' };
  const r = await mudarSituacao(banco(), autor, {
    referencia: String(dados.get('referencia') ?? ''),
    de,
    para,
    motivo: String(dados.get('motivo') ?? ''),
  });
  if (!r.ok && r.erro === 'motivo') return { erro: 'Escreva o motivo do cancelamento.' };
  revalidatePath('/equipe', 'layout');
  if (r.ok) return null;
  if (r.erro === 'situacao') return { erro: `Nada foi mudado: o pedido já estava como “${nomeDaSituacao[r.atual]}”.` };
  return { erro: 'Pedido não encontrado.' };
}

export type RespostaDosDias = ResultadoDosDias | null;

export async function mudarDias(_: RespostaDosDias, dados: FormData): Promise<RespostaDosDias> {
  const autor = await exigirEquipe();
  const dias: Record<number, unknown> = {};
  for (const [nome, valor] of dados) {
    const numero = /^temporada-(\d{1,3})$/.exec(nome)?.[1];
    if (numero) dias[Number(numero)] = valor;
  }
  const r = await salvarDias(banco(), autor.id, dias);
  if (r.ok) revalidatePath('/', 'layout');
  return r;
}
