import { asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Banco } from '@/lib/db';
import { gruposDeMod, mod, type GrupoDeMod } from '@/lib/db/esquema';
import { dataValida } from '@/lib/novidades';

export type Mod = { id: string; nome: string; data: string | null };
export type GrupoDeMods = { id: string; grupo: GrupoDeMod; titulo: string; mods: Mod[] };

export const LIMITE_DO_NOME = 80;
export const LIMITE_POR_VEZ = 50;

export const titulosDosGrupos: Record<GrupoDeMod, { id: string; titulo: string }> = {
  ADICIONADO: { id: 'adicionados', titulo: 'Adicionados' },
  ATUALIZADO: { id: 'atualizados', titulo: 'Atualizados' },
  REMOVIDO: { id: 'removidos', titulo: 'Removidos' },
  EM_TESTE: { id: 'em-teste', titulo: 'Em teste' },
};

/** Os quatro grupos, na ordem da página. Em cada um, os mais recentes primeiro. */
export async function lerMods(db: Banco): Promise<GrupoDeMods[]> {
  const linhas = await db
    .select({ id: mod.id, nome: mod.nome, grupo: mod.grupo, data: mod.data })
    .from(mod)
    .orderBy(sql`${mod.data} desc nulls last`, asc(sql`lower(${mod.nome})`));
  return gruposDeMod.map((grupo) => ({
    ...titulosDosGrupos[grupo],
    grupo,
    mods: linhas.filter((l) => l.grupo === grupo).map(({ id, nome, data }) => ({ id, nome, data })),
  }));
}

const nome = z
  .string()
  .transform((v) => v.replace(/\s+/g, ' ').trim())
  .pipe(z.string().min(1, 'Escreva o nome do mod.').max(LIMITE_DO_NOME, `Cada nome pode ter até ${LIMITE_DO_NOME} letras.`));
const comum = { grupo: z.enum(gruposDeMod, 'Escolha o grupo.'), data: z.string().refine((d) => !d || dataValida(d), 'Essa data não existe.') };

export type ResultadoDoMod = { ok: true; novos: number; movidos: number } | { ok: false; erro: string };

const primeiroErro = (erro: z.ZodError): ResultadoDoMod => ({ ok: false, erro: erro.issues[0]?.message ?? 'Confira os campos.' });

/** Um nome por linha. Um mod que já está na lista só muda de grupo e de data. */
export async function adicionarMods(db: Banco, autorId: string, dados: { nomes: string; grupo: unknown; data: unknown }, agora = new Date()): Promise<ResultadoDoMod> {
  const linhas = dados.nomes.split(/\r?\n/).filter((l) => l.trim());
  if (linhas.length > LIMITE_POR_VEZ) return { ok: false, erro: `Adicione até ${LIMITE_POR_VEZ} mods por vez.` };
  const lido = z.object({ nomes: z.array(nome).min(1, 'Escreva o nome do mod.'), ...comum }).safeParse({ ...dados, nomes: linhas });
  if (!lido.success) return primeiroErro(lido.error);
  const { grupo, data } = lido.data;
  const unicos = new Map(lido.data.nomes.map((n) => [n.toLowerCase(), n]));
  return db.transaction(async (tx): Promise<ResultadoDoMod> => {
    let novos = 0;
    for (const n of unicos.values()) {
      const valores = { grupo, data: data || null, autorId, atualizadoEm: agora };
      const criado = await tx.insert(mod).values({ nome: n, ...valores, criadoEm: agora }).onConflictDoNothing().returning({ id: mod.id });
      if (criado.length) novos += 1;
      else await tx.update(mod).set(valores).where(eq(sql`lower(${mod.nome})`, n.toLowerCase()));
    }
    return { ok: true, novos, movidos: unicos.size - novos };
  });
}

export async function mudarMod(db: Banco, autorId: string, id: string, dados: { nome: unknown; grupo: unknown; data: unknown }, agora = new Date()): Promise<ResultadoDoMod> {
  const lido = z.object({ nome, ...comum }).safeParse(dados);
  if (!lido.success) return primeiroErro(lido.error);
  const sumiu: ResultadoDoMod = { ok: false, erro: 'Esse mod não está mais na lista. Recarregue a página.' };
  if (!z.uuid().safeParse(id).success) return sumiu;
  return db.transaction(async (tx): Promise<ResultadoDoMod> => {
    const [igual] = await tx.select({ id: mod.id }).from(mod).where(eq(sql`lower(${mod.nome})`, lido.data.nome.toLowerCase()));
    if (igual && igual.id !== id) return { ok: false, erro: 'Já existe um mod com esse nome.' };
    const mudou = await tx
      .update(mod)
      .set({ nome: lido.data.nome, grupo: lido.data.grupo, data: lido.data.data || null, autorId, atualizadoEm: agora })
      .where(eq(mod.id, id))
      .returning({ id: mod.id });
    return mudou.length ? { ok: true, novos: 0, movidos: 1 } : sumiu;
  });
}

export async function apagarMod(db: Banco, id: string): Promise<boolean> {
  if (!z.uuid().safeParse(id).success) return false;
  return (await db.delete(mod).where(eq(mod.id, id)).returning({ id: mod.id })).length > 0;
}
