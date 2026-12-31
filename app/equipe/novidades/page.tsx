import Link from 'next/link';
import { AbasDaEquipe } from '@/components/abas-da-equipe';
import { porExtensoComAno } from '@/lib/datas';
import { banco } from '@/lib/db';
import { todasAsNovidades } from '@/lib/novidades';
import { paginaPrivada } from '@/lib/pagina';
import { exigirEquipe } from '@/lib/sessao';

export const metadata = paginaPrivada('Novidades da equipe');

export default async function NovidadesDaEquipe() {
  await exigirEquipe();
  const novidades = await todasAsNovidades(banco());
  return (
    <section className="faixa">
      <div className="in">
        <AbasDaEquipe aqui="novidades" />
        <h1 style={{ margin: '14px 0 22px' }}>Novidades</h1>
        <Link className="bt" href="/equipe/novidades/nova">
          Escrever novidade
        </Link>
        {novidades.length ? (
          <ol className="ped" style={{ marginTop: 26 }}>
            {novidades.map((n) => (
              <li key={n.id}>
                <Link href={`/equipe/novidades/${n.id}`}>
                  <span className="l">
                    <b>{n.titulo}</b>
                    <span className={n.publicada ? 'sit PAGO' : 'sit AGUARDANDO'}>{n.publicada ? 'No site' : 'Fora do site'}</span>
                  </span>
                  <span className="fraca">{porExtensoComAno(n.data)}</span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p style={{ marginTop: 26 }}>Nenhuma novidade escrita ainda.</p>
        )}
      </div>
    </section>
  );
}
