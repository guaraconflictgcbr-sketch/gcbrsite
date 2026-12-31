import Image from 'next/image';
import Link from 'next/link';
import { Dias } from '@/components/dias';
import { FaixaDeTemporada } from '@/components/faixas-de-temporada';
import { ListaDeNovidades } from '@/components/lista-de-novidades';
import { DISCORD } from '@/content/contatos';
import { historias } from '@/content/historias';
import { modsDoSite, novidadesDoSite } from '@/lib/conteudo-do-site';
import { faltam, porExtenso } from '@/lib/datas';
import { temporadaEmDestaque } from '@/lib/temporada';
import { temporadasDoSite } from '@/lib/temporadas-do-site';

const MODS_POR_GRUPO = 6;

export default async function Inicio() {
  const [temporadas, novidades, mods] = await Promise.all([temporadasDoSite(), novidadesDoSite(3), modsDoSite()]);
  const { temporada, situacao, proximas } = temporadaEmDestaque(new Date(), temporadas);
  const gruposComMods = mods?.filter((g) => g.mods.length) ?? [];
  const proxima = proximas[0];
  const [petrikov, barkov] = historias;
  const quando = { atual: '', futura: `, começa em ${porExtenso(temporada.inicio)}`, encerrada: `, terminou em ${porExtenso(temporada.fim)}` }[situacao.estado];
  return (
    <>
      <section className={`capa t-${temporada.cena.texto}`} style={{ backgroundColor: temporada.cena.fundo }}>
        <div className="in">
          <div>
            <p className="sub">Servidor brasileiro de Arma Reforger</p>
            <h1 className={temporada.nome.length > 6 ? 'comprido' : undefined}>{temporada.nome}</h1>
          </div>
          <p>
            <b>
              Temporada {temporada.numero}
              {quando}.
            </b>{' '}
            {temporada.resumo}
          </p>
          <div className="par">
            <a className="bt preto" href={DISCORD} target="_blank" rel="noopener">
              Entrar no Discord para jogar
            </a>
            <Link className="bt sol" href="/loja">
              Ver os VIPs
            </Link>
          </div>
        </div>
        <Image className="cena" src={temporada.cena.arquivo} alt={temporada.cena.descricao} fill unoptimized preload />
      </section>

      {situacao.estado === 'atual' && (
        <section className="dias mapa" aria-label="Andamento da temporada">
          <div className="in">
            <Dias total={situacao.total} hoje={situacao.dia - 1} rotulo={`Dia ${situacao.dia} de ${situacao.total} da temporada`} />
            <div className="dl">
              <span>
                <b>Dia {situacao.dia}</b> de {situacao.total}
              </span>
              <span>
                <b>{faltam(situacao.faltam)}</b> {proxima ? `para a temporada ${proxima.numero}, ${proxima.nome}` : `para o fim, em ${porExtenso(temporada.fim)}`}
              </span>
            </div>
          </div>
        </section>
      )}

      {proximas.length > 0 && (
        <section className="prox" aria-label="Próximas temporadas">
          {proximas.map((t) => (
            <FaixaDeTemporada key={t.numero} temporada={t} legenda={`Temporada ${t.numero}, começa em ${porExtenso(t.inicio)}`} titulo="h2" />
          ))}
        </section>
      )}

      {!!novidades?.length && (
      <section className="faixa">
        <div className="in lado">
          <div className="pilha">
            <h2>Novidades</h2>
            <Link className="lk" href="/novidades">
              Ver todas
            </Link>
          </div>
          <ListaDeNovidades novidades={novidades} />
        </div>
      </section>
      )}

      {gruposComMods.length > 0 && (
      <section className="faixa terra">
        <div className="in">
          <h2>O que mudou nos mods</h2>
          <div className="grupos">
            {gruposComMods.map((g) => (
                <div key={g.id}>
                  <h3>{g.titulo}</h3>
                  <ul>
                    {g.mods.slice(0, MODS_POR_GRUPO).map((m) => (
                      <li key={m.id}>{m.nome}</li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
          <Link className="lk" href="/mods" style={{ marginTop: 18 }}>
            Buscar um mod
          </Link>
        </div>
      </section>
      )}

      {petrikov?.citacao && (
        <section className="faixa claro">
          <div className="in lado meio">
            <blockquote className="citacao">{petrikov.citacao.texto}</blockquote>
            <div className="pilha">
              <h3>{petrikov.nome}</h3>
              <p className="fraca">{petrikov.resumo}</p>
              <div>
                <Link className="lk" href={`/historias/${petrikov.slug}`}>
                  Ler a história de Petrikov
                </Link>
                <br />
                {barkov && (
                  <Link className="lk" href={`/historias/${barkov.slug}`}>
                    Conhecer o {barkov.nome}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
