import { DIAS_DA_ULTIMA, temporadas, type Temporada } from '@/content/temporadas';
import { dataDe, diaDe, diaEmBrasilia } from '@/lib/datas';

/** `fim` é o dia em que a temporada dá lugar à seguinte. Já não conta como parte dela. */
export type TemporadaComDatas = Temporada & { fim: string };
export type Inicios = Record<number, string>;

/** Junta o conteúdo com as datas escolhidas no painel. */
export function comDatas(inicios: Inicios = {}, lista: Temporada[] = temporadas): TemporadaComDatas[] {
  const datas = lista.map((t) => inicios[t.numero] ?? t.inicio);
  return lista.map((t, i) => {
    const inicio = datas[i]!;
    return { ...t, inicio, fim: datas[i + 1] ?? dataDe(diaDe(inicio) + DIAS_DA_ULTIMA) };
  });
}

export type SituacaoDaTemporada =
  | { estado: 'futura'; faltam: number }
  | { estado: 'atual'; dia: number; total: number; faltam: number }
  | { estado: 'encerrada' };

export function situacaoDaTemporada(temporada: TemporadaComDatas, agora: Date): SituacaoDaTemporada {
  const hoje = diaEmBrasilia(agora);
  const inicio = diaDe(temporada.inicio);
  const fim = diaDe(temporada.fim);
  if (hoje < inicio) return { estado: 'futura', faltam: inicio - hoje };
  if (hoje >= fim) return { estado: 'encerrada' };
  return { estado: 'atual', dia: hoje - inicio + 1, total: fim - inicio, faltam: fim - hoje };
}

/** A temporada que abre o site: a atual, senão a próxima, senão a última que terminou. */
export function temporadaEmDestaque(agora: Date, lista: TemporadaComDatas[] = comDatas()) {
  const comSituacao = lista.map((temporada) => ({ temporada, situacao: situacaoDaTemporada(temporada, agora) }));
  const destaque =
    comSituacao.find((t) => t.situacao.estado === 'atual') ??
    comSituacao.find((t) => t.situacao.estado === 'futura') ??
    comSituacao.at(-1)!;
  const proximas = comSituacao.filter((t) => t.situacao.estado === 'futura' && t !== destaque).map((t) => t.temporada);
  return { ...destaque, proximas };
}

export const MAXIMO_DE_DIAS = 365;

/** As que ainda dá para mudar no painel. Inclui a que começou hoje, para desfazer um engano. */
export const temporadasAjustaveis = (lista: TemporadaComDatas[], agora: Date): (TemporadaComDatas & { faltam: number })[] =>
  lista
    .slice(1)
    .map((t) => ({ ...t, faltam: diaDe(t.inicio) - diaEmBrasilia(agora) }))
    .filter((t) => t.faltam >= 0);
