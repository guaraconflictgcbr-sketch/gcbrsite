import Link from 'next/link';

const abas = [
  ['pedidos', '/equipe', 'Pedidos'],
  ['temporadas', '/equipe/temporadas', 'Temporadas'],
  ['novidades', '/equipe/novidades', 'Novidades'],
  ['mods', '/equipe/mods', 'Mods'],
] as const;

export function AbasDaEquipe({ aqui }: { aqui: (typeof abas)[number][0] }) {
  return (
    <nav className="filtros" aria-label="Painel da equipe" style={{ margin: 0 }}>
      {abas.map(([id, endereco, nome]) => (
        <Link key={id} href={endereco} aria-current={aqui === id ? 'page' : undefined}>
          {nome}
        </Link>
      ))}
    </nav>
  );
}
