import { notFound } from 'next/navigation';
import { PedirSenhaNova } from '@/components/formularios-de-conta';
import { emailLigado } from '@/lib/ambiente';
import { paginaPrivada } from '@/lib/pagina';
import { contaAtual } from '@/lib/sessao';

export const metadata = paginaPrivada('Trocar a senha');

/** Serve para quem esqueceu e para quem já entrou e quer trocar. */
export default async function TrocarSenha() {
  if (!emailLigado()) notFound();
  const conta = await contaAtual();
  return (
    <section className="faixa mapa">
      <div className="in pilha estreita">
        <h1>Trocar a senha</h1>
        <p>Escreva o e-mail da sua conta. Mandamos um link para você criar uma senha nova.</p>
        <PedirSenhaNova email={conta?.email ?? ''} />
        <p className="fraca">Quem entra pelo Discord não tem senha no site.</p>
      </div>
    </section>
  );
}
