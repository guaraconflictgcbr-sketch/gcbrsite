import { refazerTarefa } from '@/app/equipe/acoes';
import { Copiar } from '@/components/copiar';
import { comHora } from '@/lib/datas';
import type { Tarefa } from '@/lib/bot';
import type { Situacao, TipoDeTarefa } from '@/lib/db/esquema';
import { textoDoErro } from '@/lib/exibicao';

type Props = {
  referencia: string;
  situacao: Situacao;
  comandos: string[];
  /** O site está configurado para usar o bot. */
  ligado: boolean;
  /** O bot falou com o site há pouco. */
  ativo: boolean;
  tarefas: Partial<Record<TipoDeTarefa, Tarefa>>;
};

const feito = { VIP: 'O bot acertou o cargo de VIP', PAGAMENTO: 'O bot avisou o jogador do pagamento' } as const;
const espera = { VIP: 'O bot vai acertar o cargo de VIP em instantes.', PAGAMENTO: 'O bot vai avisar o jogador do pagamento.' } as const;

function andamento(tipo: keyof typeof feito, t: Tarefa, ativo: boolean): string {
  if (t.situacao === 'FEITA') return `${feito[tipo]} em ${comHora(t.feitaEm!)}.`;
  if (t.situacao === 'FALHOU') return textoDoErro(tipo, t.erro);
  if (!ativo) return 'O bot não responde há mais de 2 minutos. Ele faz isto quando voltar.';
  return t.tentativas ? `${textoDoErro(tipo, t.erro)} Ele vai tentar de novo sozinho.` : espera[tipo];
}

/** O que o bot já fez por este pedido. Se ele estiver fora ou falhar, aparecem os comandos para fazer à mão. */
export function NoDiscord({ referencia, situacao, comandos, ligado, ativo, tarefas }: Props) {
  const { VIP: vip, TICKET: ticket } = tarefas;
  const vaiFazer = ligado && ativo && vip?.situacao === 'PENDENTE' && !vip.tentativas;
  const aMao = comandos.length > 0 && vip?.situacao !== 'FEITA' && !vaiFazer;
  const avisos = (['VIP', 'PAGAMENTO'] as const).flatMap((tipo) => {
    const tarefa = tarefas[tipo];
    return tarefa && (ligado || tarefa.situacao === 'FEITA') ? [{ tipo, tarefa }] : [];
  });
  if (!aMao && !avisos.length && !ticket?.link) return null;
  return (
    <div className="pilha">
      <h2>No Discord</h2>
      {ticket?.link && (
        <a className="bt contorno" href={ticket.link} target="_blank" rel="noopener">
          Abrir o ticket
        </a>
      )}
      {avisos.map(({ tipo, tarefa }) => (
        <div key={tipo} className="pilha" style={{ gap: 6 }}>
          <p>{andamento(tipo, tarefa, ativo)}</p>
          {(tarefa.situacao === 'FALHOU' || (tarefa.situacao === 'PENDENTE' && tarefa.tentativas > 0)) && (
            <form action={refazerTarefa}>
              <input type="hidden" name="referencia" value={referencia} />
              <input type="hidden" name="tipo" value={tipo} />
              <button className="lk">Pedir ao bot de novo</button>
            </form>
          )}
        </div>
      ))}
      {aMao && (
        <>
          <p>
            {situacao === 'CANCELADO' ? 'O VIP deste pedido saiu do site. Para o cargo no Discord ficar igual:' : 'Para dar o cargo de VIP à mão:'}
            {comandos.length > 1 && ' use os dois comandos, nesta ordem. O primeiro tira o VIP antigo, porque o segundo soma os dias de quem já é VIP.'}
          </p>
          {comandos.map((c) => (
            <div key={c} className="pilha" style={{ width: '100%', gap: 8 }}>
              <code className="codigo" data-testid="comando">
                {c}
              </code>
              <Copiar className="bt contorno" texto={c} aviso="Comando copiado">
                Copiar comando
              </Copiar>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
