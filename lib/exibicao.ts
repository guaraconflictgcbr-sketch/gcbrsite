import type { Situacao, TipoDeTarefa } from '@/lib/db/esquema';
import { reais } from '@/lib/dinheiro';
import { mostrarReferencia } from '@/lib/referencia';

export const nomeDaSituacao: Record<Situacao, string> = {
  AGUARDANDO: 'Aguardando pagamento',
  PAGO: 'Pago',
  ENTREGUE: 'Entregue',
  CANCELADO: 'Cancelado',
};

type Itens = { nome: string; quantidade: number }[];

export const descreverItens = (itens: Itens): string => itens.map((i) => (i.quantidade > 1 ? `${i.quantidade}x ${i.nome}` : i.nome)).join(', ');

/** Texto para colar no ticket. Não leva o nome real, porque mais gente pode ler o canal. */
export function mensagemDoTicket(p: { referencia: string; itens: Itens; totalCentavos: number; discordNick: string; nickJogo: string }): string {
  return [
    `Pedido ${mostrarReferencia(p.referencia)}`,
    `Itens: ${descreverItens(p.itens)}`,
    `Valor: ${reais(p.totalCentavos)}`,
    `Discord: ${p.discordNick}`,
    `Nick no jogo: ${p.nickJogo}`,
    'Vou mandar aqui o comprovante do pedido e o do Pix.',
  ].join('\n');
}

export const LARGURA_DO_COMPROVANTE = 1080;
/** Cabeçalho, itens, total, dados e rodapé. A página precisa dela antes de a imagem chegar, para nada pular na tela. */
export const alturaDoComprovante = (itens: number): number => 730 + itens * 100;

/** Tira o que a letra do comprovante não tem. Sem isto, o gerador buscaria emojis e outros alfabetos em sites de terceiros. */
export const soLetrasDaFonte = (texto: string): string => texto.normalize('NFC').replace(/[^\u0020-\u007e\u00a1-\u00ff]/g, '').replace(/ +/g, ' ').trim();

/** O que mostrar quando o bot não conseguiu. `erro` é o código guardado com a tarefa. */
export function textoDoErro(tipo: TipoDeTarefa, erro: string | null): string {
  const jogador = tipo === 'TICKET';
  const textos: Record<string, string> = {
    fora: jogador ? 'Você ainda não está no servidor do Discord. Entre nele e tente de novo.' : 'A pessoa não está no servidor do Discord.',
    config: {
      TICKET: 'Os tickets do servidor não estão configurados. Avise a equipe.',
      VIP: 'O bot não sabe qual é o cargo VIP. Use /vip configurar no Discord.',
      PAGAMENTO: 'O bot não conseguiu avisar o jogador.',
      NOVIDADE: 'Escolha o canal com /site configurar no Discord.',
    }[tipo],
    servidor: 'O bot não sabe em qual servidor agir. Preencha SITE_GUILD_ID nas variáveis dele.',
    permissao: jogador ? 'O bot está sem permissão para abrir tickets. Avise a equipe.' : 'O bot está sem permissão no Discord. Confira os cargos e os canais dele.',
    manual: 'Esta pessoa tem um VIP dado por comando, e ele continua. Se ele era deste pedido, tire com o comando abaixo.',
    privado: 'O jogador não recebeu o aviso: não tem ticket aberto e o bot não consegue mandar mensagem no privado dele.',
    encerrado: 'O pedido já foi encerrado.',
    despublicada: 'A novidade saiu do site antes do aviso.',
  };
  return textos[erro ?? ''] ?? (jogador ? 'O bot não conseguiu abrir o ticket.' : 'O bot não conseguiu fazer isto no Discord.');
}
