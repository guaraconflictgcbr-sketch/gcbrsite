import nodemailer from 'nodemailer';
import type { Ambiente } from '@/lib/ambiente';
import { NOME } from '@/lib/pagina';

export type TipoDeCarta = 'confirmacao' | 'senha' | 'contaExistente' | 'discordLigado';
export type Mensagem = { tipo: TipoDeCarta; para: string; assunto: string; texto: string[]; botao: { texto: string; endereco: string }; rodape: string };
export type Mandar = (mensagem: Mensagem) => Promise<void>;
type Smtp = Pick<Ambiente, 'SMTP_HOST' | 'SMTP_PORTA' | 'SMTP_USUARIO' | 'SMTP_SENHA' | 'EMAIL_DE'>;

const seguro = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const emTexto = (m: Mensagem): string => [...m.texto, `${m.botao.texto}:\n${m.botao.endereco}`, m.rodape, NOME].join('\n\n');

export function emHtml(m: Mensagem): string {
  const p = (t: string, estilo = '') => `<p style="margin:0 0 16px;${estilo}">${seguro(t)}</p>`;
  const endereco = seguro(m.botao.endereco);
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f7e9d7;color:#1b120d;font:16px/1.5 Arial,sans-serif"><div style="max-width:520px;margin:0 auto;padding:32px 20px">${p(NOME, 'font-size:22px;font-weight:bold')}${m.texto.map((t) => p(t)).join('')}<p style="margin:0 0 16px"><a href="${endereco}" style="display:inline-block;background:#f2741f;color:#1b120d;font-weight:bold;padding:12px 20px;border-radius:4px;text-decoration:none">${seguro(m.botao.texto)}</a></p>${p('Se o botão não abrir, copie este endereço:', 'font-size:14px;margin-bottom:4px')}<p style="margin:0 0 16px;font-size:14px;word-break:break-all">${endereco}</p>${p(m.rodape, 'font-size:14px;color:#5f4433')}</div></body></html>`;
}

/** Usa o serviço de e-mail configurado. Fora do próprio computador, a conexão é sempre cifrada. */
export function criarCarteiro(env: Smtp): Mandar {
  const local = env.SMTP_HOST === '127.0.0.1' || env.SMTP_HOST === 'localhost';
  const conexao = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORTA,
    secure: env.SMTP_PORTA === 465,
    requireTLS: !local,
    ignoreTLS: local,
    auth: { user: env.SMTP_USUARIO!, pass: env.SMTP_SENHA! },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return async (m) => {
    await conexao.sendMail({ from: env.EMAIL_DE, to: { name: '', address: m.para }, subject: m.assunto, text: emTexto(m), html: emHtml(m) });
  };
}

const HORA = 3_600_000;

/** Cada tipo de mensagem tem a sua cota por endereço. Senão, cadastros falsos com o e-mail de alguém impediriam essa pessoa de trocar a senha. */
export const COTAS: Record<TipoDeCarta, { vezes: number; em: number }> = {
  confirmacao: { vezes: 3, em: HORA },
  senha: { vezes: 3, em: HORA },
  contaExistente: { vezes: 1, em: 24 * HORA },
  discordLigado: { vezes: 3, em: HORA },
};
export const POR_REDE = 15;
export const POR_HORA = 200;
/** Parte do limite geral que só a troca de senha usa. */
export const SO_PARA_SENHA = 50;

/** Em IPv6, uma pessoa tem milhões de endereços com o mesmo começo. */
const rede = (ip: string): string => (ip.includes(':') ? ip.split('::')[0]!.split(':').slice(0, 4).join(':') : ip);

/**
 * Manda sem fazer a tela esperar, para o tempo de resposta não contar se o e-mail tem conta.
 * Também impede que alguém use o site para encher a caixa de outra pessoa ou gastar a cota do serviço.
 */
export function comLimite(mandar: Mandar, agora: () => number = Date.now): (m: Mensagem, ip?: string | null) => void {
  let enviados: { tipo: TipoDeCarta; para: string; rede: string | null; em: number }[] = [];
  return (m, ip) => {
    const envio = { tipo: m.tipo, para: m.para.toLowerCase(), rede: ip ? rede(ip) : null, em: agora() };
    enviados = enviados.filter((e) => e.em > envio.em - 24 * HORA);
    const naHora = enviados.filter((e) => e.em > envio.em - HORA);
    const cota = COTAS[m.tipo];
    const cheio =
      enviados.filter((e) => e.tipo === m.tipo && e.para === envio.para && e.em > envio.em - cota.em).length >= cota.vezes
        ? 'do endereço'
        : envio.rede && naHora.filter((e) => e.rede === envio.rede).length >= POR_REDE
          ? 'da rede'
          : naHora.length >= (m.tipo === 'senha' ? POR_HORA : POR_HORA - SO_PARA_SENHA)
            ? 'geral'
            : null;
    // O endereço da pessoa não vai para o registro.
    if (cheio) return void console.error(`[e-mail] ${m.tipo} não enviado: limite ${cheio}`);
    enviados.push(envio);
    mandar(m).catch((erro: { code?: string; responseCode?: number }) => {
      // O que não saiu não gasta a cota.
      enviados = enviados.filter((e) => e !== envio);
      console.error(`[e-mail] ${m.tipo} não saiu: ${erro.code ?? 'erro'} ${erro.responseCode ?? ''}`);
    });
  };
}
