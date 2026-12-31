import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { problemaDoApelido } from '@/lib/apelido';
import { cartaDeConfirmacao, cartaDeContaExistente, cartaDeSenha } from '@/lib/cartas';
import { comLimite, COTAS, emHtml, emTexto, POR_HORA, POR_REDE, SO_PARA_SENHA } from '@/lib/email';
import { problemaDaSenha } from '@/lib/senha';

const carta = (para: string) => cartaDeConfirmacao(para, 'https://exemplo.com.br/entrar/confirmar?token=abc&voltar=%2Ffechar');

describe('mensagem', () => {
  it('leva o endereço inteiro em texto e em HTML, sem abrir espaço para código', () => {
    expect(emTexto(carta('a@b.com'))).toContain('confirmar?token=abc&voltar=%2Ffechar');
    expect(emHtml(carta('a@b.com'))).toContain('href="https://exemplo.com.br/entrar/confirmar?token=abc&#38;voltar=%2Ffechar"');
    const html = emHtml({ ...carta('a@b.com'), texto: ['<script>alert("oi")</script>'] });
    expect(html).not.toContain('<script');
  });
});

describe('limite de envio', () => {
  let erros: ReturnType<typeof vi.spyOn>;
  beforeEach(() => void (erros = vi.spyOn(console, 'error').mockImplementation(() => {})));
  afterEach(() => vi.restoreAllMocks());

  const HORA = 3_600_000;
  const senha = (para: string) => cartaDeSenha(para, 'https://exemplo.com.br/entrar/nova-senha?token=abc');
  const existente = (para: string) => cartaDeContaExistente(para, 'https://exemplo.com.br/entrar/senha');

  it('não enche a caixa de uma pessoa, e volta a mandar uma hora depois', () => {
    let agora = 0;
    const mandar = vi.fn(async () => {});
    const enviar = comLimite(mandar, () => agora);
    for (let i = 0; i < COTAS.confirmacao.vezes + 3; i++) enviar(carta(i % 2 ? 'a@b.com' : 'A@B.com'));
    expect(mandar).toHaveBeenCalledTimes(COTAS.confirmacao.vezes);
    enviar(carta('outra@b.com'));
    expect(mandar).toHaveBeenCalledTimes(COTAS.confirmacao.vezes + 1);
    agora = HORA + 1;
    enviar(carta('a@b.com'));
    expect(mandar).toHaveBeenCalledTimes(COTAS.confirmacao.vezes + 2);
  });

  it('cadastros falsos com o e-mail de alguém não impedem essa pessoa de trocar a senha', () => {
    let agora = 0;
    const mandar = vi.fn(async (m: { assunto: string }) => void m);
    const enviar = comLimite(mandar, () => agora);
    for (let i = 0; i < 20; i++) enviar(existente('vitima@b.com'));
    for (let i = 0; i < 20; i++) enviar(carta('vitima@b.com'));
    enviar(senha('vitima@b.com'));
    expect(mandar.mock.lastCall![0].assunto).toBe('Crie uma senha nova');
    // "Você já tem uma conta" sai uma vez por dia.
    const antes = mandar.mock.calls.length;
    agora = 23 * HORA;
    enviar(existente('vitima@b.com'));
    expect(mandar).toHaveBeenCalledTimes(antes);
    agora = 24 * HORA + 1;
    enviar(existente('vitima@b.com'));
    expect(mandar).toHaveBeenCalledTimes(antes + 1);
  });

  it('uma rede só não gasta a cota de todos, nem trocando o fim do endereço IPv6', () => {
    const mandar = vi.fn(async () => {});
    const enviar = comLimite(mandar, () => 0);
    for (let i = 0; i < 40; i++) enviar(carta(`p${i}@b.com`), '203.0.113.9');
    expect(mandar).toHaveBeenCalledTimes(POR_REDE);
    for (let i = 0; i < 40; i++) enviar(carta(`q${i}@b.com`), `2001:db8:1:2:${i.toString(16)}::1`);
    expect(mandar).toHaveBeenCalledTimes(POR_REDE * 2);
    enviar(carta('outra@b.com'), '203.0.113.10');
    expect(mandar).toHaveBeenCalledTimes(POR_REDE * 2 + 1);
  });

  it('no limite geral da hora, ainda sobra espaço para trocar a senha', () => {
    const mandar = vi.fn(async () => {});
    const enviar = comLimite(mandar, () => 0);
    for (let i = 0; i < POR_HORA + 5; i++) enviar(carta(`p${i}@b.com`));
    expect(mandar).toHaveBeenCalledTimes(POR_HORA - SO_PARA_SENHA);
    for (let i = 0; i < SO_PARA_SENHA + 5; i++) enviar(senha(`p${i}@b.com`));
    expect(mandar).toHaveBeenCalledTimes(POR_HORA);
    expect(erros).toHaveBeenLastCalledWith('[e-mail] senha não enviado: limite geral');
  });

  it('o que não saiu não gasta a cota', async () => {
    const mandar = vi.fn(async () => Promise.reject(new Error('fora do ar')));
    const enviar = comLimite(mandar, () => 0);
    for (let i = 0; i < COTAS.senha.vezes + 2; i++) {
      enviar(senha('a@b.com'));
      await vi.waitFor(() => expect(erros).toHaveBeenCalledTimes(i + 1));
    }
    expect(mandar).toHaveBeenCalledTimes(COTAS.senha.vezes + 2);
  });

  it('uma falha no serviço não derruba o site nem escreve o endereço no registro', async () => {
    const enviar = comLimite(async () => {
      throw Object.assign(new Error('550 pessoa@b.com não existe'), { code: 'EENVELOPE', responseCode: 550 });
    });
    enviar(carta('pessoa@b.com'));
    await vi.waitFor(() => expect(erros).toHaveBeenCalled());
    expect(JSON.stringify(erros.mock.calls)).toContain('EENVELOPE 550');
    expect(JSON.stringify(erros.mock.calls)).not.toContain('pessoa@b.com');
  });
});

describe('senha', () => {
  it.each(['lobo no cerrado', 'Tr0vao&Mandacaru', 'kj3h4kj5h34k', 'ação à noite'])('aceita %j', (senha) => expect(problemaDaSenha(senha, 'maria@b.com')).toBeNull());
  it.each(['curta', 'aaaaaaaaaaaa', 'abababababab', '1234567890', '0987654321', 'senha12345', 'GuaraConflict2026', 'armareforger!', 'mariasilva2027', 'mariasilva@b.com', 'x'.repeat(129)])('recusa %j', (senha) =>
    expect(problemaDaSenha(senha, 'mariasilva@b.com')).toEqual(expect.any(String)),
  );
});

describe('apelido', () => {
  it.each(['Lobo', '[GC] Falcão', '狼 Guará', '  Zé  '])('aceita %j', (a) => expect(problemaDoApelido(a)).toBeNull());
  it.each(['', ' a ', 'x'.repeat(33), 'Lobo\u200b', 'Lo\u202ebo', 'a\nb', '\u3164\u3164'])('recusa %j', (a) => expect(problemaDoApelido(a)).toEqual(expect.any(String)));
});
