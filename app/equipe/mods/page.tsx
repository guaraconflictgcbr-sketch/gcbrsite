import { AbasDaEquipe } from '@/components/abas-da-equipe';
import { PainelDeMods } from '@/components/painel-de-mods';
import { dataDe, diaEmBrasilia } from '@/lib/datas';
import { banco } from '@/lib/db';
import { lerMods } from '@/lib/mods';
import { paginaPrivada } from '@/lib/pagina';
import { exigirEquipe } from '@/lib/sessao';

export const metadata = paginaPrivada('Mods da equipe');

export default async function ModsDaEquipe() {
  await exigirEquipe();
  return (
    <section className="faixa">
      <div className="in">
        <AbasDaEquipe aqui="mods" />
        <h1 style={{ margin: '14px 0 22px' }}>Mods</h1>
        <PainelDeMods grupos={await lerMods(banco())} hoje={dataDe(diaEmBrasilia(new Date()))} />
      </div>
    </section>
  );
}
