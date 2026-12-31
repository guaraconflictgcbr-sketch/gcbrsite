import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { novidades } from '@/content/novidades';
import { porExtensoComAno } from '@/lib/datas';
import { metadados } from '@/lib/pagina';

type Props = { params: Promise<{ slug: string }> };
const buscar = async ({ params }: Props) => {
  const { slug } = await params;
  return novidades.find((n) => n.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const n = await buscar(props);
  return n ? metadados(n.titulo, n.resumo, 'article') : {};
}

export default async function PaginaDaNovidade(props: Props) {
  const n = (await buscar(props)) ?? notFound();
  return (
    <article className="faixa">
      <div className="in">
        <header className="cabeca">
          <time className="fraca" dateTime={n.data}>
            {porExtensoComAno(n.data)}
          </time>
          <h1>{n.titulo}</h1>
          <p className="fraca">{n.resumo}</p>
        </header>
        <div className="texto">
          {n.paragrafos.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {n.lista && (
            <>
              <h2>{n.lista.titulo}</h2>
              <ul>
                {n.lista.itens.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="par" style={{ marginTop: 34 }}>
          {n.link && (
            <Link className="bt" href={n.link.href}>
              {n.link.texto}
            </Link>
          )}
          <Link className="bt contorno" href="/novidades">
            Ver todas as novidades
          </Link>
        </div>
      </div>
    </article>
  );
}
