import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EntrarComDiscord } from '@/components/entrar-com-discord';
import { caminhoInterno } from '@/lib/caminho';
import { paginaPrivada } from '@/lib/pagina';
import { contaAtual } from '@/lib/sessao';

export const metadata = paginaPrivada('Entrar');

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Entrar({ searchParams }: Props) {
  const { voltar, error } = await searchParams;
  const destino = caminhoInterno(voltar);
  if (await contaAtual()) redirect(destino);
  return (
    <section className="faixa mapa" style={{ minHeight: '60vh' }}>
      <div className="in pilha">
        <h1>Entrar</h1>
        {error && (
          <p className="av" role="alert">
            {error === 'access_denied'
              ? 'Você cancelou a entrada no Discord. Nada foi criado. Pode tentar de novo quando quiser.'
              : 'O Discord não respondeu como deveria e a entrada não foi concluída. Tente de novo.'}
          </p>
        )}
        <p>Use a sua conta do Discord. O site só vê quem você é: não recebe seu e-mail, sua senha nem a lista dos seus servidores.</p>
        <EntrarComDiscord voltar={destino} />
        <p>
          <Link href="/privacidade">O que guardamos e como apagar</Link>
        </p>
      </div>
    </section>
  );
}
