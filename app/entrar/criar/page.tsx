import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CriarConta } from '@/components/formularios-de-conta';
import { emailLigado } from '@/lib/ambiente';
import { caminhoInterno } from '@/lib/caminho';
import { paginaPrivada } from '@/lib/pagina';
import { contaAtual } from '@/lib/sessao';

export const metadata = paginaPrivada('Criar conta');

export default async function Criar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!emailLigado()) notFound();
  const destino = caminhoInterno((await searchParams).voltar);
  if (await contaAtual()) redirect(destino);
  return (
    <section className="faixa mapa">
      <div className="in pilha estreita">
        <h1>Criar conta</h1>
        <p>
          Tem Discord? <Link href={`/entrar?voltar=${encodeURIComponent(destino)}`}>Entre com ele</Link> e não precisa criar senha.
        </p>
        <CriarConta voltar={destino} />
        <p>
          <Link href="/privacidade">O que guardamos e como apagar</Link>
        </p>
      </div>
    </section>
  );
}
