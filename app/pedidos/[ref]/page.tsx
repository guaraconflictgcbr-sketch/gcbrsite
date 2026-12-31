import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { AvisoDaLigacao } from '@/components/aviso-da-ligacao';
import { Comprovante } from '@/components/comprovante';
import { Copiar } from '@/components/copiar';
import { EntrarComDiscord } from '@/components/entrar-com-discord';
import { TicketDoPedido } from '@/components/ticket-do-pedido';
import { DISCORD } from '@/content/contatos';
import { ambiente, botLigado } from '@/lib/ambiente';
import { botAtivo, tarefasDoPedido, type Tarefa } from '@/lib/bot';
import { comHora } from '@/lib/datas';
import { banco } from '@/lib/db';
import { reais } from '@/lib/dinheiro';
import { alturaDoComprovante, descreverItens, LARGURA_DO_COMPROVANTE, mensagemDoTicket, nomeDaSituacao, textoDoErro } from '@/lib/exibicao';
import { paginaPrivada } from '@/lib/pagina';
import { buscarPedido, eventosDoPedido, type Pedido } from '@/lib/pedidos';
import { codigoPix } from '@/lib/pix';
import { mostrarReferencia } from '@/lib/referencia';
import { exigirConta } from '@/lib/sessao';

export const metadata: Metadata = paginaPrivada('Pedido');

type Props = { params: Promise<{ ref: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PaginaDoPedido({ params, searchParams }: Props) {
  const { error } = await searchParams;
  const { ref } = await params;
  const conta = await exigirConta(`/pedidos/${encodeURIComponent(ref)}`);
  const pedido = (await buscarPedido(banco(), decodeURIComponent(ref), conta.id)) ?? notFound();
  return (
    <section className="faixa">
      <div className="in lado">
        <div className="pilha" style={{ alignContent: 'start' }}>
          <h1 style={{ fontSize: 'clamp(38px, 4.6vw, 58px)' }}>{mostrarReferencia(pedido.referencia)}</h1>
          <p className={`sit ${pedido.situacao}`}>{nomeDaSituacao[pedido.situacao]}</p>
          <dl className="ficha" style={{ width: '100%' }}>
            {pedido.itens.map((i) => (
              <div key={i.id}>
                <dt>{i.quantidade > 1 ? `${i.quantidade} unidades de ${reais(i.precoCentavos)}` : reais(i.precoCentavos)}</dt>
                <dd>{i.nome}</dd>
              </div>
            ))}
            <div>
              <dt>Total</dt>
              <dd style={{ fontSize: 22 }}>{reais(pedido.totalCentavos)}</dd>
            </div>
          </dl>
          <p className="fraca">Feito em {comHora(pedido.criadoEm)}</p>
          <Link className="lk" href="/perfil#pedidos">
            Ver todos os pedidos
          </Link>
        </div>
        {pedido.situacao === 'AGUARDANDO' ? <Pagar pedido={pedido} erroDaLigacao={error} /> : <Andamento pedido={pedido} />}
      </div>
    </section>
  );
}

function ComprovanteDoPedido({ pedido }: { pedido: Pedido }) {
  return (
    <Comprovante
      referencia={mostrarReferencia(pedido.referencia)}
      largura={LARGURA_DO_COMPROVANTE}
      altura={alturaDoComprovante(pedido.itens.length)}
      resumo={`${descreverItens(pedido.itens)}. Total de ${reais(pedido.totalCentavos)}.`}
    />
  );
}

function TicketAMao({ mensagem }: { mensagem: string }) {
  return (
    <>
      <p>Abra um ticket e cole esta mensagem:</p>
      <code className="codigo" data-testid="mensagem">
        {mensagem}
      </code>
      <div className="par">
        <Copiar className="bt contorno" texto={mensagem} aviso="Mensagem copiada">
          Copiar mensagem
        </Copiar>
        <a className="bt contorno" href={DISCORD} target="_blank" rel="noopener">
          Abrir o Discord
        </a>
      </div>
    </>
  );
}

const estadoDoTicket = (t?: Tarefa) => (t ? ({ PENDENTE: 'esperando', FEITA: 'aberto', FALHOU: 'falhou' } as const)[t.situacao] : 'nenhum');

async function Pagar({ pedido, erroDaLigacao }: { pedido: Pedido; erroDaLigacao: unknown }) {
  const { PIX_CHAVE, PIX_CIDADE, PIX_NOME } = ambiente();
  const codigo = codigoPix({ chave: PIX_CHAVE, nome: PIX_NOME, cidade: PIX_CIDADE, centavos: pedido.totalCentavos, txid: pedido.referencia });
  const qr = await QRCode.toString(codigo, { type: 'svg', margin: 3, errorCorrectionLevel: 'M' });
  const mensagem = mensagemDoTicket(pedido);
  const botPronto = botLigado() && (await botAtivo(banco()));
  const comBot = botPronto && !!pedido.discordId;
  const { TICKET: ticket } = comBot ? await tarefasDoPedido(banco(), pedido.id) : {};
  return (
    <ol className="passos">
      <li>
        <div className="c">
          <h2>Pague {reais(pedido.totalCentavos)} por Pix</h2>
          <div className="pix">
            <div className="qr" role="img" aria-label="QR code do Pix" dangerouslySetInnerHTML={{ __html: qr }} />
            <div className="pilha">
              <p>Aponte a câmera do aplicativo do banco ou copie o código. Confira se quem recebe é {PIX_NOME}.</p>
              <Copiar texto={codigo} aviso="Código Pix copiado">
                Copiar código Pix
              </Copiar>
              <p className="fraca">Depois de pagar, salve o comprovante do Pix no aplicativo do banco.</p>
            </div>
            <code className="codigo" style={{ gridColumn: '1 / -1' }} data-testid="pix">
              {codigo}
            </code>
          </div>
        </div>
      </li>
      <li>
        <div className="c">
          <h2>Salve o comprovante do pedido</h2>
          <p>Esta imagem mostra o que você comprou e o valor. A equipe precisa dela para entregar.</p>
          <ComprovanteDoPedido pedido={pedido} />
        </div>
      </li>
      <li>
        <div className="c">
          <h2>Mande os dois comprovantes no Discord</h2>
          <p>
            No seu ticket, mande <b>o comprovante do pedido</b>, que você salvou no passo 2, e <b>o comprovante do Pix</b>, do seu banco.
          </p>
          {comBot ? (
            <>
              <p>Ainda não tem um ticket? O bot cria um canal só seu com a equipe.</p>
              <TicketDoPedido referencia={pedido.referencia} estado={estadoDoTicket(ticket)} link={ticket?.link ?? null} erro={textoDoErro('TICKET', ticket?.erro ?? null)} />
              {ticket?.situacao !== 'FEITA' && (
                <details>
                  <summary className="lk">Prefiro abrir à mão</summary>
                  <div className="pilha" style={{ marginTop: 14 }}>
                    <TicketAMao mensagem={mensagem} />
                  </div>
                </details>
              )}
            </>
          ) : (
            <>
              <TicketAMao mensagem={mensagem} />
              {botPronto && (
                <>
                  <AvisoDaLigacao erro={erroDaLigacao} />
                  <p className="fraca">Se conectar o Discord à sua conta, o bot abre o ticket por você e dá o cargo de VIP sozinho.</p>
                  <EntrarComDiscord voltar={`/pedidos/${mostrarReferencia(pedido.referencia)}`} conectar className="bt contorno" />
                </>
              )}
            </>
          )}
        </div>
      </li>
      <li>
        <div className="c">
          <h2>Espere a equipe confirmar</h2>
          <p>Uma pessoa confere o Pix no extrato, então pode levar um tempo. Esta página muda para “Pago” quando estiver confirmado.</p>
        </div>
      </li>
    </ol>
  );
}

async function Andamento({ pedido }: { pedido: Pedido }) {
  const eventos = await eventosDoPedido(banco(), pedido.id);
  const cancelamento = eventos.find((e) => e.para === 'CANCELADO');
  const texto = {
    PAGO: 'Recebemos o seu pagamento. Continue no ticket do Discord para combinar a entrega.',
    ENTREGUE: 'Tudo entregue. Obrigado por ajudar a manter o servidor.',
    CANCELADO: 'Este pedido foi cancelado. Se foi engano, fale com a equipe no Discord antes de fazer outro.',
    AGUARDANDO: '',
  }[pedido.situacao];
  return (
    <div className="pilha" style={{ alignContent: 'start' }}>
      <h2>{nomeDaSituacao[pedido.situacao]}</h2>
      <p style={{ fontSize: 18 }}>{texto}</p>
      {cancelamento?.motivo && <p>Motivo: {cancelamento.motivo}</p>}
      <dl className="ficha" style={{ width: '100%' }}>
        {(
          [
            ['Pago em', pedido.pagoEm],
            ['Entregue em', pedido.entregueEm],
            ['Cancelado em', pedido.canceladoEm],
          ] as const
        ).map(
          ([rotulo, quando]) =>
            quando && (
              <div key={rotulo}>
                <dt>{rotulo}</dt>
                <dd>{comHora(quando)}</dd>
              </div>
            ),
        )}
      </dl>
      <a className="bt contorno" href={DISCORD} target="_blank" rel="noopener">
        Abrir o Discord
      </a>
      {pedido.situacao !== 'CANCELADO' && <ComprovanteDoPedido pedido={pedido} />}
    </div>
  );
}
