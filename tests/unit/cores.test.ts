import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { temporadas } from '@/content/temporadas';

const css = readFileSync('app/globals.css', 'utf8');
const cores = Object.fromEntries([...css.slice(0, css.indexOf('}')).matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
const canais = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luz = (hex: string) => {
  const [r, g, b] = canais(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
/** A cor de um traço do mapa, visto através da camada que o cobre. */
const misturar = (fundo: string, traco: string, camada: number) =>
  `#${canais(fundo).map((v, i) => Math.round(v * camada + canais(traco)[i]! * (1 - camada)).toString(16).padStart(2, '0')).join('')}`;
const cor = (nome: string) => cores[nome] ?? nome;

const pares: [string, string][] = [
  ['areia', 'noite'], ['areia', 'breu'], ['areia', 'terra'], ['areia', 'mapa'], ['areia', '#38241a'], ['areia', '#3a3d2a'],
  ['fraca', 'noite'], ['fraca', 'breu'], ['fraca', 'terra'], ['fraca', 'mapa'],
  ['noite', 'areia'], ['noite', 'guara'], ['noite', 'guara-claro'], ['noite', 'sol'], ['noite', '#ffe3b5'], ['noite', '#e6cfb4'], ['noite', '#fff8ef'], ['noite', 'erro'],
  ['fraca-no-claro', 'areia'], ['fraca-no-claro', 'sol'],
  ['erro', 'noite'], ['erro', 'mapa'], ['erro-no-claro', 'areia'], ['erro-no-claro', '#fff8ef'],
  ['sol', 'noite'], ['ok', 'noite'],
];

describe('contraste mínimo de 4,5:1', () => {
  it.each(pares)('%s sobre %s', (texto, fundo) => expect(contraste(cor(texto), cor(fundo))).toBeGreaterThanOrEqual(4.5));

  it('sobre os traços do mapa', () => {
    const verde = misturar(cor('mapa'), cor('areia'), 0.86);
    const laranja = misturar(cor('guara'), cor('noite'), 0.82);
    expect(css).toMatch(/background: var\(--mapa\); opacity: \.86;/);
    expect(css).toMatch(/background: var\(--guara\); opacity: \.82;/);
    for (const [a, b] of [[cor('areia'), verde], [cor('fraca'), verde], [cor('noite'), laranja]] as const) expect(contraste(a, b)).toBeGreaterThanOrEqual(4.5);
  });

  it('sobre o chão de cada faixa', () => {
    for (const { nome, cena } of temporadas) {
      expect(readFileSync(`public${cena.faixa}`, 'utf8'), `${nome}: cor do chão`).toContain(cena.chao);
      expect(contraste(cor('areia'), cena.chao), nome).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('sobre o céu de cada temporada', () => {
    for (const { nome, cena } of temporadas) expect(contraste(cor(cena.texto === 'claro' ? 'areia' : 'noite'), cena.fundo), nome).toBeGreaterThanOrEqual(4.5);
  });
});
