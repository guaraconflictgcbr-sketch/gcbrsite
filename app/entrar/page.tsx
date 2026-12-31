import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EntrarComDiscord } from '@/components/entrar-com-discord';
import { EntrarComEmail } from '@/components/formularios-de-conta';
import { emailLigado } from '@/lib/ambiente';
import { caminhoInterno } from '@/lib/caminho';
import { paginaPrivada } from '@/lib/pagina';
import { contaAtual } from '@/lib/sessao';

export const metadata = paginaPrivada('Entrar');

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function aviso(erro: unknown): string {
  if (erro === 'access_denied') return 'Você cancelou a entrada no Discord. Nada foi criado. Pode tentar de novo quando quiser.';
  return 'O Discord não respondeu como deveria e a entrada não foi concluída. Tente de novo.';
}

export default async function Entrar({ searchParams }: Props) {
  const { voltar, error } = await searchParams;
  const destino = caminhoInterno(voltar);
  // Quem já entrou só chega aqui com erro quando a volta do Discord falhou ao conectar.
  if (await contaAtual()) redirect(error ? `/perfil?error=${encodeURIComponent(String(error))}` : destino);
  const comEmail = emailLigado();
  return (
    <section className="faixa mapa" style={{ minHeight: '60vh' }}>
      <div className="in pilha">
        <h1>Entrar</h1>
        {error && (
          <p className="av" role="alert">
            {aviso(error)}
          </p>
        )}
        <div className={comEmail ? 'entradas' : undefined}>
          <div className="pilha">
            {comEmail && <h2>Com o Discord</h2>}
            <p>
              {comEmail && 'É o jeito mais rápido, e a equipe já sabe para quem dar o VIP. '}O site só vê quem você é: não recebe do Discord o seu e-mail, a sua senha nem a lista dos seus servidores.
            </p>
            <EntrarComDiscord voltar={destino} />
          </div>
          {comEmail && (
            <div className="pilha">
              <h2>Com e-mail e senha</h2>
              <EntrarComEmail voltar={destino} />
            </div>
          )}
        </div>
        <p>
          <Link href="/privacidade">O que guardamos e como apagar</Link>
        </p>
      </div>
    </section>
  );
}
