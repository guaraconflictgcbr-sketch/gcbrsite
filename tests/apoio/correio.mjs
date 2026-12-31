// Um serviço de e-mail só para os testes de navegador: guarda as mensagens e as mostra em http://127.0.0.1:5596/?para=...
import { createServer } from 'node:http';
import { simpleParser } from 'mailparser';
import { SMTPServer } from 'smtp-server';

export const PORTA_SMTP = 5597;
export const PORTA_DA_CAIXA = 5596;

export async function subirCorreio() {
  const recebidas = [];
  const smtp = new SMTPServer({
    disabledCommands: ['STARTTLS'],
    allowInsecureAuth: true,
    logger: false,
    onAuth: ({ username, password }, _, pronto) => (username === 'teste' && password === 'teste' ? pronto(null, { user: username }) : pronto(new Error('Usuário errado'))),
    onData: async (fluxo, _, pronto) => {
      const m = await simpleParser(fluxo);
      recebidas.push({ de: m.from?.text, para: [m.to].flat()[0]?.value[0]?.address, assunto: m.subject, texto: m.text, html: m.html });
      pronto();
    },
  });
  const caixa = createServer((pedido, resposta) => {
    const para = new URL(pedido.url, 'http://x').searchParams.get('para')?.toLowerCase();
    resposta.setHeader('content-type', 'application/json').end(JSON.stringify(recebidas.filter((m) => m.para === para)));
  });
  await Promise.all([new Promise((ok) => smtp.listen(PORTA_SMTP, '127.0.0.1', ok)), new Promise((ok) => caixa.listen(PORTA_DA_CAIXA, '127.0.0.1', ok))]);
  return () => {
    smtp.close(() => {});
    caixa.close();
  };
}
