'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const paginas = [
  ['/', 'Início'],
  ['/loja', 'Loja'],
  ['/novidades', 'Novidades'],
  ['/mods', 'Mods'],
  ['/historias', 'Histórias'],
] as const;

export function Menu() {
  const aqui = usePathname();
  return (
    <nav className="menu" aria-label="Principal">
      {paginas.map(([href, nome]) => (
        <Link key={href} href={href} aria-current={(href === '/' ? aqui === '/' : aqui.startsWith(href)) ? 'page' : undefined}>
          {nome}
        </Link>
      ))}
    </nav>
  );
}
