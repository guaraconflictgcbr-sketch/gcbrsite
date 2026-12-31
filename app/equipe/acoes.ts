'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { botLigado } from '@/lib/ambiente';
import { avisarNovidade } from '@/lib/bot';
import { banco } from '@/lib/db';
import { situacoes, type Situacao, type TipoDeTarefa } from '@/lib/db/esquema';
import { nomeDaSituacao } from '@/lib/exibicao';
import { pedirAoBot } from '@/lib/fila-do-bot';
import { passarVip } from '@/lib/ligar-discord';
import { adicionarMods, apagarMod, mudarMod, type ResultadoDoMod } from '@/lib/mods';
import { apagarNovidade, salvarNovidade, type ErrosDaNovidade } from '@/lib/novidades';
import { buscarPedido, mudarSituacao } from '@/lib/pedidos';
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
    comBot: botLigado(),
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

/** Manda o bot tentar de novo o que falhou neste pedido. */
export async function refazerTarefa(dados: FormData): Promise<void> {
  await exigirEquipe();
  const tipos: Exclude<TipoDeTarefa, 'NOVIDADE'>[] = ['VIP', 'PAGAMENTO'];
  const tipo = tipos.find((t) => t === dados.get('tipo'));
  const pedido = await buscarPedido(banco(), String(dados.get('referencia') ?? ''));
  if (tipo && pedido && botLigado()) await pedirAoBot(banco(), tipo, pedido.id);
  revalidatePath('/equipe', 'layout');
}

/** A pessoa trocou de Discord e a equipe já tirou o cargo do antigo. */
export async function passarVipDeDiscord(dados: FormData): Promise<void> {
  await exigirEquipe();
  const pedido = await buscarPedido(banco(), String(dados.get('referencia') ?? ''));
  if (pedido) await passarVip(banco(), pedido.id, botLigado());
  revalidatePath('/equipe', 'layout');
}

// Novidades

export type RespostaDaNovidade = { ok: true; aviso: string } | { ok: false; erro: string; campos: ErrosDaNovidade } | null;

export async function gravarNovidade(_: RespostaDaNovidade, dados: FormData): Promise<RespostaDaNovidade> {
  const autor = await exigirEquipe();
  // O navegador manda cada quebra de linha como duas letras, e o campo conta uma.
  const texto = (nome: string) => String(dados.get(nome) ?? '').replace(/\r\n?/g, '\n');
  const id = texto('id') || null;
  const publicada = dados.get('publicada') === 'on';
  const r = await salvarNovidade(banco(), autor.id, id ? { id, lidoEm: texto('lidoEm') } : null, {
    titulo: texto('titulo'),
    data: texto('data'),
    resumo: texto('resumo'),
    texto: texto('texto'),
    linkTexto: texto('linkTexto'),
    linkEndereco: texto('linkEndereco'),
    publicada,
  });
  if (!r.ok) {
    if (r.erro === 'campos') return { ok: false, erro: 'Nada foi salvo. Confira os campos marcados.', campos: r.campos };
    const erro = r.erro === 'mudou' ? 'Outra pessoa mudou esta novidade enquanto você escrevia. Nada foi salvo. Copie o seu texto e recarregue a página.' : 'Esta novidade foi apagada por outra pessoa. Copie o texto e crie outra.';
    return { ok: false, erro, campos: {} };
  }
  const avisou = publicada && dados.get('avisar') === 'on' && botLigado() && (await avisarNovidade(banco(), r.id));
  revalidatePath('/', 'layout');
  if (!id) redirect(`/equipe/novidades/${r.id}?salva=1`);
  return { ok: true, aviso: `Salvo. ${publicada ? 'Já está no site.' : 'Está guardada, fora do site.'}${avisou ? ' O bot vai avisar no Discord.' : ''}` };
}

export async function removerNovidade(dados: FormData): Promise<void> {
  await exigirEquipe();
  await apagarNovidade(banco(), String(dados.get('id') ?? ''));
  revalidatePath('/', 'layout');
  redirect('/equipe/novidades');
}

// Mods

export type RespostaDoMod = ResultadoDoMod | null;

export async function incluirMods(_: RespostaDoMod, dados: FormData): Promise<RespostaDoMod> {
  const autor = await exigirEquipe();
  const r = await adicionarMods(banco(), autor.id, { nomes: String(dados.get('nomes') ?? ''), grupo: dados.get('grupo'), data: String(dados.get('data') ?? '') });
  if (r.ok) revalidatePath('/', 'layout');
  return r;
}

export async function gravarMod(_: RespostaDoMod, dados: FormData): Promise<RespostaDoMod> {
  const autor = await exigirEquipe();
  const id = String(dados.get('id') ?? '');
  const r = await mudarMod(banco(), autor.id, id, { nome: String(dados.get('nome') ?? ''), grupo: dados.get('grupo'), data: String(dados.get('data') ?? '') });
  if (r.ok) revalidatePath('/', 'layout');
  return r;
}

export async function removerMod(dados: FormData): Promise<void> {
  await exigirEquipe();
  await apagarMod(banco(), String(dados.get('id') ?? ''));
  revalidatePath('/', 'layout');
}
