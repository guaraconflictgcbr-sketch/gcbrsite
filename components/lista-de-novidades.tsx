import Link from 'next/link';
import type { Novidade } from '@/content/novidades';
import { porExtenso } from '@/lib/datas';

export function ListaDeNovidades({ novidades, titulo: Titulo = 'h3' }: { novidades: Novidade[]; titulo?: 'h2' | 'h3' }) {
  return (
    <ol className="nots">
      {novidades.map((n) => (
        <li key={n.slug}>
          <time dateTime={n.data}>{porExtenso(n.data)}</time>
          <div>
            <Titulo className="tit">
              <Link href={`/novidades/${n.slug}`}>{n.titulo}</Link>
            </Titulo>
            <p>{n.resumo}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
