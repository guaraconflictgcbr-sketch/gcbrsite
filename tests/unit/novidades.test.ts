import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Conta } from '@/lib/conta';
import type { Banco } from '@/lib/db';
import { mod, novidade } from '@/lib/db/esquema';
import { adicionarMods, apagarMod, lerMods, mudarMod } from '@/lib/mods';
import { apagarNovidade, dataValida, enderecoValido, novidadePorId, novidadePublicada, novidadesPublicadas, salvarNovidade, slugDe, todasAsNovidades } from '@/lib/novidades';
import { lerTexto } from '@/lib/texto';
import { bancoDeTeste, novaConta } from '../apoio/banco';

let db: Banco;
let autor: Conta;
beforeEach(async () => {
  db = await bancoDeTeste();
  await db.delete(novidade);
  await db.delete(mod);
  autor = await novaConta(db, { equipe: true });
});

const dados = (resto = {}) => ({ titulo: 'Mapa novo no servidor', data: '2027-01-05', resumo: 'Resumo.', texto: 'Texto.', linkTexto: '', linkEndereco: '', publicada: true, ...resto });
const lido = (n: { id: string; atualizadoEm: Date }) => ({ id: n.id, lidoEm: n.atualizadoEm.toISOString() });
async function salvar(resto = {}, alvo: { id: string; lidoEm: string } | null = null) {
  const r = await salvarNovidade(db, autor.id, alvo, dados(resto));
  if (!r.ok) throw new Error(JSON.stringify(r));
  return (await novidadePorId(db, r.id))!;
}

describe('texto das novidades', () => {
  it('separa parágrafos, listas e subtítulos', () => {
    expect(lerTexto('Um\ndois\n\n## O que mudou\n- a\n- b\n\nFim')).toEqual([
      { tipo: 'paragrafo', texto: 'Um dois' },
      { tipo: 'subtitulo', texto: 'O que mudou' },
      { tipo: 'lista', itens: ['a', 'b'] },
      { tipo: 'paragrafo', texto: 'Fim' },
    ]);
  });
  it('aceita quebra de linha do Windows e não interpreta HTML', () => {
    expect(lerTexto('<b>oi</b>\r\n\r\n* item\r\n')).toEqual([
      { tipo: 'paragrafo', texto: '<b>oi</b>' },
      { tipo: 'lista', itens: ['item'] },
    ]);
    expect(lerTexto(' \n ')).toEqual([]);
  });
});

describe('campos', () => {
  it.each([['2027-02-28', true], ['2027-02-29', false], ['2028-02-29', true], ['2027-13-01', false], ['28/02/2027', false], ['', false]])('data %s', (data, ok) => expect(dataValida(data)).toBe(ok));
  it.each([
    ['/loja', true],
    ['https://discord.gg/abc', true],
    ['http://exemplo.com', false],
    ['//exemplo.com', false],
    ['/\\exemplo.com', false],
    ['javascript:alert(1)', false],
    ['https://', false],
    ['/loja com espaço', false],
    ['loja', false],
  ])('endereço %s', (endereco, ok) => expect(enderecoValido(endereco)).toBe(ok));
  it.each([['Troca de mods: já saiu!', 'troca-de-mods-ja-saiu'], ['ÇÃO & cia', 'cao-cia'], ['!!!', 'novidade'], ['a'.repeat(90), 'a'.repeat(60)]])('endereço de "%s"', (titulo, slug) => expect(slugDe(titulo)).toBe(slug));
});

describe('novidades no banco', () => {
  it('cria, publica e mostra da mais recente para a mais antiga', async () => {
    await salvar({ titulo: 'Antiga', data: '2027-01-01' });
    await salvar({ titulo: 'Recente', data: '2027-01-09' });
    await salvar({ titulo: 'Rascunho', data: '2027-01-10', publicada: false });
    expect((await novidadesPublicadas(db)).map((n) => n.titulo)).toEqual(['Recente', 'Antiga']);
    expect((await todasAsNovidades(db)).map((n) => n.titulo)).toEqual(['Rascunho', 'Recente', 'Antiga']);
    expect(await novidadePublicada(db, 'rascunho')).toBeNull();
    expect((await novidadesPublicadas(db, 1)).map((n) => n.titulo)).toEqual(['Recente']);
  });

  it('dá endereços diferentes a títulos iguais e não muda o endereço ao editar', async () => {
    expect([(await salvar()).slug, (await salvar()).slug, (await salvar()).slug]).toEqual(['mapa-novo-no-servidor', 'mapa-novo-no-servidor-2', 'mapa-novo-no-servidor-3']);
    const n = await salvar({ titulo: 'Outro nome' });
    expect(await salvar({ titulo: 'Título corrigido', linkTexto: 'Abrir', linkEndereco: '/loja' }, lido(n))).toMatchObject({ id: n.id, slug: 'outro-nome', titulo: 'Título corrigido', linkEndereco: '/loja' });
  });

  it('duas pessoas criando o mesmo título ao mesmo tempo não se atrapalham', async () => {
    const criadas = await Promise.all([salvar(), salvar(), salvar()]);
    expect(new Set(criadas.map((n) => n.slug)).size).toBe(3);
  });

  it('diz o que está errado em cada campo e não grava nada', async () => {
    const campos = async (resto: object) => {
      const r = await salvarNovidade(db, autor.id, null, dados(resto));
      return r.ok || r.erro !== 'campos' ? r : Object.keys(r.campos);
    };
    expect(await campos({ titulo: ' ', data: '2027-02-30', resumo: '', texto: '' })).toEqual(['titulo', 'data', 'resumo', 'texto']);
    expect(await campos({ titulo: 'x'.repeat(91) })).toEqual(['titulo']);
    expect(await campos({ linkTexto: 'Abrir' })).toEqual(['linkEndereco']);
    expect(await campos({ linkEndereco: '/loja' })).toEqual(['linkTexto']);
    expect(await campos({ linkTexto: 'Abrir', linkEndereco: 'javascript:alert(1)' })).toEqual(['linkEndereco']);
    expect(await todasAsNovidades(db)).toEqual([]);
  });

  it('não passa por cima do que outra pessoa salvou depois', async () => {
    const n = await salvar();
    const deBruno = await salvarNovidade(db, autor.id, lido(n), dados({ publicada: false }), new Date(n.atualizadoEm.getTime() + 5000));
    expect(deBruno).toMatchObject({ ok: true });
    for (const lidoEm of [lido(n).lidoEm, '', 'ontem']) expect(await salvarNovidade(db, autor.id, { id: n.id, lidoEm }, dados({ titulo: 'Da Ana' }))).toEqual({ ok: false, erro: 'mudou' });
    const agora = (await novidadePorId(db, n.id))!;
    expect(agora).toMatchObject({ publicada: false, titulo: n.titulo });
    expect(await salvar({ titulo: 'Da Ana' }, lido(agora))).toMatchObject({ titulo: 'Da Ana' });
  });

  it('as novidades que vieram da migração também podem ser editadas', async () => {
    const outro = await bancoDeTeste();
    const quem = await novaConta(outro, { equipe: true });
    const [n] = await novidadesPublicadas(outro);
    expect(await salvarNovidade(outro, quem.id, lido(n!), dados())).toEqual({ ok: true, id: n!.id });
  });

  it('avisa quando a novidade não existe mais', async () => {
    const n = await salvar();
    expect(await apagarNovidade(db, n.id)).toBe(true);
    expect(await apagarNovidade(db, n.id)).toBe(false);
    for (const id of [n.id, randomUUID(), 'nada']) expect(await salvarNovidade(db, autor.id, { ...lido(n), id }, dados())).toEqual({ ok: false, erro: 'inexistente' });
  });
});

describe('mods no banco', () => {
  const nomes = async () => Object.fromEntries((await lerMods(db)).filter((g) => g.mods.length).map((g) => [g.grupo, g.mods.map((m) => m.nome)]));
  const incluir = (texto: string, grupo = 'ADICIONADO', data = '') => adicionarMods(db, autor.id, { nomes: texto, grupo, data });

  it('inclui vários de uma vez, sem repetir', async () => {
    expect(await incluir('RHS\n  ACM   BMP-3 \n\nrhs\n')).toEqual({ ok: true, novos: 2, movidos: 0 });
    expect(await nomes()).toEqual({ ADICIONADO: ['ACM BMP-3', 'rhs'] });
  });

  it('um mod que já existe só muda de grupo e de data', async () => {
    await incluir('RHS\nWCS BMP-3');
    expect(await incluir('wcs bmp-3\nNovo', 'REMOVIDO', '2027-01-02')).toEqual({ ok: true, novos: 1, movidos: 1 });
    expect(await nomes()).toEqual({ ADICIONADO: ['RHS'], REMOVIDO: ['Novo', 'WCS BMP-3'] });
  });

  it('em cada grupo, os mais recentes vêm primeiro e os sem data por último', async () => {
    await incluir('Sem data', 'REMOVIDO');
    await incluir('Velho', 'REMOVIDO', '2026-12-01');
    await incluir('Novo', 'REMOVIDO', '2027-01-01');
    expect((await nomes()).REMOVIDO).toEqual(['Novo', 'Velho', 'Sem data']);
  });

  it('recusa lista vazia, nome longo, grupo e data inválidos', async () => {
    for (const r of [await incluir(' \n '), await incluir('x'.repeat(81)), await incluir('A', 'OUTRO'), await incluir('A', 'REMOVIDO', '2027-02-30'), await incluir(Array.from({ length: 51 }, (_, i) => `m${i}`).join('\n'))]) {
      expect(r).toEqual({ ok: false, erro: expect.any(String) });
    }
    expect(await nomes()).toEqual({});
  });

  it('edita e tira da lista, sem deixar dois com o mesmo nome', async () => {
    await incluir('Um\nDois');
    const [dois, um] = (await lerMods(db))[0]!.mods;
    expect(await mudarMod(db, autor.id, um!.id, { nome: 'DOIS', grupo: 'ADICIONADO', data: '' })).toEqual({ ok: false, erro: 'Já existe um mod com esse nome.' });
    expect(await mudarMod(db, autor.id, um!.id, { nome: 'UM', grupo: 'EM_TESTE', data: '2027-01-03' })).toMatchObject({ ok: true });
    expect(await nomes()).toEqual({ ADICIONADO: ['Dois'], EM_TESTE: ['UM'] });
    expect(await apagarMod(db, dois!.id)).toBe(true);
    expect(await apagarMod(db, dois!.id)).toBe(false);
    expect(await mudarMod(db, autor.id, dois!.id, { nome: 'Dois', grupo: 'ADICIONADO', data: '' })).toMatchObject({ ok: false });
  });
});
