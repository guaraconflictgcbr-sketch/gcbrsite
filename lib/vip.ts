import { DIAS_DE_VIP } from '@/content/produtos';
import { DIA_MS, diaEmBrasilia } from '@/lib/datas';

export type CompraDeVip = { nivel: number; pagoEm: Date };
export type Vip = { nivel: number; venceEm: Date; ativo: boolean; /** Dias de calendário até vencer, em Brasília. */ faltam: number };

const PRAZO = DIAS_DE_VIP * DIA_MS;

/**
 * O VIP sai das compras pagas, sem nada gravado à parte.
 * Mesmo nível ainda ativo soma 30 dias. Nível diferente ou já vencido recomeça.
 */
export function calcularVip(compras: CompraDeVip[], agora: Date): Vip | null {
  let nivel = 0;
  let vence = 0;
  for (const compra of compras.toSorted((a, b) => a.pagoEm.getTime() - b.pagoEm.getTime())) {
    const pago = compra.pagoEm.getTime();
    vence = (compra.nivel === nivel && vence > pago ? vence : pago) + PRAZO;
    nivel = compra.nivel;
  }
  if (!nivel) return null;
  const venceEm = new Date(vence);
  const ativo = vence > agora.getTime();
  return { nivel, venceEm, ativo, faltam: ativo ? diaEmBrasilia(venceEm) - diaEmBrasilia(agora) : 0 };
}
