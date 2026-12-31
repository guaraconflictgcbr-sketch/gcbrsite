import { ambiente } from '@/lib/ambiente';
import { comprovanteDoPedido } from '@/lib/comprovante';
import { banco } from '@/lib/db';
import { buscarPedido } from '@/lib/pedidos';
import { contaAtual } from '@/lib/sessao';

/** Só a dona do pedido abre a imagem. Para qualquer outra pessoa, ela não existe. */
export async function GET(_: Request, { params }: { params: Promise<{ ref: string }> }) {
  const conta = await contaAtual();
  const pedido = conta && (await buscarPedido(banco(), (await params).ref, conta.id));
  return pedido ? comprovanteDoPedido(pedido, ambiente().SITE_URL) : new Response(null, { status: 404 });
}
