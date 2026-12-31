import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { criarAuth, limparCadastrosParados } from '@/lib/auth';
import { buscarConta } from '@/lib/conta';
import type { Banco } from '@/lib/db';
import { account, session, tarefaDoBot, user, verification } from '@/lib/db/esquema';
import type { Mensagem } from '@/lib/email';
import { desligarDiscord } from '@/lib/ligar-discord';
import { buscarPedido, criarPedido, mudarSituacao, type Pedido } from '@/lib/pedidos';
import { atenderConta } from '@/lib/rotas-de-conta';
import { bancoDeTeste, ID_DO_JOGO, novaConta } from '../apoio/banco';
import { discordSimulado, pessoas } from '../apoio/discord';

const SITE = 'https://exemplo.com.br';
const SENHA = 'lobo no cerrado';
const env = { SITE_URL: SITE, BETTER_AUTH_SECRET: 'x'.repeat(40), DISCORD_CLIENT_ID: '123456789012345678', DISCORD_CLIENT_SECRET: 'segredo' };
const caixa: Mensagem[] = [];
let db: Banco;
let auth: ReturnType<typeof criarAuth>;
let numero = 0;

beforeAll(async () => {
  vi.stubGlobal('fetch', discordSimulado);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  db = await bancoDeTeste();
  auth = criarAuth(db, env, async (m) => void caixa.push(m));
});
afterAll(() => vi.unstubAllGlobals());

const novoIp = () => `198.51.${Math.floor(++numero / 250)}.${(numero % 250) + 1}`;
const novoEmail = () => `pessoa${++numero}@exemplo.com`;
const cookies = (r: Response) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const chegou = (para: string) => caixa.filter((m) => m.para === para);
const linkDe = (m: Mensagem | undefined) => new URL(m!.botao.endereco);

function post(rota: string, corpo: object, { cookie = '', ip = novoIp(), com = auth, comEmail = true } = {}) {
  return atenderConta(
    com,
    comEmail,
    rota,
    new Request(`${SITE}/api/auth/${rota}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: SITE, 'x-real-ip': ip, ...(cookie && { cookie }) }, body: JSON.stringify(corpo) }),
  );
}
const get = (endereco: string | URL, cookie = '') => auth.handler(new Request(endereco, { headers: { 'x-real-ip': novoIp(), ...(cookie && { cookie }) } }));
const cadastrar = (email: string, resto: object = {}) => post('sign-up/email', { name: 'Lobo', email, password: SENHA, callbackURL: '/fechar', ...resto });
const entrar = (email: string, password = SENHA) => post('sign-in/email', { email, password });
const codigo = async (r: Response) => [r.status, ((await r.json()) as { code?: string }).code];
const confirmar = (m: Mensagem | undefined, password = SENHA) => post('confirmar-email', { token: linkDe(m).searchParams.get('token'), password });
const contaDe = async (email: string) => (await db.select().from(user).where(eq(user.email, email)))[0];

/** Cadastra e confirma pelo link, o que já entra na conta. Devolve o cookie da sessão. */
async function contaPronta(email = novoEmail()) {
  await cadastrar(email);
  const r = await confirmar(chegou(email)[0]);
  expect(r.status).toBe(200);
  return { email, cookie: cookies(r), id: (await contaDe(email))!.id };
}

/** Vai ao Discord simulado e volta, para entrar ou para ligar a uma conta. */
async function peloDiscord(rota: 'sign-in/social' | 'link-social', code: string, cookie = '') {
  const inicio = await post(rota, { provider: 'discord', callbackURL: '/perfil', errorCallbackURL: '/entrar' }, { cookie });
  if (inicio.status !== 200) return inicio;
  const { url } = (await inicio.json()) as { url: string };
  const busca = new URLSearchParams({ code, state: new URL(url).searchParams.get('state')! });
  return get(`${SITE}/api/auth/callback/discord?${busca}`, [cookie, cookies(inicio)].filter(Boolean).join('; '));
}
const novoDiscord = (nome = 'Falcão') => {
  const code = `d${++numero}`;
  pessoas[code] = { id: String(300000000000000000n + BigInt(numero)), username: code, global_name: nome };
  return { code, id: pessoas[code].id };
};

describe('cadastro com e-mail', () => {
  it('confirma com o link e a senha, e já entra', async () => {
    const email = novoEmail();
    const r = await cadastrar(email.toUpperCase());
    expect([r.status, cookies(r)]).toEqual([200, '']);
    expect(chegou(email)).toHaveLength(1);
    expect((await entrar(email)).status).toBe(401);
    const link = linkDe(chegou(email)[0]);
    expect([link.origin, link.pathname, link.searchParams.get('voltar')]).toEqual([SITE, '/entrar/confirmar', '/fechar']);
    const volta = await confirmar(chegou(email)[0]);
    expect(volta.status).toBe(200);
    expect((await auth.api.getSession({ headers: new Headers({ cookie: cookies(volta) }) }))!.user).toMatchObject({ email, emailVerified: true });
    expect((await entrar(email)).status).toBe(200);
  });

  it('o clique da dona do e-mail não dá a conta a quem fez o cadastro', async () => {
    const email = novoEmail();
    await cadastrar(email, { password: 'senha do impostor' });
    const link = linkDe(chegou(email)[0]);
    // A rota da biblioteca, que confirmaria só com o clique, não existe no site.
    expect((await atenderConta(auth, true, 'verify-email', new Request(`${SITE}/api/auth/verify-email?token=${link.searchParams.get('token')}`))).status).toBe(404);
    expect(await codigo(await confirmar(chegou(email)[0]))).toEqual([401, 'SENHA_ERRADA']);
    expect((await contaDe(email))!.emailVerified).toBe(false);
    expect((await entrar(email, 'senha do impostor')).status).toBe(401);
  });

  it('dá para se cadastrar de novo enquanto ninguém confirmou, e vale a última senha', async () => {
    const email = novoEmail();
    await cadastrar(email, { password: 'senha do impostor', name: 'Impostor' });
    await cadastrar(email);
    expect(chegou(email).map((m) => m.assunto)).toEqual(['Confirme o seu e-mail', 'Confirme o seu e-mail']);
    for (const m of chegou(email)) expect(await codigo(await confirmar(m, 'senha do impostor'))).toEqual([401, 'SENHA_ERRADA']);
    expect((await contaDe(email))!.emailVerified).toBe(false);
    expect((await confirmar(chegou(email)[1])).status).toBe(200);
    expect(await contaDe(email)).toMatchObject({ name: 'Lobo' });
  });

  it('acima do limite de mensagens, um link que já chegou continua servindo', async () => {
    const email = novoEmail();
    for (let i = 0; i < 5; i++) await cadastrar(email);
    expect(chegou(email)).toHaveLength(3);
    expect((await confirmar(chegou(email)[0])).status).toBe(200);
  });

  it('com o banco fora do ar, responde erro sem deixar dados da pessoa no registro', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const quebrado = new Proxy(db, { get: (alvo, nome) => (nome === 'select' || nome === 'query' ? () => { throw Object.assign(new Error('Failed query: select\nparams: maria@b.com'), { query: 'select', params: ['maria@b.com'], cause: { code: '57P01' } }); } : Reflect.get(alvo, nome)) });
    const com = criarAuth(quebrado, env, async () => {});
    for (const [rota, corpo] of [['sign-in/email', { email: 'maria@b.com', password: SENHA }], ['request-password-reset', { email: 'maria@b.com' }]] as const) expect((await post(rota, corpo, { com })).status, rota).toBe(500);
    const escrito = registro.mock.calls.flat().map(String).join(' ');
    registro.mockRestore();
    expect(escrito).toContain('sign-in/email falhou 57P01');
    expect(escrito).not.toMatch(/@|params/);
  });

  it('dois cadastros ao mesmo tempo não contam se o e-mail está livre, nem deixam o e-mail no registro', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { email } = await contaPronta();
    const livre = novoEmail();
    const juntos = async (e: string) => Promise.all((await Promise.all([cadastrar(e), cadastrar(e)])).map(async (x) => [x.status, await x.text()]));
    expect(await juntos(livre)).toEqual(await juntos(email));
    expect(registro.mock.calls.flat().map(String).join(' ')).not.toContain('@');
    registro.mockRestore();
    expect((await confirmar(chegou(livre)[0])).status).toBe(200);
  });

  it.each(['', 'abc', 'a.b.c'])('recusa o código %j', async (token) => {
    expect(await codigo(await post('confirmar-email', { token, password: SENHA }))).toEqual([400, 'INVALID_TOKEN']);
  });

  it('com e-mail já usado, responde igual e avisa só o dono', async () => {
    const { email } = await contaPronta();
    const livre = novoEmail();
    const dados = { image: 'https://x.example/z.png', name: ' Lobo ', password: 'outra senha qualquer' };
    const [novo, repetido] = [await cadastrar(livre, dados), await cadastrar(email, dados)];
    expect([repetido.status, await repetido.text(), [...repetido.headers.keys()]]).toEqual([novo.status, await novo.text(), [...novo.headers.keys()]]);
    expect(chegou(email).at(-1)).toMatchObject({ assunto: 'Você já tem uma conta', botao: { endereco: `${SITE}/entrar/senha` } });
    // Tentar entrar com a senha que usou no cadastro também não conta qual dos dois existia.
    const [a, b] = [await entrar(livre, dados.password), await entrar(email, dados.password)];
    expect([b.status, await b.text(), [...b.headers.keys()]]).toEqual([a.status, await a.text(), [...a.headers.keys()]]);
  });

  it('não aceita um endereço de volta enorme nem de fora do site', async () => {
    const [grande, fora] = [novoEmail(), novoEmail()];
    expect(await codigo(await cadastrar(grande, { callbackURL: `/${'a'.repeat(5000)}` }))).toEqual([400, 'INVALIDO']);
    await cadastrar(fora, { callbackURL: 'https://outro.example/roubo' });
    for (const m of chegou(fora)) expect(linkDe(m).href).not.toContain('outro.example');
  });

  it('não deixa o navegador escolher equipe, nick, ID, foto ou confirmação', async () => {
    for (const campo of [{ equipe: true }, { nickJogo: 'x' }]) {
      const email = novoEmail();
      expect((await cadastrar(email, campo)).status).toBe(400);
      expect(await contaDe(email)).toBeUndefined();
    }
    const email = novoEmail();
    await cadastrar(email, { idJogo: ID_DO_JOGO, image: 'https://espiao.example/i.png', emailVerified: true, id: 'escolhido', name: '  Lobo  ' });
    expect(await contaDe(email)).toMatchObject({ name: 'Lobo', equipe: false, nickJogo: null, idJogo: null, image: null, emailVerified: false });
  });

  it.each([
    [{ email: '200000000000000009@discord.invalid' }, 'INVALID_EMAIL'],
    [{ email: '200000000000000009@DISCORD.INVALID ' }, 'INVALID_EMAIL'],
    [{ password: 'senha12345' }, 'SENHA'],
    [{ password: 'curta' }, 'SENHA'],
    [{ name: 'Lobo\u200b' }, 'APELIDO'],
    [{ name: { $ne: 1 } }, 'INVALIDO'],
  ])('recusa %j', async (dados, esperado) => {
    const antes = await db.$count(user);
    expect(await codigo(await cadastrar(novoEmail(), dados))).toEqual([400, esperado]);
    expect(await db.$count(user)).toBe(antes);
  });

  it('guarda a senha embaralhada e não guarda IP nem navegador', async () => {
    const { id } = await contaPronta();
    const [acesso] = await db.select().from(account).where(eq(account.userId, id));
    expect(acesso).toMatchObject({ providerId: 'credential', accountId: id });
    expect(acesso!.password).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(JSON.stringify(await db.select().from(session))).not.toContain('198.51.');
  });

  it('sem serviço de e-mail, não existe cadastro nem entrada com senha', async () => {
    const com = criarAuth(db, env);
    const antes = await db.$count(user);
    const dados = { name: 'Lobo', email: novoEmail(), password: SENHA };
    for (const rota of ['sign-up/email', 'sign-in/email', 'confirmar-email', 'request-password-reset', 'reset-password']) expect((await post(rota, dados, { com, comEmail: false })).status, rota).toBe(404);
    // Mesmo que a rota abrisse, a biblioteca está com isso desligado.
    for (const rota of ['sign-up/email', 'sign-in/email']) expect((await post(rota, dados, { com })).status, rota).toBe(400);
    expect(await db.$count(user)).toBe(antes);
  });

  it('apaga depois de 7 dias só o cadastro que ninguém confirmou', async () => {
    const [parado, recente] = [novoEmail(), novoEmail()];
    await cadastrar(parado);
    await cadastrar(recente);
    const pronta = await contaPronta();
    const doDiscord = await novaConta(db);
    const antigo = new Date(Date.now() - 8 * 86_400_000);
    for (const id of [(await contaDe(parado))!.id, pronta.id, doDiscord.id]) await db.update(user).set({ createdAt: antigo, updatedAt: antigo }).where(eq(user.id, id));
    await limparCadastrosParados(db);
    expect([await contaDe(parado), !!(await contaDe(recente)), !!(await buscarConta(db, pronta.id)), !!(await buscarConta(db, doDiscord.id))]).toEqual([undefined, true, true, true]);
  });
});

describe('entrada com senha', () => {
  it('não diz se o erro foi no e-mail ou na senha', async () => {
    const { email } = await contaPronta();
    expect(await codigo(await entrar(email, 'senha errada aqui'))).toEqual([401, 'INVALID_EMAIL_OR_PASSWORD']);
    expect(await codigo(await entrar(novoEmail()))).toEqual([401, 'INVALID_EMAIL_OR_PASSWORD']);
  });

  it('bloqueia quem tenta muitas senhas seguidas', async () => {
    const { email } = await contaPronta();
    const ip = novoIp();
    const respostas: number[] = [];
    for (let i = 0; i < 10; i++) respostas.push((await post('sign-in/email', { email, password: `tentativa ${i}` }, { ip })).status);
    expect(respostas).toEqual([...Array(8).fill(401), 429, 429]);
  });
});

describe('senha nova', () => {
  it('o link vale uma vez, troca a senha e encerra as outras entradas', async () => {
    const { email, cookie } = await contaPronta();
    expect((await post('request-password-reset', { email })).status).toBe(200);
    const link = linkDe(chegou(email).at(-1));
    expect(link.pathname).toBe('/entrar/nova-senha');
    const token = link.searchParams.get('token')!;
    expect(JSON.stringify(await db.select().from(verification))).not.toContain(token);
    expect(await codigo(await post('reset-password', { token, newPassword: 'senha12345' }))).toEqual([400, 'SENHA']);
    expect((await post('reset-password', { token, newPassword: 'mandacaru florido' })).status).toBe(200);
    expect(await codigo(await post('reset-password', { token, newPassword: 'mandacaru de novo' }))).toEqual([400, 'INVALID_TOKEN']);
    expect(await auth.api.getSession({ headers: new Headers({ cookie }) })).toBeNull();
    expect([(await entrar(email)).status, (await entrar(email, 'mandacaru florido')).status]).toEqual([401, 200]);
  });

  it('trocar a senha cancela os outros links já enviados', async () => {
    const { email } = await contaPronta();
    for (let i = 0; i < 2; i++) await post('request-password-reset', { email });
    const [antigo, novo] = chegou(email).slice(-2).map((m) => linkDe(m).searchParams.get('token'));
    expect(novo).not.toBe(antigo);
    expect((await post('reset-password', { token: novo, newPassword: 'mandacaru florido' })).status).toBe(200);
    expect(await codigo(await post('reset-password', { token: antigo, newPassword: 'senha do intruso' }))).toEqual([400, 'INVALID_TOKEN']);
  });

  it('responde igual para e-mail sem conta e não manda nada', async () => {
    const { email } = await contaPronta();
    const ninguem = novoEmail();
    const [a, b] = [await post('request-password-reset', { email }), await post('request-password-reset', { email: ninguem })];
    expect([b.status, await b.json()]).toEqual([a.status, await a.json()]);
    expect(chegou(ninguem)).toEqual([]);
  });

  it('não cria senha em conta do Discord', async () => {
    const conta = await novaConta(db);
    const interno = `${conta.discordId}@discord.invalid`;
    await post('request-password-reset', { email: interno });
    expect(chegou(interno)).toEqual([]);
  });

  it('quem prova que o e-mail é seu toma a conta de quem se cadastrou com ele', async () => {
    const email = novoEmail();
    await cadastrar(email, { password: 'senha do impostor' });
    await post('request-password-reset', { email });
    await post('reset-password', { token: linkDe(chegou(email).at(-1)).searchParams.get('token'), newPassword: SENHA });
    expect([(await entrar(email)).status, (await entrar(email, 'senha do impostor')).status]).toEqual([200, 401]);
  });
});

describe('ligar o Discord', () => {
  it('liga à conta de e-mail, mantém o e-mail e passa a mostrar o nick de lá', async () => {
    const { id, email, cookie } = await contaPronta();
    const d = novoDiscord('Falcão Negro');
    expect((await peloDiscord('link-social', d.code, cookie)).headers.get('location')).toMatch(/\/perfil$/);
    expect(await buscarConta(db, id)).toMatchObject({ nick: 'Falcão Negro', discordId: d.id, email });
    expect(JSON.stringify(await db.select().from(account).where(eq(account.userId, id)))).not.toContain('segredo-');
    expect(chegou(email).at(-1)).toMatchObject({ assunto: 'Um Discord foi conectado à sua conta', botao: { endereco: `${SITE}/perfil` } });

    // Entrar pelo Discord cai na mesma conta e não apaga o e-mail, então a senha continua valendo.
    const entrada = await peloDiscord('sign-in/social', d.code);
    expect((await auth.api.getSession({ headers: new Headers({ cookie: cookies(entrada) }) }))!.user.id).toBe(id);
    expect(await contaDe(email)).toMatchObject({ id, emailVerified: true });
    expect((await entrar(email)).status).toBe(200);
  });

  it('não liga um Discord que já tem conta no site, nem sem ter entrado, nem um segundo', async () => {
    const d = novoDiscord();
    await peloDiscord('sign-in/social', d.code);
    const { id, cookie } = await contaPronta();
    expect((await peloDiscord('link-social', d.code, cookie)).headers.get('location')).toContain('error=account_already_linked_to_different_user');
    expect((await buscarConta(db, id))!.discordId).toBeNull();
    expect((await peloDiscord('link-social', d.code)).status).toBe(401);
    const [primeiro, segundo] = [novoDiscord(), novoDiscord()];
    await peloDiscord('link-social', primeiro.code, cookie);
    expect((await peloDiscord('link-social', segundo.code, cookie)).headers.get('location')).toContain('error=');
    expect((await buscarConta(db, id))!.discordId).toBe(primeiro.id);
  });

  async function comprarSemDiscord(id: string, produto = 'vip-3'): Promise<Pedido> {
    const conta = (await buscarConta(db, id))!;
    const r = await criarPedido(db, conta, { chave: randomUUID(), itens: [{ id: produto, quantidade: 1 }], nomeReal: 'Maria', nickJogo: 'Lobo', idJogo: ID_DO_JOGO, discordNick: '@lobo.gc', aceitaTroca: false });
    if (!r.ok) throw new Error(JSON.stringify(r.erro));
    return (await buscarPedido(db, r.referencia))!;
  }
  const tarefasDe = async (p: Pedido) => (await db.select().from(tarefaDoBot).where(eq(tarefaDoBot.pedidoId, p.id))).map((t) => [t.tipo, t.situacao, t.erro]);

  it('os pedidos passam a ter o Discord, e o cargo de um VIP já pago espera a equipe', async () => {
    const { id, cookie } = await contaPronta();
    const equipe = await novaConta(db, { equipe: true });
    const mudar = (p: Pedido, de: 'AGUARDANDO' | 'PAGO', para: 'PAGO' | 'ENTREGUE' | 'CANCELADO') => mudarSituacao(db, equipe, { referencia: p.referencia, de, para, motivo: 'x', comBot: true });
    const [primeiro, segundo, aberto, cancelado] = [await comprarSemDiscord(id), await comprarSemDiscord(id), await comprarSemDiscord(id), await comprarSemDiscord(id, 'patch-rhs')];
    for (const p of [primeiro, segundo]) await mudar(p, 'AGUARDANDO', 'PAGO');
    await mudar(primeiro, 'PAGO', 'ENTREGUE');
    await mudar(cancelado, 'AGUARDANDO', 'CANCELADO');
    expect(await tarefasDe(segundo)).toEqual([]);

    const d = novoDiscord('Lobo');
    await peloDiscord('link-social', d.code, cookie);
    for (const p of [segundo, aberto]) expect(await buscarPedido(db, p.referencia)).toMatchObject({ discordId: d.id, discordNick: 'Lobo' });
    // Nos encerrados, o nick digitado não passa por nick do Discord.
    for (const p of [primeiro, cancelado]) expect(await buscarPedido(db, p.referencia)).toMatchObject({ discordId: d.id, discordNick: 'lobo.gc (escrito pela pessoa)' });
    // A equipe pode já ter dado o cargo à mão, e a outra pessoa.
    for (const p of [primeiro, segundo]) expect(await tarefasDe(p)).toEqual([['VIP', 'FALHOU', 'ligouDepois']]);
    expect(await tarefasDe(aberto)).toEqual([]);
    // O que for pago depois de ligar sai sozinho.
    await mudar(aberto, 'AGUARDANDO', 'PAGO');
    expect((await tarefasDe(aberto)).map(([tipo, situacao]) => [tipo, situacao]).sort()).toEqual([['PAGAMENTO', 'PENDENTE'], ['VIP', 'PENDENTE']]);
  });

  it('desconectar tira o acesso do Discord e encerra as outras entradas', async () => {
    const { id, email, cookie } = await contaPronta();
    const p = await comprarSemDiscord(id);
    const intruso = novoDiscord('Intruso');
    await peloDiscord('link-social', intruso.code, cookie);
    const doIntruso = cookies(await peloDiscord('sign-in/social', intruso.code));
    const minha = (await auth.api.getSession({ headers: new Headers({ cookie }) }))!;
    expect(await desligarDiscord(db, id, minha.session.id)).toBe(true);
    expect(await auth.api.getSession({ headers: new Headers({ cookie: doIntruso }) })).toBeNull();
    expect(await auth.api.getSession({ headers: new Headers({ cookie }) })).not.toBeNull();
    expect(await buscarConta(db, id)).toMatchObject({ discordId: null, email });
    expect((await buscarPedido(db, p.referencia))!.discordId).toBeNull();
    // O Discord dele agora abre outra conta, vazia, e a dona pode ligar o próprio.
    const outra = await auth.api.getSession({ headers: new Headers({ cookie: cookies(await peloDiscord('sign-in/social', intruso.code)) }) });
    expect(outra!.user.id).not.toBe(id);
    const meu = novoDiscord();
    await peloDiscord('link-social', meu.code, cookie);
    expect((await buscarConta(db, id))!.discordId).toBe(meu.id);
  });

  it('quem só tem o Discord não consegue desconectar e ficar sem entrada', async () => {
    const conta = await novaConta(db);
    expect(await desligarDiscord(db, conta.id, 'x')).toBe(false);
    expect((await buscarConta(db, conta.id))!.discordId).toBe(conta.discordId);
  });
});
