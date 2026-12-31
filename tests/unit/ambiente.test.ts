import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lerAmbiente } from '@/lib/ambiente';

const completo = {
  SITE_URL: 'https://exemplo.com.br/',
  DATABASE_URL: 'postgres://u:senha-secreta@127.0.0.1/guara',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  DISCORD_CLIENT_ID: '123456789012345678',
  DISCORD_CLIENT_SECRET: 'segredo',
  PIX_CHAVE: 'chave',
  PIX_NOME: 'GUARA CONFLICT',
  PIX_CIDADE: 'BRASILIA',
};

describe('variáveis de ambiente', () => {
  it('aceita a configuração completa e tira a barra do endereço', () => {
    expect(lerAmbiente(completo).SITE_URL).toBe('https://exemplo.com.br');
  });

  it.each(Object.keys(completo))('sem %s, não inicia e diz qual falta', (nome) => {
    expect(() => lerAmbiente({ ...completo, [nome]: undefined })).toThrow(new RegExp(`${nome}: falta preencher`));
  });

  it('o segredo do bot é opcional, mas não pode ser curto', () => {
    for (const vazio of [undefined, '']) expect(lerAmbiente({ ...completo, BOT_SEGREDO: vazio }).BOT_SEGREDO).toBeUndefined();
    expect(lerAmbiente({ ...completo, BOT_SEGREDO: 'y'.repeat(32) }).BOT_SEGREDO).toBe('y'.repeat(32));
    expect(() => lerAmbiente({ ...completo, BOT_SEGREDO: 'curto' })).toThrow(/BOT_SEGREDO/);
  });

  it('não mostra valores na mensagem', () => {
    try {
      lerAmbiente({ ...completo, BETTER_AUTH_SECRET: 'curta-demais' });
      expect.unreachable();
    } catch (erro) {
      expect(String(erro)).toContain('BETTER_AUTH_SECRET: valor inválido');
      expect(String(erro)).not.toMatch(/curta-demais|senha-secreta/);
    }
  });

  it('o .env.example tem todas as variáveis e nenhum segredo', () => {
    const linhas = readFileSync('.env.example', 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
    const exemplo = Object.fromEntries(linhas.map((l) => l.split('=', 2) as [string, string]));
    expect(Object.keys(exemplo).sort()).toEqual([...Object.keys(completo), 'BOT_SEGREDO'].sort());
    for (const nome of ['BETTER_AUTH_SECRET', 'DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'PIX_CHAVE', 'BOT_SEGREDO']) expect(exemplo[nome]).toBe('');
  });
});
