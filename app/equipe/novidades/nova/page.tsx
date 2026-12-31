import Link from 'next/link';
import { FormularioDeNovidade } from '@/components/formulario-de-novidade';
import { botLigado } from '@/lib/ambiente';
import { dataDe, diaEmBrasilia } from '@/lib/datas';
import { paginaPrivada } from '@/lib/pagina';
import { exigirEquipe } from '@/lib/sessao';

export const metadata = paginaPrivada('Escrever novidade');

export default async function NovaNovidade() {
  await exigirEquipe();
  return (
    <section className="faixa">
      <div className="in">
        <Link className="lk" href="/equipe/novidades">
          Voltar às novidades
        </Link>
        <h1 style={{ margin: '14px 0 26px' }}>Escrever novidade</h1>
        <FormularioDeNovidade
          inicial={{ id: '', lidoEm: '', titulo: '', data: dataDe(diaEmBrasilia(new Date())), resumo: '', texto: '', linkTexto: '', linkEndereco: '', publicada: true }}
          podeAvisar={botLigado()}
        />
      </div>
    </section>
  );
}
