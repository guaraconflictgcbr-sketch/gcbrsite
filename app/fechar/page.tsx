import { AvisoDaLigacao } from '@/components/aviso-da-ligacao';
import { Fechamento } from '@/components/fechamento';
import { banco } from '@/lib/db';
import { paginaPrivada } from '@/lib/pagina';
import { vipDaConta } from '@/lib/pedidos';
import { exigirConta } from '@/lib/sessao';

export const metadata = paginaPrivada('Fechar pedido');

export default async function Fechar({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const conta = await exigirConta('/fechar');
  const { error } = await searchParams;
  const vip = await vipDaConta(banco(), conta.id);
  return (
    <section className="faixa">
      <div className="in">
        <h1 style={{ marginBottom: 30 }}>Fechar pedido</h1>
        {!conta.discordId && error && (
          <div style={{ marginBottom: 24 }}>
            <AvisoDaLigacao erro={error} />
          </div>
        )}
        <Fechamento nickDiscord={conta.discordId ? conta.nick : null} nickJogo={conta.nickJogo ?? ''} idJogo={conta.idJogo ?? ''} vipAtivo={vip?.ativo ? { nivel: vip.nivel, faltam: vip.faltam } : null} />
      </div>
    </section>
  );
}
