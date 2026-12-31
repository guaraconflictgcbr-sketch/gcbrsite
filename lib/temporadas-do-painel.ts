import type { Banco } from '@/lib/db';
import { temporadaInicio } from '@/lib/db/esquema';
import { dataDe, diaDe, diaEmBrasilia } from '@/lib/datas';
import { comDatas, MAXIMO_DE_DIAS, temporadasAjustaveis, type TemporadaComDatas } from '@/lib/temporada';

export async function lerTemporadas(db: Banco): Promise<TemporadaComDatas[]> {
  const linhas = await db.select({ numero: temporadaInicio.numero, inicio: temporadaInicio.inicio }).from(temporadaInicio);
  return comDatas(Object.fromEntries(linhas.map((l) => [l.numero, l.inicio])));
}

export type ResultadoDosDias = { ok: true } | { ok: false; numero: number; erro: string };

/**
 * Recebe quantos dias faltam para cada temporada e guarda a data. Assim a contagem desce sozinha.
 * Quem chama precisa ter conferido que o autor é da equipe.
 */
export async function salvarDias(db: Banco, autorId: string, dias: Record<number, unknown>, agora = new Date()): Promise<ResultadoDosDias> {
  return db.transaction(async (tx): Promise<ResultadoDosDias> => {
    const lista = await lerTemporadas(tx);
    const hoje = diaEmBrasilia(agora);
    const mudancas: { numero: number; inicio: string }[] = [];
    for (const t of temporadasAjustaveis(lista, agora)) {
      const valor = dias[t.numero];
      if (valor === undefined) continue;
      const n = typeof valor === 'string' && /^\d{1,3}$/.test(valor.trim()) ? Number(valor) : valor;
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > MAXIMO_DE_DIAS) {
        return { ok: false, numero: t.numero, erro: `Use um número inteiro de 0 a ${MAXIMO_DE_DIAS}.` };
      }
      mudancas.push({ numero: t.numero, inicio: dataDe(hoje + n) });
    }
    const novas = lista.map((t) => ({ ...t, inicio: mudancas.find((m) => m.numero === t.numero)?.inicio ?? t.inicio }));
    for (const [i, t] of novas.entries()) {
      const anterior = novas[i - 1];
      if (anterior && diaDe(t.inicio) <= diaDe(anterior.inicio)) {
        return { ok: false, numero: t.numero, erro: `A temporada ${t.numero} precisa começar depois da ${anterior.numero}.` };
      }
    }
    for (const m of mudancas) {
      const dados = { inicio: m.inicio, autorId, atualizadoEm: agora };
      await tx.insert(temporadaInicio).values({ numero: m.numero, ...dados }).onConflictDoUpdate({ target: temporadaInicio.numero, set: dados });
    }
    return { ok: true };
  });
}
