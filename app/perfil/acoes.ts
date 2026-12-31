'use server';

import { revalidatePath } from 'next/cache';
import { salvarNickJogo } from '@/lib/conta';
import { banco } from '@/lib/db';
import { contaAtual } from '@/lib/sessao';

export type RespostaDoNick = { ok: true; nick: string } | { ok: false; erro: string } | null;

export async function salvarNick(_: RespostaDoNick, dados: FormData): Promise<RespostaDoNick> {
  const conta = await contaAtual();
  if (!conta) return { ok: false, erro: 'A sua sessão terminou. Entre de novo.' };
  const r = await salvarNickJogo(banco(), conta.id, dados.get('nickJogo'));
  if (r.ok) revalidatePath('/perfil');
  return r;
}
