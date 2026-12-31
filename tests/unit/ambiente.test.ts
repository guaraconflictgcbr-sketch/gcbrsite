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

  it('as variáveis de e-mail são opcionais, mas vêm todas juntas', () => {
    const email = { SMTP_HOST: 'smtp.exemplo.com', SMTP_PORTA: '587', SMTP_USUARIO: 'u', SMTP_SENHA: 's', EMAIL_DE: 'Guará Conflict <nao-responda@exemplo.com.br>' };
    expect(lerAmbiente({ ...completo, SMTP_HOST: '', EMAIL_DE: '' }).SMTP_HOST).toBeUndefined();
    expect(lerAmbiente({ ...completo, ...email })).toMatchObject({ SMTP_HOST: 'smtp.exemplo.com', SMTP_PORTA: 587 });
    for (const nome of Object.keys(email)) expect(() => lerAmbiente({ ...completo, ...email, [nome]: '' }), nome).toThrow(new RegExp(`${nome}: falta preencher`));
    expect(() => lerAmbiente({ ...completo, ...email, SMTP_PORTA: 'abc' })).toThrow(/SMTP_PORTA: valor inválido/);
    expect(() => lerAmbiente({ ...completo, ...email, EMAIL_DE: 'sem endereço' })).toThrow(/EMAIL_DE: valor inválido/);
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
    expect(Object.keys(exemplo).sort()).toEqual([...Object.keys(completo), 'BOT_SEGREDO', 'SMTP_HOST', 'SMTP_PORTA', 'SMTP_USUARIO', 'SMTP_SENHA', 'EMAIL_DE'].sort());
    for (const nome of ['BETTER_AUTH_SECRET', 'DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'PIX_CHAVE', 'BOT_SEGREDO', 'SMTP_SENHA']) expect(exemplo[nome]).toBe('');
  });
});
