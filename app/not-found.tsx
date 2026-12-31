import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Página não encontrada' };

export default function NaoEncontrada() {
  return (
    <section className="faixa mapa">
      <div className="in pilha">
        <h1>Aqui não tem nada</h1>
        <p>O endereço mudou ou nunca existiu. Volte ao início e siga por lá.</p>
        <Link className="bt" href="/">
          Voltar ao início
        </Link>
      </div>
    </section>
  );
}
