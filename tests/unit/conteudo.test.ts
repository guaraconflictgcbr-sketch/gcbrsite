import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { historias } from '@/content/historias';
import { beneficiosDoNivel, itens, vips } from '@/content/produtos';
import { temporadas } from '@/content/temporadas';
import { lerMods } from '@/lib/mods';
import { novidadesPublicadas } from '@/lib/novidades';
import { bancoDeTeste } from '../apoio/banco';
import { MODS, NEWS, PATCHES, SEASONS, VIPS } from '../apoio/site-antigo.mjs';

describe('conteúdo levado do site antigo', () => {
  it('mantém as três temporadas, com o Leste Europeu antes da Beach War', () => {
    expect(temporadas).toHaveLength(SEASONS.length);
    expect(temporadas.map((t) => [t.numero, t.nome, t.inicio])).toEqual([
      [1, 'Egito', SEASONS[0]!.startDate],
      [2, 'Leste Europeu', '2027-01-01'],
      [3, 'Beach War', '2027-02-07'],
    ]);
  });

  it('mantém os níveis de VIP, os preços e a quantidade de benefícios', () => {
    expect(vips.map((v) => [v.nivel, v.titulo.toUpperCase(), v.precoCentavos])).toEqual(VIPS.map((v) => [v.level, v.badge, v.price * 100]));
    for (const antigo of VIPS) expect(beneficiosDoNivel(antigo.level as 1)).toHaveLength(antigo.perks.length);
  });

  it('mantém os patches e a camiseta', () => {
    expect(itens.map((i) => [i.nome, i.precoCentavos])).toEqual([...PATCHES.map((p) => [p.name, p.price * 100]), ['Camiseta personalizada', 3000]]);
  });

  it('mantém todos os mods em cada grupo', async () => {
    const grupos = await lerMods(await bancoDeTeste());
    expect(grupos.map((g) => g.mods.map((m) => m.nome).sort())).toEqual(
      Object.values(MODS).map((g) => g.items.map((i) => (typeof i === 'string' ? i : i.name)).sort()),
    );
  });

  it('mantém as novidades, da mais recente para a mais antiga', async () => {
    const novidades = await novidadesPublicadas(await bancoDeTeste());
    const datas = novidades.map((n) => n.data);
    expect(datas).toEqual(datas.toSorted().reverse());
    expect(datas.map((d) => d.split('-').reverse().join('/')).sort()).toEqual(NEWS.map((n) => n.date).sort());
  });

  it('não tem endereços repetidos nem imagem que não existe', () => {
    expect(new Set(historias.map((i) => i.slug)).size).toBe(historias.length);
    for (const arquivo of [...temporadas.flatMap((t) => [t.cena.arquivo, t.cena.faixa]), ...historias.flatMap((h) => h.imagem?.arquivo ?? [])]) {
      expect(existsSync(`public${arquivo}`), arquivo).toBe(true);
    }
  });
});
