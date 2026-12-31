import { describe, expect, it } from 'vitest';
import { comHora, dataDe, diaDe, porExtenso, porExtensoComAno } from '@/lib/datas';

describe('datas', () => {
  it('escreve o primeiro dia do mês como ordinal, e só ele', () => {
    expect(['2027-01-01', '2027-01-07', '2027-02-11', '2027-03-31'].map(porExtenso)).toEqual(['1º de janeiro', '7 de janeiro', '11 de fevereiro', '31 de março']);
    expect(porExtensoComAno('2027-01-01')).toBe('1º de janeiro de 2027');
  });

  it('usa o dia e a hora de Brasília', () => {
    expect(comHora(new Date('2027-01-01T02:30:00Z'))).toBe('31 de dezembro, 23:30');
  });

  it('vai e volta entre data e número de dia', () => {
    for (const data of ['2026-12-31', '2027-01-01', '2028-02-29']) expect(dataDe(diaDe(data))).toBe(data);
  });
});
