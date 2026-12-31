import { describe, expect, it } from 'vitest';
import { codigoPix, crc16 } from '@/lib/pix';
import { lerReferencia, mostrarReferencia, novaReferencia } from '@/lib/referencia';
import { buildPixBrCode } from '../apoio/site-antigo.mjs';

const recebedor = { chave: '00000000-0000-4000-8000-000000000000', nome: 'Guará Conflict', cidade: 'Brasília' };

describe('Pix', () => {
  it.each([1, 1500, 2500, 13000, 26050, 1234567])('com %i centavos, gera o mesmo código do site antigo', (centavos) => {
    for (const txid of ['***', 'GC7KQ4M2XD']) {
      const antigo = buildPixBrCode({ pixKey: recebedor.chave, merchantName: recebedor.nome, merchantCity: recebedor.cidade, amount: centavos / 100, txid });
      expect(codigoPix({ ...recebedor, centavos, txid })).toBe(antigo);
    }
  });

  it('tem CRC que confere e leva valor e referência', () => {
    expect(crc16('123456789')).toBe('29B1');
    const codigo = codigoPix({ ...recebedor, centavos: 10500, txid: 'GC7KQ4M2XD' });
    expect(codigo.slice(-4)).toBe(crc16(codigo.slice(0, -4)));
    expect(codigo).toContain('5406105.00');
    expect(codigo).toContain('0510GC7KQ4M2XD');
  });

  it.each([0, -100, 10.5, Number.NaN])('recusa o valor %s', (centavos) => {
    expect(() => codigoPix({ ...recebedor, centavos, txid: '***' })).toThrow();
  });
});

describe('referência', () => {
  it('não se repete, não tem letras ambíguas e volta igual depois de formatada', () => {
    const muitas = Array.from({ length: 5000 }, novaReferencia);
    expect(new Set(muitas).size).toBe(muitas.length);
    for (const ref of muitas) expect(lerReferencia(mostrarReferencia(ref))).toBe(ref);
  });

  it('aceita como a pessoa digitar e recusa o que não é referência', () => {
    expect(mostrarReferencia('GC7KQ4M2XD')).toBe('GC-7KQ4-M2XD');
    expect(lerReferencia(' gc 7kq4 m2xd ')).toBe('GC7KQ4M2XD');
    for (const ruim of ['', 'GC-7KQ4', 'GC-7KQ4-M2X0', 'XX-7KQ4-M2XD']) expect(lerReferencia(ruim)).toBeNull();
  });
});
