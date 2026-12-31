'use server';

import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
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

/** Apaga a sessão no banco e os cookies dela. */
export async function sair() {
  await auth().api.signOut({ headers: await headers() });
  const guardados = await cookies();
  for (const { name } of guardados.getAll()) {
    if (name.includes('guara.session')) guardados.set(name, '', { path: '/', maxAge: 0, httpOnly: true, sameSite: 'lax', secure: name.startsWith('__Secure-') });
  }
  redirect('/');
}
