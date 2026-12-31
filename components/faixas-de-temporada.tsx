import Image from 'next/image';
import type { Temporada } from '@/content/temporadas';

export function FaixaDeTemporada({ temporada, legenda, titulo: Titulo = 'h3' }: { temporada: Temporada; legenda: string; titulo?: 'h2' | 'h3' }) {
  return (
    <article style={{ backgroundColor: temporada.cena.chao }}>
      <div className="quadro">
        <Image className="cena" src={temporada.cena.faixa} alt="" fill unoptimized />
      </div>
      <div>
        <Titulo>{temporada.nome}</Titulo>
        <p>{legenda}</p>
      </div>
    </article>
  );
}
