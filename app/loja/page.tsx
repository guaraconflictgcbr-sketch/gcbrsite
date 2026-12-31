import { Adicionar } from '@/components/adicionar';
import { ArteDoItem } from '@/components/arte-dos-itens';
import { EscolhaDeNivel } from '@/components/escolha-de-nivel';
import { Insignia } from '@/components/insignia';
import { Sim } from '@/components/marca-de-sim';
import { beneficios, DIAS_DE_VIP, itens, vips } from '@/content/produtos';
import { reais } from '@/lib/dinheiro';
import { metadados } from '@/lib/pagina';

export const metadata = metadados('Loja', 'Cinco níveis de VIP por 30 dias, patches e camiseta virtual do Guará Conflict, com pagamento por Pix.');

export default function Loja() {
  return (
    <>
      <section className="faixa mapa">
        <div className="in">
          <h1>VIP por {DIAS_DE_VIP} dias</h1>
          <p style={{ marginTop: 14, fontSize: 18 }}>
            Ajuda a manter o servidor e vale a partir da confirmação do pagamento. Renovar o mesmo nível antes de vencer soma mais {DIAS_DE_VIP} dias.
          </p>
          <table className="vt">
            <caption className="so-leitor">O que cada nível de VIP inclui</caption>
            <thead>
              <tr>
                <td />
                {vips.map((v) => (
                  <th key={v.id} scope="col">
                    <Insignia patente={v.patente} />
                    <span className="tit">{v.titulo}</span>
                    <span className="pr">{reais(v.precoCentavos)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {beneficios.map((b) => (
                <tr key={b.nome}>
                  <th scope="row">{b.nome}</th>
                  {b.niveis.map((valor, i) => (
                    <td key={vips[i]!.id}>
                      {valor === true ? (
                        <Sim />
                      ) : valor === false ? (
                        <>
                          <span aria-hidden="true">–</span>
                          <span className="so-leitor">Não</span>
                        </>
                      ) : (
                        valor
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td />
                {vips.map((v) => (
                  <td key={v.id}>
                    <Adicionar id={v.id} rotulo={`Adicionar ${v.nome}`} />
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
          <EscolhaDeNivel />
        </div>
      </section>
      <section className="faixa claro" id="itens">
        <div className="in">
          <h2>Patches e camiseta</h2>
          <p style={{ marginTop: 12 }}>Itens virtuais, usados dentro do jogo. Nada é enviado pelo correio.</p>
          <div className="its">
            {itens.map((i) => (
              <article key={i.id}>
                <ArteDoItem id={i.id} />
                <h3>{i.nome}</h3>
                <p className="fraca">{i.descricao}</p>
                <div className="pe">
                  {reais(i.precoCentavos)}
                  <Adicionar id={i.id} className="bt preto" rotulo={`Adicionar ${i.nome}`} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
