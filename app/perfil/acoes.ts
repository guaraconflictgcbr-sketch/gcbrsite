'use server';

import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { salvarDadosDoJogo } from '@/lib/conta';
import { banco } from '@/lib/db';
import { desligarDiscord } from '@/lib/ligar-discord';
import { contaAtual } from '@/lib/sessao';

type Escrito = { nick: string; id: string };
export type RespostaDosDados = ({ ok: true } & Escrito) | { ok: false; erros: { nick?: string; id?: string; geral?: string }; /** Volta para a tela, para a pessoa corrigir sem digitar tudo de novo. */ escrito: Escrito } | null;

export async function salvarJogo(_: RespostaDosDados, dados: FormData): Promise<RespostaDosDados> {
  const escrito = { nick: String(dados.get('nickJogo') ?? '').slice(0, 80), id: String(dados.get('idJogo') ?? '').slice(0, 80) };
  const conta = await contaAtual();
  if (!conta) return { ok: false, erros: { geral: 'A sua sessão terminou. Entre de novo.' }, escrito };
  const r = await salvarDadosDoJogo(banco(), conta.id, escrito);
  if (!r.ok) return { ...r, escrito };
  revalidatePath('/perfil');
  return r;
}

export async function desconectarDiscord(): Promise<void> {
  const sessao = await auth().api.getSession({ headers: await headers() });
  if (!sessao) redirect('/entrar');
  await desligarDiscord(banco(), sessao.user.id, sessao.session.id);
  revalidatePath('/perfil');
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
