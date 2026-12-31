import 'server-only';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { auth } from '@/lib/auth';
import { buscarConta, type Conta } from '@/lib/conta';
import { banco } from '@/lib/db';

/** A conta de quem está acessando, ou null. Uma consulta por requisição. */
export const contaAtual = cache(async (): Promise<Conta | null> => {
  const cabecalhos = await headers();
  if (!cabecalhos.get('cookie')?.includes('guara.session_token')) return null;
  const sessao = await auth().api.getSession({ headers: cabecalhos });
  return sessao ? buscarConta(banco(), sessao.user.id) : null;
});

export async function exigirConta(voltar: string): Promise<Conta> {
  return (await contaAtual()) ?? redirect(`/entrar?voltar=${encodeURIComponent(voltar)}`);
}

/** Para quem não é da equipe, o painel responde como se não existisse. */
export async function exigirEquipe(): Promise<Conta> {
  const conta = await contaAtual();
  return conta?.equipe ? conta : notFound();
}
