import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TextoSimples } from '@/components/texto-simples';
import { novidadeDoSite } from '@/lib/conteudo-do-site';
import { porExtensoComAno } from '@/lib/datas';
import { metadados } from '@/lib/pagina';

type Props = { params: Promise<{ slug: string }> };
const buscar = async ({ params }: Props) => {
  const { slug } = await params;
  return novidadeDoSite(slug);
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
        <TextoSimples texto={n.texto} />
        <div className="par" style={{ marginTop: 34 }}>
          {n.linkTexto &&
            n.linkEndereco &&
            (n.linkEndereco.startsWith('/') ? (
              <Link className="bt" href={n.linkEndereco}>
                {n.linkTexto}
              </Link>
            ) : (
              <a className="bt" href={n.linkEndereco} target="_blank" rel="noopener">
                {n.linkTexto}
              </a>
            ))}
          <Link className="bt contorno" href="/novidades">
            Ver todas as novidades
          </Link>
        </div>
      </div>
    </article>
  );
}
