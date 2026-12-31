import Link from 'next/link';
import { AbasDaEquipe } from '@/components/abas-da-equipe';
import { DiasDasTemporadas } from '@/components/dias-das-temporadas';
import { diaEmBrasilia, porExtenso } from '@/lib/datas';
import { banco } from '@/lib/db';
import { paginaPrivada } from '@/lib/pagina';
import { exigirEquipe } from '@/lib/sessao';
import { MAXIMO_DE_DIAS, temporadaEmDestaque, temporadasAjustaveis } from '@/lib/temporada';
import { lerTemporadas } from '@/lib/temporadas-do-painel';

export const metadata = paginaPrivada('Temporadas da equipe');

export default async function TemporadasDaEquipe() {
  await exigirEquipe();
  const agora = new Date();
  const lista = await lerTemporadas(banco());
  const ajustaveis = temporadasAjustaveis(lista, agora);
  const { temporada, situacao } = temporadaEmDestaque(agora, lista);
  return (
    <section className="faixa">
      <div className="in">
        <AbasDaEquipe aqui="temporadas" />
        <h1 style={{ margin: '14px 0 22px' }}>Temporadas</h1>
        <div className="lado">
          <div className="pilha" style={{ alignContent: 'start' }}>
            <h2 style={{ fontSize: 30 }}>
              {situacao.estado === 'atual' ? `No ar: ${temporada.nome}` : 'Nenhuma no ar agora'}
            </h2>
            {situacao.estado === 'atual' && (
              <p>
                Começou em {porExtenso(temporada.inicio)}. Está no dia {situacao.dia} de {situacao.total}.
              </p>
            )}
            <p className="fraca">Você digita quantos dias faltam e o site guarda a data. A contagem desce sozinha, um por dia, e a temporada vira à meia-noite.</p>
            <Link className="lk" href="/temporada">
              Ver como está no site
            </Link>
          </div>
          {ajustaveis.length ? (
            <DiasDasTemporadas
              key={ajustaveis.map((t) => t.inicio).join()}
              hoje={diaEmBrasilia(agora)}
              maximo={MAXIMO_DE_DIAS}
              linhas={ajustaveis.map(({ numero, nome, faltam }) => ({ numero, nome, faltam }))}
            />
          ) : (
            <p>Não há próxima temporada cadastrada. O nome, o texto e a imagem de uma temporada nova entram pelo arquivo content/temporadas.ts.</p>
          )}
        </div>
      </div>
    </section>
  );
}
