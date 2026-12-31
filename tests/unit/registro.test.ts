import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { protegerRegistro, registrar, semDados } from '@/lib/registro';

let erros: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  erros = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => erros.mockRestore());

it('de um erro do banco, guarda só o código', () => {
  registrar('Failed to create user', [Object.assign(new Error('Failed query: insert\nparams: Lobo,maria@b.com'), { query: 'insert', cause: { code: '23505' } })]);
  expect(erros).toHaveBeenCalledWith('[contas]', 'Failed to create user', '23505');
});

it('de outro erro, guarda onde aconteceu e tira os e-mails', () => {
  registrar('maria@b.com falhou', [new TypeError('não achei maria@b.com')]);
  const escrito = erros.mock.lastCall!.join(' ');
  expect(escrito).toContain('TypeError: não achei (e-mail)');
  expect(escrito).toMatch(/\n\s+at /);
  expect(escrito).not.toContain('@b.com');
});

it('quando o Discord recusa, mostra se o segredo está errado', () => {
  registrar('Failed to validate authorization code', [{ error: 'invalid_client', status: 401 }]);
  registrar('Failed to validate authorization code', [{ status: 503, error: '<html>maria@b.com' }]);
  expect(erros.mock.calls.map((c: unknown[]) => c.slice(2))).toEqual([[401, 'invalid_client'], [503]]);
});

it('o erro de uma página não leva os valores da consulta, nem quando vem dentro de outro', () => {
  const doBanco = Object.assign(new Error('Failed query: select\nparams: segredo-da-sessao'), { query: 'select', params: ['segredo-da-sessao'], cause: { code: 'ECONNREFUSED' } });
  protegerRegistro();
  console.error('⨯', new Error('Failed to get session', { cause: doBanco }));
  console.error(doBanco);
  const escrito = erros.mock.calls.flat().map(String).join(' ');
  expect(escrito).toContain('Erro do banco: ECONNREFUSED');
  expect(escrito).not.toContain('segredo-da-sessao');
  const outro = new TypeError('x');
  expect(semDados(outro)).toBe(outro);
});
