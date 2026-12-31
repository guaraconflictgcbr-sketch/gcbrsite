import { beforeAll, describe, expect, it } from 'vitest';
import type { Banco } from '@/lib/db';
import { comDatas, situacaoDaTemporada, temporadaEmDestaque } from '@/lib/temporada';
import { lerTemporadas, salvarDias } from '@/lib/temporadas-do-painel';
import { bancoDeTeste, novaConta } from '../apoio/banco';

/** Horário de Brasília, que é UTC-3. */
const brasilia = (texto: string) => new Date(`${texto}-03:00`);

describe('temporada pela data', () => {
  const [egito, leste] = comDatas() as [ReturnType<typeof comDatas>[0], ReturnType<typeof comDatas>[0]];

  it('conta o primeiro dia', () => {
    expect(situacaoDaTemporada(egito, brasilia('2026-12-07T00:00:00'))).toEqual({ estado: 'atual', dia: 1, total: 25, faltam: 25 });
  });

  it('ainda não começou um minuto antes, mesmo já sendo o dia seguinte em UTC', () => {
    expect(situacaoDaTemporada(egito, brasilia('2026-12-06T23:59:00'))).toEqual({ estado: 'futura', faltam: 1 });
  });

  it('conta o último dia até o fim', () => {
    expect(situacaoDaTemporada(egito, brasilia('2026-12-31T23:59:59'))).toEqual({ estado: 'atual', dia: 25, total: 25, faltam: 1 });
  });

  it('vira para a seguinte à meia-noite de Brasília', () => {
    expect(temporadaEmDestaque(brasilia('2026-12-31T23:59:59')).temporada.nome).toBe(egito.nome);
    const virada = temporadaEmDestaque(brasilia('2027-01-01T00:00:00'));
    expect(virada.temporada.nome).toBe(leste.nome);
    expect(virada.situacao).toMatchObject({ estado: 'atual', dia: 1 });
    expect(virada.proximas.map((t) => t.nome)).toEqual(['Beach War']);
  });

  it('sem temporada em andamento, mostra a próxima ou a última', () => {
    const antes = temporadaEmDestaque(brasilia('2026-11-01T12:00:00'));
    expect([antes.temporada.nome, antes.situacao.estado, antes.proximas.length]).toEqual(['Egito', 'futura', 2]);
    const depois = temporadaEmDestaque(brasilia('2028-01-01T12:00:00'));
    expect([depois.temporada.nome, depois.situacao.estado]).toEqual(['Beach War', 'encerrada']);
  });
});

describe('dias até a próxima temporada, pelo painel', () => {
  let db: Banco;
  let autor: string;
  const agora = brasilia('2026-12-31T22:30:00');
  beforeAll(async () => {
    db = await bancoDeTeste();
    autor = (await novaConta(db, { equipe: true })).id;
  });
  const faltam = async (quando: Date) => {
    const { situacao, temporada, proximas } = temporadaEmDestaque(quando, await lerTemporadas(db));
    return [temporada.nome, situacao.estado === 'atual' && situacao.faltam, proximas[0]?.inicio];
  };

  it('sem nada salvo, usa as datas do conteúdo', async () => {
    expect(await faltam(agora)).toEqual(['Egito', 1, '2027-01-01']);
  });

  it('salva os dias, e a contagem desce sozinha até virar a temporada', async () => {
    expect(await salvarDias(db, autor, { 2: '5' }, agora)).toEqual({ ok: true });
    expect(await faltam(agora)).toEqual(['Egito', 5, '2027-01-05']);
    expect(await faltam(brasilia('2027-01-03T08:00:00'))).toEqual(['Egito', 2, '2027-01-05']);
    expect(await faltam(brasilia('2027-01-05T00:00:00'))).toEqual(['Leste Europeu', 33, '2027-02-07']);
  });

  it('pode começar hoje, e dá para desfazer no mesmo dia', async () => {
    await salvarDias(db, autor, { 2: 0 }, agora);
    expect((await faltam(agora))[0]).toBe('Leste Europeu');
    await salvarDias(db, autor, { 2: 1 }, agora);
    expect(await faltam(agora)).toEqual(['Egito', 1, '2027-01-01']);
  });

  it('muda as duas próximas de uma vez e mantém a ordem entre elas', async () => {
    expect(await salvarDias(db, autor, { 2: 60, 3: 90 }, agora)).toEqual({ ok: true });
    expect(await salvarDias(db, autor, { 2: 90 }, agora)).toMatchObject({ ok: false, numero: 3 });
    expect(await salvarDias(db, autor, { 2: 10, 3: 10 }, agora)).toMatchObject({ ok: false, numero: 3 });
    expect((await lerTemporadas(db)).map((t) => t.inicio)).toEqual(['2026-12-07', '2027-03-01', '2027-03-31']);
  });

  it.each(['', '-1', '1.5', 'abc', '366', -1, 1.5, 366, null])('recusa %j sem mudar nada', async (valor) => {
    const antes = await lerTemporadas(db);
    expect(await salvarDias(db, autor, { 2: valor }, agora)).toMatchObject({ ok: false, numero: 2 });
    expect(await lerTemporadas(db)).toEqual(antes);
  });

  it('não mexe em temporada que já passou', async () => {
    await salvarDias(db, autor, { 1: 3 }, agora);
    expect((await lerTemporadas(db))[0]!.inicio).toBe('2026-12-07');
  });
});
