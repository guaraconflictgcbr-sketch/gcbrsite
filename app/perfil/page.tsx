import Image from 'next/image';
import Link from 'next/link';
import { AvisoDaLigacao } from '@/components/aviso-da-ligacao';
import { DadosDoJogo } from '@/components/dados-do-jogo';
import { EntrarComDiscord } from '@/components/entrar-com-discord';
import { PainelDoVip } from '@/components/painel-do-vip';
import { porExtenso } from '@/lib/datas';
import { banco } from '@/lib/db';
import { reais } from '@/lib/dinheiro';
import { descreverItens, nomeDaSituacao } from '@/lib/exibicao';
import { trocaDeDiscord } from '@/lib/ligar-discord';
import { paginaPrivada } from '@/lib/pagina';
import { pedidosDaConta, vipDaConta } from '@/lib/pedidos';
import { mostrarReferencia } from '@/lib/referencia';
import { exigirConta } from '@/lib/sessao';
import { desconectarDiscord, sair } from './acoes';

export const metadata = paginaPrivada('Perfil');

export default async function Perfil({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const conta = await exigirConta('/perfil');
  const { error } = await searchParams;
  const [vip, pedidos, troca] = await Promise.all([vipDaConta(banco(), conta.id), pedidosDaConta(banco(), conta.id), trocaDeDiscord(banco(), conta)]);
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
                <p className="fraca" style={{ overflowWrap: 'anywhere' }}>
                  {conta.email ?? 'Conta do Discord'}
                  {conta.email && conta.discordId && ', com o Discord conectado'}
                </p>
              </div>
            </div>
            {!conta.discordId && (
              <div className="pilha">
                <AvisoDaLigacao erro={error} />
                <p>Conecte o Discord para a equipe saber com certeza para quem dar o cargo de VIP.</p>
                <EntrarComDiscord voltar="/perfil" conectar className="bt contorno" />
              </div>
            )}
            {troca && vip?.ativo && <p className="av">O cargo do seu VIP está no Discord anterior, {troca.antigo.nick}. Abra um ticket para a equipe passar para este.</p>}
            <DadosDoJogo nick={conta.nickJogo ?? ''} id={conta.idJogo ?? ''} />
            {conta.email && (
              <Link className="lk" href="/entrar/senha">
                Trocar a senha
              </Link>
            )}
            {conta.email && conta.discordId && (
              <details>
                <summary className="lk">Desconectar o Discord</summary>
                <div className="pilha" style={{ marginTop: 12 }}>
                  <p>Você passa a entrar só com e-mail e senha, e as entradas em outros aparelhos são encerradas. Dá para conectar outro depois, mas o cargo de VIP continua neste até a equipe passar.</p>
                  {conta.equipe && (
                    <p>
                      <b>Você também sai da equipe</b> e perde o acesso ao painel.
                    </p>
                  )}
                  <form action={desconectarDiscord}>
                    <button className="bt contorno">Desconectar</button>
                  </form>
                </div>
              </details>
            )}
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
