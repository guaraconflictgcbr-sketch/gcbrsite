import Link from 'next/link';

export function AbasDaEquipe({ aqui }: { aqui: 'pedidos' | 'temporadas' }) {
  return (
    <nav className="filtros" aria-label="Painel da equipe" style={{ margin: 0 }}>
      <Link href="/equipe" aria-current={aqui === 'pedidos' ? 'page' : undefined}>
        Pedidos
      </Link>
      <Link href="/equipe/temporadas" aria-current={aqui === 'temporadas' ? 'page' : undefined}>
        Temporadas
      </Link>
    </nav>
  );
}
