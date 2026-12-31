import { criarContaDeEmail, entrar, expect, fecharPedido, ID_DO_JOGO, novoEmail, porNoCarrinho, test, tornarEquipe, vipPagoHa } from './apoio';
import type { Page } from '@playwright/test';

const publicas = ['/', '/temporada', '/novidades', '/novidades/mod-de-estatisticas', '/loja', '/mods', '/historias', '/historias/petrikov', '/privacidade', '/entrar', '/entrar/criar', '/entrar/senha', '/entrar/nova-senha', '/entrar/nova-senha?token=abc', '/entrar/confirmar', '/entrar/confirmar?token=abc', '/nada'];

async function conferirLargura(page: Page, caminho: string) {
  await page.goto(caminho);
  const sobra = await page.evaluate(() => {
    const largura = document.documentElement.clientWidth;
    const vazam = [...document.querySelectorAll('main *, header *, footer *')]
      .filter((e) => !e.closest('svg, .capa .cena, .so-leitor, dialog:not([open])') && (e as HTMLElement).offsetParent && e.getBoundingClientRect().right > largura + 1)
      .map((e) => `${e.tagName}.${e.className}`);
    return { pagina: document.documentElement.scrollWidth - largura, vazam: vazam.slice(0, 5) };
  });
  expect(sobra, caminho).toEqual({ pagina: 0, vazam: [] });
}

test('páginas públicas cabem na tela', async ({ page }) => {
  for (const caminho of publicas) await conferirLargura(page, caminho);
});

test('páginas de quem entrou cabem na tela, mesmo com nick comprido', async ({ page }) => {
  const conta = await entrar(page, { discordId: `8${Date.now()}00000`.slice(0, 18), nick: 'Comandante_Falcao_Negro_do_Sertao' });
  await vipPagoHa(conta, 5, 28);
  await tornarEquipe(conta.id);
  await porNoCarrinho(page, { 'vip-1': 1, 'patch-rhs': 2, 'patch-grs': 1, camiseta: 1 });
  await conferirLargura(page, '/fechar');
  await page.getByRole('checkbox').check();
  await page.getByLabel('Nome real').fill('Maria');
  await page.getByLabel('Nick no jogo').fill('Um_nick_de_jogo_bem_comprido_sem_espacos');
  await page.getByLabel('ID do Arma Reforger').fill(ID_DO_JOGO);
  await page.getByRole('button', { name: /^Fechar pedido de/ }).click();
  await page.waitForURL(/\/pedidos\/GC-/);
  const referencia = await page.getByRole('heading', { level: 1 }).innerText();
  for (const caminho of ['/perfil', `/pedidos/${referencia}`, '/equipe', `/equipe/${referencia}`, '/equipe/temporadas', '/equipe/novidades', '/equipe/novidades/nova', '/equipe/mods']) await conferirLargura(page, caminho);
});

test('páginas de conta com e-mail comprido cabem na tela', async ({ page }) => {
  const email = `um.endereco.de.email.bem.comprido.sem.lugar.para.quebrar.${novoEmail()}`;
  await criarContaDeEmail(page, email);
  await porNoCarrinho(page, { 'patch-rhs': 1 });
  for (const caminho of ['/perfil', '/fechar', '/perfil?error=account_already_linked_to_different_user']) await conferirLargura(page, caminho);
});

test('em telas largas, os desenhos aparecem sem cortar o que importa', async ({ page }) => {
  // O Guará ocupa a altura toda da capa. Nas faixas, soldados, blindado e navios ficam nos 60% de baixo.
  const minimo = { '.capa': 620 / 1440, '.prox .quadro': (0.6 * 330) / 720 };
  for (const largura of [1024, 1366, 1440, 1920, 2560, 3440]) {
    await page.setViewportSize({ width: largura, height: 700 });
    for (const caminho of ['/', '/temporada']) {
      await page.goto(caminho);
      for (const [seletor, proporcao] of Object.entries(minimo)) {
        for (const quadro of await page.locator(seletor).all()) {
          const { width, height } = (await quadro.boundingBox())!;
          expect(height / width, `${seletor} em ${caminho} com ${largura} px`).toBeGreaterThanOrEqual(proporcao - 0.002);
        }
      }
    }
  }
});

test('pelo teclado, tudo recebe foco visível e em ordem', async ({ page }) => {
  await page.goto('/loja');
  const esperados = await page.locator('a:visible, button:visible, input:visible').count();
  const vistos: number[] = [];
  for (let i = 0; i < esperados; i++) {
    await page.keyboard.press('Tab');
    const foco = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement;
      const estilo = getComputedStyle(e);
      const todos = [...document.querySelectorAll('*')];
      return { visivel: estilo.outlineStyle !== 'none' && parseFloat(estilo.outlineWidth) >= 2, posicao: todos.indexOf(e), nome: e.outerHTML.slice(0, 80) };
    });
    expect(foco.visivel, foco.nome).toBe(true);
    vistos.push(foco.posicao);
  }
  expect(vistos).toEqual(vistos.toSorted((a, b) => a - b));
});

test('com movimento reduzido, nada se anima', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/loja');
  await page.getByRole('button', { name: /Carrinho/ }).click();
  const animados = await page.evaluate(() =>
    [...document.querySelectorAll('*')].filter((e) => {
      const s = getComputedStyle(e);
      return s.animationName !== 'none' || parseFloat(s.transitionDuration) > 0;
    }).length,
  );
  expect(animados).toBe(0);
});

test('um pedido inteiro só pelo teclado', async ({ page }) => {
  await entrar(page);
  await page.goto('/loja');
  await page.getByRole('button', { name: 'Adicionar Patch RHS' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /Carrinho/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Carrinho' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Carrinho' })).toBeHidden();
  await expect(await fecharPedido(page)).toMatch(/^GC-/);
});
