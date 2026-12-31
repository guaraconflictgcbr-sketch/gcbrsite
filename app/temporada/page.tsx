import { Dias } from '@/components/dias';
import { FaixaDeTemporada } from '@/components/faixas-de-temporada';
import { contarDias, faltam, porExtenso } from '@/lib/datas';
import { metadados } from '@/lib/pagina';
import { situacaoDaTemporada, type SituacaoDaTemporada, type TemporadaComDatas } from '@/lib/temporada';
import { temporadasDoSite } from '@/lib/temporadas-do-site';

export const metadata = metadados('Temporadas', 'A temporada em andamento no servidor, quanto dela já passou e o que vem depois.');

function legenda(t: TemporadaComDatas, s: SituacaoDaTemporada) {
  if (s.estado === 'futura') return `Temporada ${t.numero}, começa em ${porExtenso(t.inicio)} (${s.faltam === 1 ? 'falta' : 'faltam'} ${contarDias(s.faltam)})`;
  if (s.estado === 'encerrada') return `Temporada ${t.numero}, terminou em ${porExtenso(t.fim)}`;
  return `Temporada ${t.numero}, em andamento até ${porExtenso(t.fim)}`;
}

export default async function PaginaDeTemporadas() {
  const temporadas = await temporadasDoSite();
  const agora = new Date();
  return (
    <>
      <section className="faixa">
        <div className="in cabeca" style={{ marginBottom: 0 }}>
          <h1>Temporadas</h1>
          <p className="fraca">Cada temporada dura cerca de um mês e muda o lugar da guerra. As datas seguem o horário de Brasília.</p>
        </div>
      </section>
      {temporadas.map((t) => {
        const s = situacaoDaTemporada(t, agora);
        return (
          <section key={t.numero} aria-label={t.nome}>
            <div className="prox">
              <FaixaDeTemporada temporada={t} legenda={legenda(t, s)} titulo="h2" />
            </div>
            {s.estado === 'atual' ? (
              <div className="dias mapa">
                <div className="in">
                  <Dias total={s.total} hoje={s.dia - 1} rotulo={`Dia ${s.dia} de ${s.total} da temporada`} />
                  <div className="dl">
                    <span>
                      <b>Dia {s.dia}</b> de {s.total}
                    </span>
                    <b>{faltam(s.faltam)}</b>
                  </div>
                  <p style={{ margin: '22px 0 8px', fontSize: 18 }}>{t.texto ?? t.resumo}</p>
                </div>
              </div>
            ) : (
              <div className="faixa" style={{ paddingBlock: 26 }}>
                <p className="in" style={{ maxWidth: 1240 }}>
                  {t.texto ?? t.resumo}
                </p>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
