import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CriarSenhaNova } from '@/components/formularios-de-conta';
import { emailLigado } from '@/lib/ambiente';
import { paginaPrivada } from '@/lib/pagina';

// O endereço traz o código da senha. Ele não pode ir para outro site quando a pessoa clica em um link.
export const metadata: Metadata = { ...paginaPrivada('Criar senha nova'), referrer: 'no-referrer' };

export default async function NovaSenha({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!emailLigado()) notFound();
  const { token } = await searchParams;
  return (
    <section className="faixa mapa">
      <div className="in pilha estreita">
        <h1>Criar senha nova</h1>
        {typeof token === 'string' && token ? (
          <CriarSenhaNova token={token} />
        ) : (
          <>
            <p>O endereço está incompleto. Abra o link do e-mail de novo ou peça outro.</p>
            <Link className="bt" href="/entrar/senha">
              Pedir outro link
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
