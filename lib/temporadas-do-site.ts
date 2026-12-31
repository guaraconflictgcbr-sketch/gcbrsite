import 'server-only';
import { connection } from 'next/server';
import { banco } from '@/lib/db';
import { comDatas, type TemporadaComDatas } from '@/lib/temporada';
import { lerTemporadas } from '@/lib/temporadas-do-painel';

/** Para as páginas públicas: se o banco falhar, o site continua no ar com as datas do conteúdo. */
export async function temporadasDoSite(): Promise<TemporadaComDatas[]> {
  await connection();
  try {
    return await lerTemporadas(banco());
  } catch {
    console.error('Não deu para ler as datas das temporadas no banco. Usando as do conteúdo.');
    return comDatas();
  }
}
