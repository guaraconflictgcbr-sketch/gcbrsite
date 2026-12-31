import { describe, expect, it } from 'vitest';
import { DIA_MS } from '@/lib/datas';
import { calcularVip } from '@/lib/vip';

const base = new Date('2027-01-10T15:00:00Z');
const em = (dias: number) => new Date(base.getTime() + dias * DIA_MS);
const compra = (nivel: number, dia: number) => ({ nivel, pagoEm: em(dia) });

describe('cálculo do VIP', () => {
  it('sem compra paga, não há VIP', () => expect(calcularVip([], base)).toBeNull());

  it('começa na confirmação e vale 30 dias', () => {
    expect(calcularVip([compra(3, 0)], base)).toEqual({ nivel: 3, venceEm: em(30), ativo: true, faltam: 30 });
  });

  it('renovar com 10 dias restantes deixa o vencimento 40 dias à frente', () => {
    expect(calcularVip([compra(3, 0), compra(3, 20)], em(20))).toMatchObject({ venceEm: em(60), faltam: 40 });
  });

  it('comprar depois de vencer recomeça da confirmação', () => {
    expect(calcularVip([compra(3, 0), compra(3, 45)], em(45))).toMatchObject({ venceEm: em(75), faltam: 30 });
  });

  it('trocar de nível substitui e recomeça em 30 dias', () => {
    expect(calcularVip([compra(3, 0), compra(5, 10)], em(10))).toMatchObject({ nivel: 5, venceEm: em(40), faltam: 30 });
  });

  it('não depende da ordem em que as compras chegam', () => {
    const compras = [compra(3, 20), compra(5, 25), compra(3, 0)];
    expect(calcularVip(compras, em(26))).toEqual(calcularVip(compras.toReversed(), em(26)));
  });

  it('cancelar cada compra desfaz só o efeito dela', () => {
    const primeira = compra(3, 0), renovacao = compra(3, 20), troca = compra(5, 25);
    expect(calcularVip([primeira], em(26))).toMatchObject({ nivel: 3, venceEm: em(30) });
    expect(calcularVip([primeira, renovacao], em(26))).toMatchObject({ nivel: 3, venceEm: em(60) });
    expect(calcularVip([renovacao, troca], em(26))).toMatchObject({ nivel: 5, venceEm: em(55) });
  });

  it('vence sozinho no horário exato', () => {
    expect(calcularVip([compra(3, 0)], new Date(em(30).getTime() - 1))).toMatchObject({ ativo: true, faltam: 0 });
    expect(calcularVip([compra(3, 0)], em(30))).toMatchObject({ ativo: false, faltam: 0 });
  });

  it('conta os dias pelo calendário de Brasília', () => {
    const pagoEm = new Date('2027-01-10T23:30:00-03:00');
    expect(calcularVip([{ nivel: 1, pagoEm }], new Date('2027-02-06T00:10:00-03:00'))).toMatchObject({ faltam: 3 });
    expect(calcularVip([{ nivel: 1, pagoEm }], new Date('2027-02-06T23:50:00-03:00'))).toMatchObject({ faltam: 3 });
  });
});
