import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ApagarNovidade } from '@/components/apagar-novidade';
import { FormularioDeNovidade } from '@/components/formulario-de-novidade';
import { botLigado } from '@/lib/ambiente';
import { tarefaDaNovidade } from '@/lib/bot';
import { banco } from '@/lib/db';
import { textoDoErro } from '@/lib/exibicao';
import { novidadePorId } from '@/lib/novidades';
import { paginaPrivada } from '@/lib/pagina';
import { exigirEquipe } from '@/lib/sessao';

export const metadata = paginaPrivada('Editar novidade');

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ salva?: string }> };

export default async function EditarNovidade({ params, searchParams }: Props) {
  await exigirEquipe();
  const [{ id }, { salva }] = await Promise.all([params, searchParams]);
  const n = (await novidadePorId(banco(), id)) ?? notFound();
  const aviso = await tarefaDaNovidade(banco(), n.id);
  return (
    <section className="faixa">
      <div className="in">
        <Link className="lk" href="/equipe/novidades">
          Voltar às novidades
        </Link>
        <h1 style={{ margin: '14px 0 26px' }}>Editar novidade</h1>
        <FormularioDeNovidade
          inicial={{ id: n.id, lidoEm: n.atualizadoEm.toISOString(), titulo: n.titulo, data: n.data, resumo: n.resumo, texto: n.texto, linkTexto: n.linkTexto ?? '', linkEndereco: n.linkEndereco ?? '', publicada: n.publicada }}
          podeAvisar={botLigado() && (!aviso || aviso.situacao === 'FALHOU')}
          criada={!!salva}
        />
        <div className="pilha" style={{ marginTop: 34 }}>
          {aviso && (
            <p className="fraca">
              {aviso.situacao === 'FEITA' ? 'Já avisada no Discord.' : aviso.situacao === 'PENDENTE' ? 'O bot vai avisar no Discord.' : `O aviso no Discord não saiu. ${textoDoErro('NOVIDADE', aviso.erro)}`}{' '}
              {aviso.link && (
                <a className="lk" href={aviso.link} target="_blank" rel="noopener">
                  Ver o aviso
                </a>
              )}
            </p>
          )}
          <div className="par">
            {n.publicada && (
              <Link className="bt contorno" href={`/novidades/${n.slug}`}>
                Ver no site
              </Link>
            )}
            <ApagarNovidade id={n.id} titulo={n.titulo} />
          </div>
        </div>
      </div>
    </section>
  );
}
