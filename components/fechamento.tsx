'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition, type FormEvent } from 'react';
import { fecharPedido, type RespostaDoFechamento } from '@/app/fechar/acoes';
import { DIAS_DE_VIP, vipDoNivel } from '@/content/produtos';
import { esvaziar, resumo, useCarrinho } from '@/lib/carrinho';
import { contarDias } from '@/lib/datas';
import { reais } from '@/lib/dinheiro';
import { ListaDoCarrinho } from './lista-do-carrinho';

type Erro = Extract<RespostaDoFechamento, { ok: false }>['erro'];
type Props = { nickDiscord: string; nickJogo: string; vipAtivo: { nivel: number; faltam: number } | null };

const diasPerdidos = (n: number) => (n === 0 ? 'até hoje' : `por mais ${contarDias(n)}`);

export function Fechamento({ nickDiscord, nickJogo, vipAtivo }: Props) {
  const carrinho = useCarrinho();
  const router = useRouter();
  const chave = useRef('');
  const [enviando, enviar] = useTransition();
  const [erro, setErro] = useState<Erro | null>(null);
  const { linhas, total, vip } = resumo(carrinho);

  const doServidor = erro?.tipo === 'troca' ? erro : null;
  const atual = doServidor ?? vipAtivo;
  const troca = atual && vip && vip.nivel !== atual.nivel ? atual : null;
  const campos = erro?.tipo === 'campos' ? erro.campos : {};

  function aoEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const formulario = e.currentTarget;
    // A mesma chave vale até o pedido ser criado. Assim um segundo clique não vira outro pedido.
    chave.current ||= crypto.randomUUID();
    enviar(async () => {
      try {
        const r = await fecharPedido({
          chave: chave.current,
          itens: linhas.map(({ id, quantidade }) => ({ id, quantidade })),
          nomeReal: f.get('nomeReal'),
          nickJogo: f.get('nickJogo'),
          aceitaTroca: f.get('aceitaTroca') === 'on',
        });
        if (r.ok) {
          router.push(r.caminho);
          esvaziar();
          return;
        }
        setErro(r.erro);
        if (r.erro.tipo === 'campos') {
          const primeiro = r.erro.campos.nomeReal ? 'nomeReal' : 'nickJogo';
          formulario.querySelector<HTMLInputElement>(`[name=${primeiro}]`)?.focus();
        }
      } catch {
        setErro({ tipo: 'invalido' });
      }
    });
  }

  if (!linhas.length) {
    return (
      <div className="pilha">
        <p>{enviando ? 'Abrindo o seu pedido.' : 'O carrinho está vazio.'}</p>
        <Link className="bt" href="/loja">
          Ver a loja
        </Link>
      </div>
    );
  }

  return (
    <div className="lado meio" style={{ alignItems: 'start' }}>
      <form onSubmit={aoEnviar} noValidate>
        <label className="campo">
          Nome real
          <small className="fraca">Como aparece no banco de quem vai pagar. Só a equipe vê.</small>
          <input name="nomeReal" autoComplete="name" maxLength={80} aria-invalid={!!campos.nomeReal} aria-describedby={campos.nomeReal ? 'erro-nome' : undefined} />
          {campos.nomeReal && (
            <span className="falta" id="erro-nome">
              {campos.nomeReal}
            </span>
          )}
        </label>
        <label className="campo">
          Nick no jogo
          <input name="nickJogo" defaultValue={nickJogo} autoComplete="off" maxLength={40} aria-invalid={!!campos.nickJogo} aria-describedby={campos.nickJogo ? 'erro-nick' : undefined} />
          {campos.nickJogo && (
            <span className="falta" id="erro-nick">
              {campos.nickJogo}
            </span>
          )}
        </label>
        <p>
          Entrega para <b>{nickDiscord}</b> no Discord.
        </p>
        {troca && (
          <label className="av marcar">
            <input type="checkbox" name="aceitaTroca" />
            <span>
              Você tem o {vipDoNivel(troca.nivel)?.titulo} {diasPerdidos(troca.faltam)}. A troca recomeça em {DIAS_DE_VIP} dias e o que resta do nível atual se perde. Marque para trocar mesmo assim.
            </span>
          </label>
        )}
        {erro && <MensagemDeErro erro={erro} />}
        <button className="bt" disabled={enviando}>
          {enviando ? 'Salvando o pedido' : `Fechar pedido de ${reais(total)}`}
        </button>
        <p className="fraca">O código Pix aparece na próxima tela. O pedido fica salvo no seu perfil.</p>
      </form>
      <div className="claro" style={{ padding: '8px 20px', borderRadius: 4 }}>
        <ListaDoCarrinho carrinho={carrinho} />
        <div className="tot">
          <span>Total</span>
          <span>{reais(total)}</span>
        </div>
      </div>
    </div>
  );
}

function MensagemDeErro({ erro }: { erro: Erro }) {
  const texto = {
    campos: 'Falta preencher o que está marcado acima.',
    vazio: 'O carrinho está vazio.',
    indisponivel: 'Um item do carrinho saiu da loja. Remova o item marcado e feche de novo.',
    invalido: 'Não deu para salvar o pedido. Confira o carrinho e tente de novo.',
    troca: 'Marque a caixa acima para confirmar a troca de nível.',
    limite: 'Você já tem 5 pedidos esperando pagamento. Pague um deles ou peça o cancelamento no Discord.',
    sessao: 'A sua sessão terminou. Entre de novo; o carrinho continua aqui.',
  }[erro.tipo];
  return (
    <p className="falta" role="alert">
      {texto} {erro.tipo === 'limite' && <Link href="/perfil#pedidos">Ver os pedidos em aberto</Link>}
      {erro.tipo === 'sessao' && <Link href="/entrar?voltar=/fechar">Entrar</Link>}
    </p>
  );
}
