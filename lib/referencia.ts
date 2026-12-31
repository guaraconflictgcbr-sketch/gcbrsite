import { randomInt } from 'node:crypto';

/** Sem 0, 1, I e O, que se confundem quando alguém digita. */
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const novaReferencia = (): string => 'GC' + Array.from({ length: 8 }, () => LETRAS[randomInt(LETRAS.length)]).join('');

/** GC7KQ4M2XD vira GC-7KQ4-M2XD. */
export const mostrarReferencia = (ref: string): string => `${ref.slice(0, 2)}-${ref.slice(2, 6)}-${ref.slice(6)}`;

/** Aceita com ou sem traços, em qualquer caixa. Devolve null se não for uma referência. */
export function lerReferencia(texto: string): string | null {
  const limpa = texto.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^GC[A-HJ-NP-Z2-9]{8}$/.test(limpa) ? limpa : null;
}
