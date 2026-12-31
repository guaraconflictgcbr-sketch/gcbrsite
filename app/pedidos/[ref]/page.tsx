import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { Copiar } from '@/components/copiar';
import { DISCORD } from '@/content/contatos';
import { ambiente } from '@/lib/ambiente';
import { comHora } from '@/lib/datas';
import { banco } from '@/lib/db';
import { reais } from '@/lib/dinheiro';
import { mensagemDoTicket, nomeDaSituacao } from '@/lib/exibicao';
import { paginaPrivada } from '@/lib/pagina';
import { buscarPedido, eventosDoPedido, type Pedido } from '@/lib/pedidos';
import { codigoPix } from '@/lib/pix';
import { mostrarReferencia } from '@/lib/referencia';
import { exigirConta } from '@/lib/sessao';

export const metadata: Metadata = paginaPrivada('Pedido');

export default async function PaginaDoPedido({ params }: { params: Promise<{ ref: string }> }) {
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
        {pedido.situacao === 'AGUARDANDO' ? <Pagar pedido={pedido} /> : <Andamento pedido={pedido} />}
      </div>
    </section>
  );
}

async function Pagar({ pedido }: { pedido: Pedido }) {
  const { PIX_CHAVE, PIX_CIDADE, PIX_NOME } = ambiente();
  const codigo = codigoPix({ chave: PIX_CHAVE, nome: PIX_NOME, cidade: PIX_CIDADE, centavos: pedido.totalCentavos, txid: pedido.referencia });
  const qr = await QRCode.toString(codigo, { type: 'svg', margin: 3, errorCorrectionLevel: 'M' });
  const mensagem = mensagemDoTicket(pedido);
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
            </div>
            <code className="codigo" style={{ gridColumn: '1 / -1' }} data-testid="pix">
              {codigo}
            </code>
          </div>
        </div>
      </li>
      <li>
        <div className="c">
          <h2>Abra um ticket no Discord</h2>
          <p>Cole esta mensagem e mande junto o comprovante do banco.</p>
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
    </div>
  );
}
