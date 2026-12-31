import Link from 'next/link';
import { AbasDaEquipe } from '@/components/abas-da-equipe';
import { comHora } from '@/lib/datas';
import { banco } from '@/lib/db';
import { situacoes } from '@/lib/db/esquema';
import { reais } from '@/lib/dinheiro';
import { descreverItens, nomeDaSituacao } from '@/lib/exibicao';
import { paginaPrivada } from '@/lib/pagina';
import { contarPorSituacao, LIMITE_DA_LISTA, listarPedidos } from '@/lib/pedidos';
import { mostrarReferencia } from '@/lib/referencia';
import { exigirEquipe } from '@/lib/sessao';

export const metadata = paginaPrivada('Pedidos da equipe');

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Equipe({ searchParams }: Props) {
  await exigirEquipe();
  const { situacao: pedida, busca: textoDaBusca } = await searchParams;
  const busca = typeof textoDaBusca === 'string' ? textoDaBusca.trim().slice(0, 60) : '';
  const filtro = situacoes.find((s) => s === pedida) ?? (busca || pedida === 'todos' ? undefined : 'AGUARDANDO');
  const [pedidos, contagem] = await Promise.all([listarPedidos(banco(), { situacao: filtro, busca }), contarPorSituacao(banco())]);
  const endereco = (s: string) => `/equipe?${new URLSearchParams({ situacao: s, ...(busca && { busca }) })}`;
  const total = Object.values(contagem).reduce((a, b) => a + b, 0);

  return (
    <section className="faixa">
      <div className="in">
        <AbasDaEquipe aqui="pedidos" />
        <h1 style={{ margin: '14px 0 22px' }}>Pedidos</h1>
        <form action="/equipe" className="busca" role="search">
          <label className="campo">
            Referência, nick no Discord ou nick no jogo
            <input type="search" name="busca" defaultValue={busca} autoComplete="off" />
          </label>
          <button className="bt">Buscar</button>
        </form>
        <nav className="filtros" aria-label="Situação dos pedidos">
          {situacoes.map((s) => (
            <Link key={s} href={endereco(s)} aria-current={filtro === s ? 'page' : undefined}>
              {nomeDaSituacao[s]} ({contagem[s]})
            </Link>
          ))}
          <Link href={endereco('todos')} aria-current={filtro ? undefined : 'page'}>
            Todos ({total})
          </Link>
        </nav>
        {pedidos.length ? (
          <ul className="ped">
            {pedidos.map((p) => (
              <li key={p.id}>
                <Link href={`/equipe/${mostrarReferencia(p.referencia)}`}>
                  <span className="l">
                    <b>{mostrarReferencia(p.referencia)}</b>
                    <b>{reais(p.totalCentavos)}</b>
                  </span>
                  <span className="l">
                    <span>
                      {p.discordNick}, no jogo {p.nickJogo}
                    </span>
                    <span className={`sit ${p.situacao}`}>{nomeDaSituacao[p.situacao]}</span>
                  </span>
                  <span className="l fraca">
                    <span>{descreverItens(p.itens)}</span>
                    <span>{comHora(p.criadoEm)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ padding: '22px 0' }}>{busca ? `Nenhum pedido com “${busca}”.` : 'Nenhum pedido aqui.'}</p>
        )}
        {pedidos.length === LIMITE_DA_LISTA && <p className="fraca">Mostrando só {LIMITE_DA_LISTA} pedidos. Use a busca para achar os outros.</p>}
      </div>
    </section>
  );
}
