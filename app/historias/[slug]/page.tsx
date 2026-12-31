import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { historias } from '@/content/historias';
import { metadados } from '@/lib/pagina';

type Props = { params: Promise<{ slug: string }> };
const buscar = async ({ params }: Props) => {
  const { slug } = await params;
  return historias.find((h) => h.slug === slug);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const h = await buscar(props);
  return h ? metadados(`${h.nome}: ${h.chamada}`, h.resumo, 'article') : {};
}

export default async function PaginaDaHistoria(props: Props) {
  const h = (await buscar(props)) ?? notFound();
  return (
    <article>
      <header className="faixa mapa">
        <div className="in pilha">
          <p className="fraca">{h.tipo}</p>
          <h1 style={{ fontSize: 'clamp(52px, 9vw, 128px)' }}>{h.nome}</h1>
          <p style={{ fontSize: 21, fontWeight: 600 }}>{h.chamada}</p>
        </div>
      </header>
      <div className="faixa">
        <div className="in lado">
          <div className="pilha" style={{ alignContent: 'start', justifyItems: 'stretch' }}>
            {h.imagem && <Image src={h.imagem.arquivo} alt={h.imagem.descricao} width={480} height={600} style={{ width: '100%', height: 'auto' }} />}
            <dl className="ficha">
              {h.ficha.map((f) => (
                <div key={f.rotulo}>
                  <dt>{f.rotulo}</dt>
                  <dd>{f.valor}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="texto">
            {h.secoes.map((s, i) => (
              <section key={s.titulo} className="texto">
                <h2 style={i ? undefined : { marginTop: 0 }}>{s.titulo}</h2>
                {s.paragrafos.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {s.itens && (
                  <ul>
                    {s.itens.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
      {h.citacao && (
        <div className="faixa claro">
          <figure className="in" style={{ display: 'grid', gap: 18 }}>
            <blockquote className="citacao">{h.citacao.texto}</blockquote>
            <figcaption className="fraca">{h.citacao.autor}</figcaption>
          </figure>
        </div>
      )}
      <nav className="faixa" aria-label="Outras histórias" style={{ paddingBlock: 30 }}>
        <div className="in par">
          {historias
            .filter((o) => o.slug !== h.slug)
            .map((o) => (
              <Link key={o.slug} className="bt contorno" href={`/historias/${o.slug}`}>
                {o.nome}
              </Link>
            ))}
        </div>
      </nav>
    </article>
  );
}
