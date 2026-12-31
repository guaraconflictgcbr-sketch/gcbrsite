import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AcoesDoPedido } from '@/components/acoes-do-pedido';
import { Copiar } from '@/components/copiar';
import { comHora, contarDias, porExtenso } from '@/lib/datas';
import { vipDoNivel } from '@/content/produtos';
import { banco } from '@/lib/db';
import { reais } from '@/lib/dinheiro';
import { nomeDaSituacao } from '@/lib/exibicao';
import { paginaPrivada } from '@/lib/pagina';
import { buscarPedido, comandosDoBot, eventosDoPedido, vipDaConta } from '@/lib/pedidos';
import { mostrarReferencia } from '@/lib/referencia';
import { exigirEquipe } from '@/lib/sessao';

export const metadata: Metadata = paginaPrivada('Pedido da equipe');

export default async function PedidoDaEquipe({ params }: { params: Promise<{ ref: string }> }) {
  await exigirEquipe();
  const { ref } = await params;
  const db = banco();
  const pedido = (await buscarPedido(db, decodeURIComponent(ref))) ?? notFound();
  const [eventos, comandos, vip] = await Promise.all([eventosDoPedido(db, pedido.id), comandosDoBot(db, pedido), vipDaConta(db, pedido.usuarioId)]);
  const codigo = mostrarReferencia(pedido.referencia);
  return (
    <section className="faixa">
      <div className="in">
        <Link className="lk" href="/equipe">
          Voltar aos pedidos
        </Link>
        <div className="lado" style={{ marginTop: 14 }}>
          <div className="pilha" style={{ alignContent: 'start' }}>
            <h1 style={{ fontSize: 'clamp(38px, 4.6vw, 58px)' }}>{codigo}</h1>
            <p className={`sit ${pedido.situacao}`}>{nomeDaSituacao[pedido.situacao]}</p>
            <dl className="ficha" style={{ width: '100%' }}>
              <div>
                <dt>Valor</dt>
                <dd style={{ fontSize: 22 }}>{reais(pedido.totalCentavos)}</dd>
              </div>
              <div>
                <dt>Nome real</dt>
                <dd>{pedido.nomeReal}</dd>
              </div>
              <div>
                <dt>Discord</dt>
                <dd>{pedido.discordNick}</dd>
              </div>
              <div>
                <dt>Identificador no Discord</dt>
                <dd>{pedido.discordId}</dd>
              </div>
              <div>
                <dt>Nick no jogo</dt>
                <dd>{pedido.nickJogo}</dd>
              </div>
              <div>
                <dt>VIP da conta hoje</dt>
                <dd>{vip?.ativo ? `${vipDoNivel(vip.nivel)?.titulo}, ${contarDias(vip.faltam)}, até ${porExtenso(vip.venceEm)}` : 'Nenhum ativo'}</dd>
              </div>
            </dl>
          </div>
          <div style={{ display: 'grid', gap: 36, alignContent: 'start' }}>
            <div>
              <h2 style={{ marginBottom: 14 }}>Itens</h2>
              <dl className="ficha">
                {pedido.itens.map((i) => (
                  <div key={i.id}>
                    <dt>{i.quantidade > 1 ? `${i.quantidade} unidades de ${reais(i.precoCentavos)}` : reais(i.precoCentavos)}</dt>
                    <dd>{i.nome}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <AcoesDoPedido referencia={pedido.referencia} codigo={codigo} situacao={pedido.situacao} valor={reais(pedido.totalCentavos)} nomeReal={pedido.nomeReal} />
            {comandos.length > 0 && (
              <div className="pilha">
                <h2>No Discord</h2>
                <p>
                  {pedido.situacao === 'CANCELADO'
                    ? 'O VIP deste pedido saiu do site. Para o cargo no Discord ficar igual:'
                    : comandos.length > 1
                      ? 'A pessoa trocou de nível. Tire o VIP antigo antes, porque o bot soma os dias de quem já é VIP:'
                      : 'Cole este comando para o bot dar o cargo de VIP:'}
                </p>
                {comandos.map((c) => (
                  <div key={c} className="pilha" style={{ width: '100%', gap: 8 }}>
                    <code className="codigo" data-testid="comando">
                      {c}
                    </code>
                    <Copiar className="bt contorno" texto={c} aviso="Comando copiado">
                      Copiar comando
                    </Copiar>
                  </div>
                ))}
              </div>
            )}
            <div>
              <h2 style={{ marginBottom: 14 }}>Histórico</h2>
              <ol className="eventos">
                <li>
                  Pedido feito por {pedido.discordNick} <span className="fraca">em {comHora(pedido.criadoEm)}</span>
                </li>
                {eventos.map((e) => (
                  <li key={e.id}>
                    {nomeDaSituacao[e.de]} para <b>{nomeDaSituacao[e.para]}</b>, por {e.autorNome} <span className="fraca">em {comHora(e.criadoEm)}</span>
                    {e.motivo && (
                      <>
                        <br />
                        Motivo: {e.motivo}
                      </>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
