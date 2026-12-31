import 'server-only';
import { connection } from 'next/server';
import { cache } from 'react';
import { banco } from '@/lib/db';
import { lerMods, type GrupoDeMods } from '@/lib/mods';
import { novidadePublicada, novidadesPublicadas, type Novidade } from '@/lib/novidades';

/** Se o banco falhar, a página abre sem essa parte. `null` quer dizer que não deu para ler. */
async function ler<T>(oque: string, leitura: () => Promise<T>): Promise<T | null> {
  await connection();
  try {
    return await leitura();
  } catch {
    console.error(`Não deu para ler ${oque} no banco.`);
    return null;
  }
}

export const novidadesDoSite = (limite?: number): Promise<Novidade[] | null> => ler('as novidades', () => novidadesPublicadas(banco(), limite));
export const modsDoSite = (): Promise<GrupoDeMods[] | null> => ler('os mods', () => lerMods(banco()));

/** Uma consulta por acesso, dividida entre a página e a prévia dela. */
export const novidadeDoSite = cache(async (slug: string): Promise<Novidade | null> => {
  await connection();
  return novidadePublicada(banco(), slug);
});
