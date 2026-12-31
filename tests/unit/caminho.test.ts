import { describe, expect, it } from 'vitest';
import { caminhoInterno } from '@/lib/caminho';

describe('endereço de volta', () => {
  it.each(['/', '/fechar', '/pedidos/GC-7KQ4-M2XD?novo=1', '/loja#itens'])('aceita %s', (c) => expect(caminhoInterno(c)).toBe(c));

  it.each(['https://outro.com', '//outro.com', '/\\outro.com', '\\\\outro.com', '/\t/outro.com', '/.//outro.com', 'javascript:alert(1)', '/api/auth/sign-out', '', null, ['/loja']])(
    'troca %j pelo perfil',
    (c) => expect(caminhoInterno(c)).toBe('/perfil'),
  );
});
