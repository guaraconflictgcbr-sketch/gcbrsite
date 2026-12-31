import { and, desc, eq, like, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Banco } from '@/lib/db';
import { novidade } from '@/lib/db/esquema';

export type Novidade = typeof novidade.$inferSelect;

const DATA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const dataValida = (data: string): boolean => {
  const instante = DATA.test(data) ? Date.parse(`${data}T00:00:00Z`) : NaN;
  return !Number.isNaN(instante) && new Date(instante).toISOString().slice(0, 10) === data;
};

/** Página do próprio site ou endereço https. Barra invertida fica de fora porque o navegador a lê como barra. */
export function enderecoValido(endereco: string): boolean {
  if (/[\\\s]/.test(endereco)) return false;
  if (endereco.startsWith('/')) return !endereco.startsWith('//');
  return endereco.startsWith('https://') && URL.canParse(endereco);
}

const LIMITES = { titulo: 90, resumo: 220, texto: 8000, linkTexto: 40, linkEndereco: 300 };
const campo = (nome: keyof typeof LIMITES) => z.string().trim().max(LIMITES[nome], `Use até ${LIMITES[nome]} letras.`);

const entrada = z
  .object({
    titulo: campo('titulo').min(1, 'Escreva o título.'),
    data: z.string().refine(dataValida, 'Escolha a data.'),
    resumo: campo('resumo').min(1, 'Escreva o resumo.'),
    texto: campo('texto').min(1, 'Escreva o texto.'),
    linkTexto: campo('linkTexto'),
    linkEndereco: campo('linkEndereco'),
    publicada: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (d.linkEndereco && !d.linkTexto) ctx.addIssue({ code: 'custom', path: ['linkTexto'], message: 'Escreva o texto do botão.' });
    if (d.linkTexto && !d.linkEndereco) ctx.addIssue({ code: 'custom', path: ['linkEndereco'], message: 'Escreva o endereço do botão.' });
    if (d.linkEndereco && !enderecoValido(d.linkEndereco)) {
      ctx.addIssue({ code: 'custom', path: ['linkEndereco'], message: 'Use uma página do site, como /loja, ou um endereço que comece com https://.' });
    }
  });

export type CampoDaNovidade = keyof z.input<typeof entrada>;
export type ErrosDaNovidade = Partial<Record<CampoDaNovidade, string>>;
export type ResultadoDaNovidade = { ok: true; id: string } | { ok: false; erro: 'inexistente' | 'mudou' } | { ok: false; erro: 'campos'; campos: ErrosDaNovidade };

export const slugDe = (titulo: string): string =>
  titulo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '') || 'novidade';

const recentes = [desc(novidade.data), desc(novidade.criadoEm)];

export const novidadesPublicadas = (db: Banco, limite = 100): Promise<Novidade[]> =>
  db.select().from(novidade).where(eq(novidade.publicada, true)).orderBy(...recentes).limit(limite);

export const todasAsNovidades = (db: Banco): Promise<Novidade[]> => db.select().from(novidade).orderBy(...recentes).limit(200);

export async function novidadePublicada(db: Banco, slug: string): Promise<Novidade | null> {
  const [n] = await db.select().from(novidade).where(and(eq(novidade.slug, slug), eq(novidade.publicada, true)));
  return n ?? null;
}

export async function novidadePorId(db: Banco, id: string): Promise<Novidade | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const [n] = await db.select().from(novidade).where(eq(novidade.id, id));
  return n ?? null;
}

/**
 * Cria, ou muda quando `alvo` vem preenchido. `lidoEm` é o `atualizadoEm` que a pessoa tinha na tela: se outra salvou depois,
 * nada é gravado. Quem chama precisa ter conferido que o autor é da equipe.
 */
export async function salvarNovidade(db: Banco, autorId: string, alvo: { id: string; lidoEm: string } | null, dados: unknown, agora = new Date()): Promise<ResultadoDaNovidade> {
  const lido = entrada.safeParse(dados);
  if (!lido.success) {
    const campos: ErrosDaNovidade = {};
    for (const { path, message } of lido.error.issues) campos[path[0] as CampoDaNovidade] ??= message;
    return { ok: false, erro: 'campos', campos };
  }
  const valores = { ...lido.data, linkTexto: lido.data.linkTexto || null, linkEndereco: lido.data.linkEndereco || null, autorId, atualizadoEm: agora };

  if (alvo) {
    const atual = await novidadePorId(db, alvo.id);
    if (!atual) return { ok: false, erro: 'inexistente' };
    // O banco guarda microssegundos e a tela só milissegundos.
    const mesma = sql`date_trunc('milliseconds', ${novidade.atualizadoEm}) = ${alvo.lidoEm}::timestamptz`;
    if (Number.isNaN(Date.parse(alvo.lidoEm))) return { ok: false, erro: 'mudou' };
    const [mudou] = await db.update(novidade).set(valores).where(and(eq(novidade.id, atual.id), mesma)).returning({ id: novidade.id });
    return mudou ? { ok: true, id: mudou.id } : { ok: false, erro: 'mudou' };
  }

  const base = slugDe(valores.titulo);
  // Repete quando outra pessoa usa o mesmo endereço no mesmo instante.
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const usados = await db.select({ slug: novidade.slug }).from(novidade).where(or(eq(novidade.slug, base), like(novidade.slug, `${base}-%`)));
    const ocupado = new Set(usados.map((u) => u.slug));
    let slug = base;
    for (let n = 2; ocupado.has(slug); n++) slug = `${base}-${n}`;
    const [criada] = await db.insert(novidade).values({ ...valores, slug, criadoEm: agora }).onConflictDoNothing({ target: novidade.slug }).returning({ id: novidade.id });
    if (criada) return { ok: true, id: criada.id };
  }
  throw new Error('Não consegui escolher um endereço para a novidade.');
}

export async function apagarNovidade(db: Banco, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  return (await db.delete(novidade).where(eq(novidade.id, id)).returning({ id: novidade.id })).length > 0;
}
