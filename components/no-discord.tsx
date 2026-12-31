import { passarVipDeDiscord, refazerTarefa } from '@/app/equipe/acoes';
import { Copiar } from '@/components/copiar';
import { comHora } from '@/lib/datas';
import type { Tarefa } from '@/lib/bot';
import type { Situacao, TipoDeTarefa } from '@/lib/db/esquema';
import { textoDoErro } from '@/lib/exibicao';
import type { TrocaDeDiscord } from '@/lib/ligar-discord';

type Props = {
  referencia: string;
  situacao: Situacao;
  comandos: string[];
  /** O site está configurado para usar o bot. */
  ligado: boolean;
  /** O bot falou com o site há pouco. */
  ativo: boolean;
  tarefas: Partial<Record<TipoDeTarefa, Tarefa>>;
  /** A conta está ligada ao Discord. Sem isso, o nick é só o que a pessoa escreveu. */
  conectado: boolean;
  /** A conta mudou de Discord e um VIP que ainda vale ficou no anterior. */
  troca: TrocaDeDiscord | null;
  /** A conta não usa mais o Discord deste pedido pago, então o bot não deve dar o cargo a ele. */
  trocou: boolean;
};

const feito = { VIP: 'O bot acertou o cargo de VIP', PAGAMENTO: 'O bot avisou o jogador do pagamento' } as const;
const espera = { VIP: 'O bot vai acertar o cargo de VIP em instantes.', PAGAMENTO: 'O bot vai avisar o jogador do pagamento.' } as const;

function andamento(tipo: keyof typeof feito, t: Tarefa, ativo: boolean): string {
  if (t.situacao === 'FEITA') return `${feito[tipo]} em ${comHora(t.feitaEm!)}.`;
  if (t.situacao === 'FALHOU') return textoDoErro(tipo, t.erro);
  if (!ativo) return 'O bot não responde há mais de 2 minutos. Ele faz isto quando voltar.';
  return t.tentativas ? `${textoDoErro(tipo, t.erro)} Ele vai tentar de novo sozinho.` : espera[tipo];
}

function Comando({ texto }: { texto: string }) {
  return (
    <div className="pilha" style={{ width: '100%', gap: 8 }}>
      <code className="codigo" data-testid="comando">
        {texto}
      </code>
      <Copiar className="bt contorno" texto={texto} aviso="Comando copiado">
        Copiar comando
      </Copiar>
    </div>
  );
}

function TrocouDeDiscord({ referencia, ligado, troca }: Pick<Props, 'referencia' | 'ligado'> & { troca: TrocaDeDiscord }) {
  // Com o bot ligado, ele dá o cargo ao novo com a data do site. Acertar o antigo é sempre com a equipe.
  const comandos = ligado ? troca.comandos.antigo : [...troca.comandos.antigo, ...troca.comandos.novo];
  return (
    <>
      <p>
        <b>A pessoa trocou de Discord.</b> O VIP que está valendo ficou no anterior: {troca.antigo.nick}, {troca.antigo.id}. Confirme no ticket e {comandos.length > 1 ? 'use os comandos, nesta ordem:' : 'tire o cargo dele:'}
      </p>
      {comandos.map((c) => (
        <Comando key={c} texto={c} />
      ))}
      <form action={passarVipDeDiscord}>
        <input type="hidden" name="referencia" value={referencia} />
        <button className="bt contorno">{ligado ? 'Já tirei. Dar o cargo ao novo' : 'Já passei o cargo'}</button>
      </form>
    </>
  );
}

/** O que o bot já fez por este pedido. Se ele estiver fora ou falhar, aparecem os comandos para fazer à mão. */
export function NoDiscord({ referencia, situacao, comandos, ligado, ativo, tarefas, conectado, troca, trocou }: Props) {
  const { VIP: vip, TICKET: ticket } = tarefas;
  const vaiFazer = ligado && ativo && vip?.situacao === 'PENDENTE' && !vip.tentativas;
  // Na troca de Discord, os comandos dela já deixam tudo certo.
  const aMao = !troca && comandos.length > 0 && vip?.situacao !== 'FEITA' && !vaiFazer;
  const avisos = (['VIP', 'PAGAMENTO'] as const).flatMap((tipo) => {
    const tarefa = tarefas[tipo];
    return tarefa && (ligado || tarefa.situacao === 'FEITA' || ['ligouDepois', 'passadoAMao'].includes(tarefa.erro ?? '')) ? [{ tipo, tarefa }] : [];
  });
  if (!aMao && !avisos.length && !ticket?.link && !troca) return null;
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
          {ligado && !(tipo === 'VIP' && trocou) && (tarefa.situacao === 'FALHOU' || (tarefa.situacao === 'PENDENTE' && tarefa.tentativas > 0)) && (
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
          {!conectado && (
            <p>
              <b>Esta conta não está ligada ao Discord.</b> Cole o comando e escolha no campo “membro” a pessoa que está no ticket. Não procure pelo nick do pedido, porque ele foi só escrito e pode ser de outra pessoa.
            </p>
          )}
          {comandos.map((c) => (
            <Comando key={c} texto={c} />
          ))}
        </>
      )}
      {troca && <TrocouDeDiscord referencia={referencia} ligado={ligado} troca={troca} />}
    </div>
  );
}
