import { entrar, expect, novaPessoa, simularDiscord, sql, test } from './apoio';

test('entra pelo Discord, pede só a identidade e volta para onde estava', async ({ page }) => {
  const pessoa = novaPessoa('falcao');
  await simularDiscord(page, pessoa);
  await page.goto('/fechar');
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Ffechar/);
  await expect(page.getByRole('link', { name: 'O que guardamos e como apagar' })).toHaveAttribute('href', '/privacidade');
  await page.getByRole('button', { name: 'Entrar com Discord' }).click();
  await expect(page.getByText('identify', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page).toHaveURL(/\/fechar$/);
  await expect(page.getByRole('link', { name: `Perfil de ${pessoa.nick}` })).toBeVisible();
});

test('quem cancela no Discord volta com aviso e sem conta', async ({ page }) => {
  const pessoa = novaPessoa();
  await simularDiscord(page, pessoa);
  await page.goto('/entrar?voltar=/loja');
  await page.getByRole('button', { name: 'Entrar com Discord' }).click();
  await page.getByRole('link', { name: 'Cancelar' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Você cancelou' })).toBeVisible();
  expect(await sql('select 1 from conta where identificador = $1', [pessoa.discordId])).toEqual([]);
  await page.getByRole('button', { name: 'Entrar com Discord' }).click();
  await page.getByRole('link', { name: 'Autorizar' }).click();
  await expect(page).toHaveURL(/\/loja$/);
});

test('endereço de volta de outro site leva ao perfil', async ({ page }) => {
  await entrar(page, novaPessoa(), 'https://outro.example/roubo');
  await expect(page).toHaveURL('http://127.0.0.1:3104/perfil');
  await page.goto('/entrar?voltar=//outro.example');
  await expect(page).toHaveURL('http://127.0.0.1:3104/perfil');
});

test('o nick no jogo salvo no perfil já vem no próximo pedido', async ({ page }) => {
  await entrar(page);
  await page.getByLabel('Nick no jogo').fill('Lobo Solitário');
  await page.getByRole('button', { name: 'Salvar nick' }).click();
  await expect(page.getByText('Nick salvo.')).toBeVisible();
  await page.goto('/loja');
  await page.getByRole('button', { name: 'Adicionar Patch RHS' }).click();
  await page.goto('/fechar');
  await expect(page.getByLabel('Nick no jogo')).toHaveValue('Lobo Solitário');
});

test('sair encerra a sessão, até para quem copiou o cookie', async ({ page, context }) => {
  await entrar(page);
  const copia = await context.cookies();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
  await context.addCookies(copia);
  await page.goto('/perfil');
  await expect(page).toHaveURL(/\/entrar/);
});

test('rotas da biblioteca que o site não usa não existem', async ({ page }) => {
  const conta = await entrar(page);
  for (const rota of ['update-user', 'change-email', 'delete-user', 'list-sessions', 'sign-out', 'sign-up/email']) {
    const r = await page.request.post(`/api/auth/${rota}`, { data: { name: 'Impostor', equipe: true }, headers: { origin: 'http://127.0.0.1:3104' } });
    expect(r.status(), rota).toBe(404);
  }
  expect(await sql('select nome, equipe from usuario where id = $1', [conta.id])).toEqual([{ nome: conta.nick, equipe: false }]);
});
