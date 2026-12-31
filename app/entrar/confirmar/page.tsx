import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ConfirmarEmail } from '@/components/formularios-de-conta';
import { emailLigado } from '@/lib/ambiente';
import { caminhoInterno } from '@/lib/caminho';
import { paginaPrivada } from '@/lib/pagina';

// O endereço traz o código do e-mail. Ele não pode ir para outro site quando a pessoa clica em um link.
export const metadata: Metadata = { ...paginaPrivada('Confirmar e-mail'), referrer: 'no-referrer' };

export default async function Confirmar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!emailLigado()) notFound();
  const { token, voltar } = await searchParams;
  return (
    <section className="faixa mapa">
      <div className="in pilha estreita">
        <h1>Confirmar e-mail</h1>
        {typeof token === 'string' && token ? (
          <>
            <p>Escreva a senha que você escolheu no cadastro. Depois disso, a conta já fica aberta.</p>
            <ConfirmarEmail token={token} voltar={caminhoInterno(voltar)} />
          </>
        ) : (
          <>
            <p>O endereço está incompleto. Abra o link do e-mail de novo.</p>
            <Link className="bt" href="/entrar">
              Ir para a entrada
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
