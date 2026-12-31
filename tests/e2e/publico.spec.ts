import { expect, sql, test } from './apoio';

const publicadas = () => sql<{ slug: string; titulo: string; resumo: string }>('select slug, titulo, resumo from novidade where publicada order by data desc, criado_em desc');

test('cada assunto abre direto, com título e descrição próprios', async ({ page }) => {
  const vistos = new Set<string>();
  for (const caminho of ['/', '/temporada', '/novidades', '/novidades/loja-no-ar', '/loja', '/mods', '/historias', '/historias/petrikov', '/historias/grupo-barkov', '/privacidade']) {
    const r = await page.goto(caminho);
    expect(r?.status(), caminho).toBe(200);
    const meta = (nome: string) => page.locator(`meta[name="${nome}"], meta[property="${nome}"]`).first().getAttribute('content');
    const chave = `${await page.title()}|${await meta('description')}`;
    expect(vistos.has(chave), `${caminho} repete título ou descrição`).toBe(false);
    vistos.add(chave);
    expect(await meta('og:title')).toBeTruthy();
    expect(await meta('og:description')).toBe(await meta('description'));
    expect(await meta('og:image')).toMatch(/^http.*\/compartilhar\.png$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  }
});

test('a imagem da prévia existe', async ({ request }) => {
  const r = await request.get('/compartilhar.png');
  expect([r.status(), r.headers()['content-type']]).toEqual([200, 'image/png']);
});

test('a prévia de uma novidade leva o título e o resumo dela', async ({ page }) => {
  const [primeira] = await publicadas();
  await page.goto(`/novidades/${primeira!.slug}`);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', primeira!.titulo);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', primeira!.resumo);
});

test('endereço que não existe responde 404 com volta ao início', async ({ page }) => {
  for (const caminho of ['/nada', '/novidades/nada', '/historias/nada']) {
    expect((await page.goto(caminho))?.status(), caminho).toBe(404);
  }
  await page.getByRole('link', { name: 'Voltar ao início' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('novidades vêm da mais recente para a mais antiga', async ({ page }) => {
  await page.goto('/novidades');
  await expect(page.locator('main h2')).toHaveText((await publicadas()).map((n) => n.titulo));
});

test('busca de mods', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/mods');
  await expect(page.locator('main h2')).toHaveText(['Adicionados', 'Atualizados', 'Removidos']);
  const busca = page.getByLabel('Buscar pelo nome');
  await busca.fill('bMp');
  await expect(page.locator('main li')).toHaveText([/ACM BMP-3/, /WCS BMP-3/]);
  await expect(page.locator('main h2')).toHaveText(['Adicionados', 'Removidos']);
  await page.getByRole('button', { name: 'Copiar o nome ACM BMP-3' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ACM BMP-3');
  await busca.fill('não existe');
  await expect(page.getByText('Nenhum mod com “não existe” no nome.')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar a busca' }).click();
  await expect(page.locator('main li')).toHaveCount(12);
});

test('nada vem de outro site e não há erro no navegador', async ({ page }) => {
  const problemas: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problemas.push(m.text()));
  page.on('pageerror', (e) => problemas.push(String(e)));
  page.on('request', (r) => !/^(http:\/\/127\.0\.0\.1:3104|data:|blob:)/.test(r.url()) && problemas.push(r.url()));
  for (const caminho of ['/', '/temporada', '/loja', '/mods', '/historias/petrikov', '/entrar']) await page.goto(caminho, { waitUntil: 'networkidle' });
  expect(problemas).toEqual([]);
});
