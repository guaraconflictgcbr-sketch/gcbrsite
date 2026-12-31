import { Fechamento } from '@/components/fechamento';
import { banco } from '@/lib/db';
import { paginaPrivada } from '@/lib/pagina';
import { vipDaConta } from '@/lib/pedidos';
import { exigirConta } from '@/lib/sessao';

export const metadata = paginaPrivada('Fechar pedido');

export default async function Fechar() {
  const conta = await exigirConta('/fechar');
  const vip = await vipDaConta(banco(), conta.id);
  return (
    <section className="faixa">
      <div className="in">
        <h1 style={{ marginBottom: 30 }}>Fechar pedido</h1>
        <Fechamento nickDiscord={conta.nick} nickJogo={conta.nickJogo ?? ''} vipAtivo={vip?.ativo ? { nivel: vip.nivel, faltam: vip.faltam } : null} />
      </div>
    </section>
  );
}
