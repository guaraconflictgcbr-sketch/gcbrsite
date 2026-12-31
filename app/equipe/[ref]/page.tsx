import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AcoesDoPedido } from '@/components/acoes-do-pedido';
import { Copiar } from '@/components/copiar';
import { NoDiscord } from '@/components/no-discord';
import { comHora, contarDias, porExtenso } from '@/lib/datas';
import { vipDoNivel } from '@/content/produtos';
import { botLigado } from '@/lib/ambiente';
import { botAtivo, tarefasDoPedido } from '@/lib/bot';
import { buscarConta } from '@/lib/conta';
import { banco } from '@/lib/db';
import { reais } from '@/lib/dinheiro';
import { nomeDaSituacao } from '@/lib/exibicao';
import { trocaDeDiscord } from '@/lib/ligar-discord';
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
  const [eventos, conta, vip, tarefas, ativo] = await Promise.all([eventosDoPedido(db, pedido.id), buscarConta(db, pedido.usuarioId), vipDaConta(db, pedido.usuarioId), tarefasDoPedido(db, pedido.id), botAtivo(db)]);
  // Se o pedido foi cancelado com o bot desligado, o que ele fez antes já não vale.
  if (pedido.canceladoEm && tarefas.VIP && tarefas.VIP.criadoEm < pedido.canceladoEm) delete tarefas.VIP;
  const comandos = await comandosDoBot(db, pedido, new Date(), !!tarefas.VIP);
  const vipPago = ['PAGO', 'ENTREGUE'].includes(pedido.situacao) && pedido.itens.some((i) => i.vipNivel);
  const troca = vipPago && conta ? await trocaDeDiscord(db, conta) : null;
  const trocou = !!pedido.discordId && conta?.discordId !== pedido.discordId;
  const codigo = mostrarReferencia(pedido.referencia);
  const outroId = conta?.idJogo && conta.idJogo !== pedido.idJogo ? conta.idJogo : null;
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
                <dt>{pedido.discordId ? 'Discord' : 'Discord que a pessoa escreveu'}</dt>
                <dd>{pedido.discordNick}</dd>
              </div>
              <div>
                <dt>Identificador no Discord</dt>
                <dd>{pedido.discordId ?? 'Conta não conectada'}</dd>
                {trocou && <dd className="falta">A conta não usa mais este Discord. Confirme no ticket quem é a pessoa.</dd>}
              </div>
              <div>
                <dt>Nick no jogo</dt>
                <dd>{pedido.nickJogo}</dd>
              </div>
              {pedido.idJogo && (
                <div>
                  <dt>ID do Arma Reforger</dt>
                  <dd className="mono">{pedido.idJogo}</dd>
                  <dd>
                    <Copiar className="lk" texto={pedido.idJogo} aviso="ID copiado">
                      Copiar ID
                    </Copiar>
                  </dd>
                </div>
              )}
              {outroId && (
                <div>
                  <dt>ID no perfil hoje, diferente do pedido</dt>
                  <dd className="mono">{outroId}</dd>
                  <dd className="falta">Confirme no ticket qual é o certo antes de entregar.</dd>
                  <dd>
                    <Copiar className="lk" texto={outroId} aviso="ID copiado">
                      Copiar o ID do perfil
                    </Copiar>
                  </dd>
                </div>
              )}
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
            <NoDiscord referencia={pedido.referencia} situacao={pedido.situacao} comandos={comandos} ligado={botLigado()} ativo={ativo} tarefas={tarefas} conectado={!!pedido.discordId} troca={troca} trocou={!!vipPago && trocou} />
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
