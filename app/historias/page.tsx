import Link from 'next/link';
import { historias } from '@/content/historias';
import { metadados } from '@/lib/pagina';

export const metadata = metadados('Histórias', 'Quem são os inimigos do servidor Guará Conflict: personagens e organizações por trás das temporadas.');

export default function PaginaDeHistorias() {
  return (
    <>
      <section className="faixa">
        <div className="in cabeca" style={{ marginBottom: 0 }}>
          <h1>Histórias</h1>
          <p className="fraca">Quem está do outro lado da guerra.</p>
        </div>
      </section>
      {historias.map((h, i) => (
        <section key={h.slug} className={`faixa ${i % 2 ? 'mapa' : 'claro'}`}>
          <div className="in lado meio">
            <div className="pilha">
              <p className="fraca">{h.tipo}</p>
              <h2 style={{ fontSize: 'clamp(44px, 7vw, 92px)' }}>
                <Link href={`/historias/${h.slug}`} style={{ textDecoration: 'none' }}>
                  {h.nome}
                </Link>
              </h2>
            </div>
            <div className="pilha">
              <h3>{h.chamada}</h3>
              <p className="fraca">{h.resumo}</p>
              <Link className="lk" href={`/historias/${h.slug}`}>
                Ler a história<span className="so-leitor"> de {h.nome}</span>
              </Link>
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
