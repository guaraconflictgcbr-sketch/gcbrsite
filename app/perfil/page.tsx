import Image from 'next/image';
import Link from 'next/link';
import { NickNoJogo } from '@/components/nick-no-jogo';
import { PainelDoVip } from '@/components/painel-do-vip';
import { porExtenso } from '@/lib/datas';
import { banco } from '@/lib/db';
import { reais } from '@/lib/dinheiro';
import { descreverItens, nomeDaSituacao } from '@/lib/exibicao';
import { paginaPrivada } from '@/lib/pagina';
import { pedidosDaConta, vipDaConta } from '@/lib/pedidos';
import { mostrarReferencia } from '@/lib/referencia';
import { exigirConta } from '@/lib/sessao';
import { sair } from './acoes';

export const metadata = paginaPrivada('Perfil');

export default async function Perfil() {
  const conta = await exigirConta('/perfil');
  const [vip, pedidos] = await Promise.all([vipDaConta(banco(), conta.id), pedidosDaConta(banco(), conta.id)]);
  return (
    <>
      <PainelDoVip vip={vip} />
      <section className="faixa">
        <div className="in lado">
          <div className="pilha" style={{ alignContent: 'start' }}>
            <div className="quem">
              {conta.imagem && <Image src={conta.imagem} alt="" width={64} height={64} unoptimized />}
              <div>
                <h2 style={{ overflowWrap: 'anywhere' }}>{conta.nick}</h2>
                <p className="fraca">Conta do Discord</p>
              </div>
            </div>
            <NickNoJogo nick={conta.nickJogo ?? ''} />
            <form action={sair}>
              <button className="lk">Sair da conta</button>
            </form>
          </div>
          <div id="pedidos">
            <h2 style={{ marginBottom: 20 }}>Pedidos</h2>
            {pedidos.length ? (
              <ul className="ped">
                {pedidos.map((p) => (
                  <li key={p.id}>
                    <Link href={`/pedidos/${mostrarReferencia(p.referencia)}`}>
                      <span className="l">
                        <b>{descreverItens(p.itens)}</b>
                        <b>{reais(p.totalCentavos)}</b>
                      </span>
                      <span className="l">
                        <span className="fraca">
                          {mostrarReferencia(p.referencia)}, {porExtenso(p.criadoEm)}
                        </span>
                        <span className={`sit ${p.situacao}`}>
                          {nomeDaSituacao[p.situacao]}
                          {p.situacao === 'PAGO' && p.pagoEm && ` em ${porExtenso(p.pagoEm)}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="pilha">
                <p>Você ainda não fez nenhum pedido.</p>
                <Link className="bt contorno" href="/loja">
                  Ver a loja
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
