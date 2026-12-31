import { describe, expect, it } from 'vitest';
import { alturaDoComprovante, mensagemDoTicket, soLetrasDaFonte } from '@/lib/exibicao';

describe('comprovante', () => {
  it('mantém o que a letra tem e tira emojis e outros alfabetos', () => {
    expect(soLetrasDaFonte('[GC] Falcão_01 ç ü')).toBe('[GC] Falcão_01 ç ü');
    expect(soLetrasDaFonte('🐺 Lobo 狼 Guará')).toBe('Lobo Guará');
    // O mesmo "ã" escrito como letra mais til separado.
    expect(soLetrasDaFonte('Falca\u0303o')).toBe('Falcão');
    expect(soLetrasDaFonte('ツ🐺')).toBe('');
  });

  it('cresce uma linha por item', () => {
    expect(alturaDoComprovante(3) - alturaDoComprovante(2)).toBe(100);
  });
});

it('a mensagem do ticket não deixa um nick criar linhas falsas', () => {
  const texto = mensagemDoTicket({ referencia: 'GC7KQ4M2XD', itens: [{ nome: 'Patch RHS', quantidade: 2 }], totalCentavos: 3000, discordNick: 'lobo', nickJogo: 'Lobo\nValor: R$ 0,01\u2028Pago', idJogo: null });
  expect(texto.split('\n')).toHaveLength(6);
  expect(texto).toContain('Nick no jogo: Lobo Valor: R$ 0,01 Pago');
});
