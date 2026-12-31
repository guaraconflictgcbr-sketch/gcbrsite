import { describe, expect, it } from 'vitest';
import { EXEMPLO_DE_ID, lerIdDoJogo } from '@/lib/id-do-jogo';
import { ID_DO_JOGO } from '../apoio/banco';

describe('ID do Arma Reforger', () => {
  it.each([ID_DO_JOGO, ID_DO_JOGO.toUpperCase(), `  ${ID_DO_JOGO}\n`, `"${ID_DO_JOGO}"`, `{${ID_DO_JOGO}}`, ID_DO_JOGO.replaceAll('-', ' - '), ID_DO_JOGO.replaceAll('-', '–'), `\u200b${ID_DO_JOGO}`])('aceita %j', (valor) => {
    expect(lerIdDoJogo(valor)).toEqual({ ok: true, id: ID_DO_JOGO });
  });

  it.each([
    ['', /Coloque o seu ID/],
    [undefined, /Coloque o seu ID/],
    [{ id: ID_DO_JOGO }, /Coloque o seu ID/],
    [EXEMPLO_DE_ID, /ID do exemplo/],
    ['00000000-0000-0000-0000-000000000000', /não existe/],
    ['76561198000000000', /ID da Steam/],
    [ID_DO_JOGO.replace('0', 'o'), /trocou 0 por O/],
    [ID_DO_JOGO.replaceAll('-', ''), /4 traços/],
    [ID_DO_JOGO.slice(0, -1), /36 caracteres.*tem 35/],
    [`${ID_DO_JOGO}a`, /tem 37/],
    ['0f3c9a7e5-b21-4d68-9e04-7ac1d2b38f56', /lugar errado/],
    ["' or 1=1 --", /números, traços e letras/],
  ])('recusa %j e explica', (valor, motivo) => {
    expect(lerIdDoJogo(valor)).toEqual({ ok: false, erro: expect.stringMatching(motivo) });
  });
});
