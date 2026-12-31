import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { criarAuth } from '@/lib/auth';
import { buscarConta } from '@/lib/conta';
import type { Banco } from '@/lib/db';
import { account, session, user } from '@/lib/db/esquema';
import { bancoDeTeste } from '../apoio/banco';
import { discordSimulado, pessoas } from '../apoio/discord';

const SITE = 'https://exemplo.com.br';
let db: Banco;
let auth: ReturnType<typeof criarAuth>;
let ultimoIp = 0;

beforeAll(async () => {
  vi.stubGlobal('fetch', discordSimulado);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  db = await bancoDeTeste();
  auth = criarAuth(db, { SITE_URL: SITE, BETTER_AUTH_SECRET: 'x'.repeat(40), DISCORD_CLIENT_ID: '123456789012345678', DISCORD_CLIENT_SECRET: 'segredo' });
});
afterAll(() => vi.unstubAllGlobals());

const novoIp = () => `203.0.113.${++ultimoIp}`;
const cookies = (r: Response) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

const comecar = (ip = novoIp(), extra: Record<string, string> = {}) =>
  auth.handler(
    new Request(`${SITE}/api/auth/sign-in/social`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: SITE, 'x-real-ip': ip, ...extra },
      body: JSON.stringify({ provider: 'discord', callbackURL: '/loja', errorCallbackURL: '/entrar' }),
    }),
  );

/** Faz o caminho completo e devolve a resposta da volta do Discord. */
async function voltar(parametros: Record<string, string>) {
  const inicio = await comecar();
  const { url } = (await inicio.json()) as { url: string };
  const busca = new URLSearchParams({ ...parametros, state: new URL(url).searchParams.get('state')! });
  return auth.handler(new Request(`${SITE}/api/auth/callback/discord?${busca}`, { headers: { cookie: cookies(inicio), 'x-real-ip': novoIp() } }));
}
const quantos = async () => [await db.$count(user), await db.$count(account), await db.$count(session)];

describe('entrada com Discord', () => {
  it('pede só a identidade', async () => {
    const { url } = (await (await comecar()).json()) as { url: string };
    const destino = new URL(url);
    expect(destino.origin + destino.pathname).toBe('https://discord.com/api/oauth2/authorize');
    expect(destino.searchParams.get('scope')).toBe('identify');
    expect(destino.searchParams.get('redirect_uri')).toBe(`${SITE}/api/auth/callback/discord`);
  });

  it.each([
    ['a pessoa recusa', { error: 'access_denied' }],
    ['o Discord está fora do ar', { code: 'fora-do-ar' }],
    ['o Discord responde com erro', { code: 'erro-500' }],
    ['o Discord não diz quem é a pessoa', { code: 'desconhecido' }],
  ])('quando %s, volta para a entrada com aviso e sem conta', async (_, parametros) => {
    const r = await voltar(parametros as Record<string, string>);
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toMatch(/\/entrar\?(.*&)?error=/);
    expect(await quantos()).toEqual([0, 0, 0]);
  });

  it('no primeiro acesso, cria a conta e volta para onde a pessoa estava', async () => {
    const r = await voltar({ code: 'falcao' });
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toMatch(/\/loja$/);
    expect(await quantos()).toEqual([1, 1, 1]);
  });

  it('não guarda e-mail real, códigos do Discord, IP nem navegador', async () => {
    pessoas.falcao!.email = 'pessoa.real@exemplo.com';
    await voltar({ code: 'falcao' });
    const tudo = JSON.stringify([await db.select().from(user), await db.select().from(account), await db.select().from(session)]);
    expect(tudo).not.toMatch(/pessoa\.real|segredo-|203\.0\.113/);
    expect((await db.select().from(user))[0]!.email).toBe('200000000000000001@discord.invalid');
  });

  it('com nick novo, entra na mesma conta e atualiza o nick', async () => {
    pessoas.falcao!.global_name = 'Falcão Negro';
    const r = await voltar({ code: 'falcao' });
    expect((await quantos()).slice(0, 2)).toEqual([1, 1]);
    const atual = await auth.api.getSession({ headers: new Headers({ cookie: cookies(r) }) });
    expect(await buscarConta(db, atual!.user.id)).toMatchObject({ nick: 'Falcão Negro', discordId: '200000000000000001', equipe: false });
  });

  it('mantém o nick no jogo e a marca de equipe na entrada seguinte', async () => {
    await db.execute(sql`update usuario set equipe = true, nick_jogo = 'Lobo'`);
    await voltar({ code: 'falcao' });
    expect((await db.select().from(user))[0]).toMatchObject({ equipe: true, nickJogo: 'Lobo' });
  });
});

describe('sessão', () => {
  it('depois de sair, o cookie copiado não vale mais', async () => {
    const cookie = cookies(await voltar({ code: 'falcao' }));
    const ler = () => auth.api.getSession({ headers: new Headers({ cookie }) });
    expect(await ler()).not.toBeNull();
    const r = await auth.handler(new Request(`${SITE}/api/auth/sign-out`, { method: 'POST', headers: { cookie, origin: SITE, 'content-type': 'application/json', 'x-real-ip': novoIp() }, body: '{}' }));
    expect(r.status).toBe(200);
    expect(await ler()).toBeNull();
  });

  it('não aceita pedido de saída vindo de outro site', async () => {
    const cookie = cookies(await voltar({ code: 'falcao' }));
    const r = await auth.handler(new Request(`${SITE}/api/auth/sign-out`, { method: 'POST', headers: { cookie, origin: 'https://outro.com', 'content-type': 'application/json', 'x-real-ip': novoIp() }, body: '{}' }));
    expect(r.status).toBe(403);
  });
});

describe('limite de tentativas', () => {
  it('bloqueia depois de 10 por minuto, mesmo trocando um cabeçalho forjado', async () => {
    const ip = novoIp();
    const respostas: number[] = [];
    for (let i = 0; i < 12; i++) respostas.push((await comecar(ip, { 'x-forwarded-for': `198.51.100.${i}` })).status);
    expect(respostas).toEqual([...Array(10).fill(200), 429, 429]);
    expect((await comecar()).status).toBe(200);
  });
});
