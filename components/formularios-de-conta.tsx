'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { LIMITE_DO_APELIDO, problemaDoApelido } from '@/lib/apelido';
import { useCarregou } from '@/lib/carregou';
import { MAXIMO_DA_SENHA, MINIMO_DA_SENHA, problemaDaSenha } from '@/lib/senha';

type Erros = { geral?: string; apelido?: string; email?: string; senha?: string };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const mensagens: Record<string, Erros> = {
  // Vale também para conta sem confirmação. Dizer qual dos casos é revelaria a outra pessoa se o e-mail tem conta.
  INVALID_EMAIL_OR_PASSWORD: { geral: 'E-mail ou senha errados. Se a conta é nova, confirme antes pelo link que mandamos para o seu e-mail.' },
  SENHA_ERRADA: { senha: 'Esta não é a senha do cadastro. Se você se cadastrou mais de uma vez, use a última.' },
  INVALID_EMAIL: { email: 'Confira o e-mail.' },
  VALIDATION_ERROR: { email: 'Confira o e-mail.' },
  INVALID_TOKEN: { geral: 'Este link já foi usado ou venceu. Peça outro.' },
  LIMITE: { geral: 'Foram muitas tentativas seguidas. Espere alguns minutos e tente de novo.' },
  CONEXAO: { geral: 'Sem conexão com o site. Confira a internet e tente de novo.' },
};

/** Fala com a rota de contas. Devolve null se deu certo, ou o código do problema. */
async function chamar(rota: string, corpo: Record<string, string>): Promise<{ codigo: string; texto?: string } | null> {
  try {
    const r = await fetch(`/api/auth/${rota}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
    if (r.ok) return null;
    if (r.status === 429) return { codigo: 'LIMITE' };
    const { code = 'OUTRO', message } = (await r.json().catch(() => ({}))) as { code?: string; message?: string };
    return { codigo: code, texto: message };
  } catch {
    return { codigo: 'CONEXAO' };
  }
}

function erroDe({ codigo, texto }: { codigo: string; texto?: string }): Erros {
  if (codigo === 'SENHA') return { senha: texto };
  if (codigo === 'APELIDO') return { apelido: texto };
  return mensagens[codigo] ?? { geral: 'Não deu certo. Tente de novo.' };
}

/** `aoEnviar` devolve os erros, null quando terminou ou 'saindo' quando a página vai mudar. */
function useFormulario(aoEnviar: (campos: Record<string, string>) => Promise<Erros | null | 'saindo'>) {
  const [erros, setErros] = useState<Erros>({});
  const [enviando, setEnviando] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulario = e.currentTarget;
    setEnviando(true);
    setErros({});
    const problema = await aoEnviar(Object.fromEntries([...new FormData(formulario)].map(([nome, valor]) => [nome, String(valor)])));
    if (problema === 'saindo') return;
    setEnviando(false);
    if (!problema) return;
    setErros(problema);
    const primeiro = (['apelido', 'email', 'senha'] as const).find((c) => problema[c]);
    if (primeiro) formulario.querySelector<HTMLInputElement>(`[name=${primeiro}]`)?.focus();
  }
  return { erros, enviando, enviar };
}

/** O nome do campo vem do `aria-label`. Sem ele, o leitor de tela leria a ajuda e o erro duas vezes. */
function Campo({ nome, rotulo, ajuda, erro, children }: { nome: string; rotulo: string; ajuda?: string; erro?: string; children: (atributos: { name: string; 'aria-label': string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) {
  return (
    <label className="campo">
      {rotulo}
      {ajuda && (
        <small className="fraca" id={`ajuda-${nome}`}>
          {ajuda}
        </small>
      )}
      {children({ name: nome, 'aria-label': rotulo, 'aria-invalid': !!erro, 'aria-describedby': [ajuda && `ajuda-${nome}`, erro && `erro-${nome}`].filter(Boolean).join(' ') || undefined })}
      {erro && (
        <span className="falta" id={`erro-${nome}`}>
          {erro}
        </span>
      )}
    </label>
  );
}

const CampoDoEmail = ({ erro, valor }: { erro?: string; valor?: string }) => (
  <Campo nome="email" rotulo="E-mail" erro={erro}>
    {(a) => <input {...a} type="email" autoComplete="email" inputMode="email" maxLength={254} defaultValue={valor} required />}
  </Campo>
);

function CampoDaSenha({ rotulo = 'Senha', nova = false, erro }: { rotulo?: string; nova?: boolean; erro?: string }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="pilha" style={{ width: '100%', gap: 0 }}>
      <Campo nome="senha" rotulo={rotulo} ajuda={nova ? `Pelo menos ${MINIMO_DA_SENHA} letras, números ou símbolos.` : undefined} erro={erro}>
        {(a) => <input {...a} type={visivel ? 'text' : 'password'} autoComplete={nova ? 'new-password' : 'current-password'} maxLength={MAXIMO_DA_SENHA} required />}
      </Campo>
      <label className="marcar claro-na-marca">
        <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} />
        <span>Mostrar a senha</span>
      </label>
    </div>
  );
}

const Geral = ({ erro }: { erro?: string }) =>
  erro ? (
    <p className="falta" role="alert">
      {erro}
    </p>
  ) : null;

function Enviar({ enviando, fazendo, className = 'bt', children }: { enviando: boolean; fazendo: string; className?: string; children: ReactNode }) {
  const carregou = useCarregou();
  return (
    <button className={className} disabled={enviando || !carregou} data-carregando={!carregou || undefined}>
      {enviando ? fazendo : children}
    </button>
  );
}

/** Ocupa o lugar do formulário. O foco vai para o título, senão ele se perderia com o botão que sumiu. */
function Resultado({ titulo, children }: { titulo: string; children: ReactNode }) {
  const topo = useRef<HTMLHeadingElement>(null);
  useEffect(() => topo.current?.focus(), []);
  return (
    <div className="pilha">
      <h2 ref={topo} tabIndex={-1}>
        {titulo}
      </h2>
      {children}
    </div>
  );
}

function VejaOEmail({ aoCorrigir, children }: { aoCorrigir: () => void; children: ReactNode }) {
  return (
    <Resultado titulo="Veja o seu e-mail">
      {children}
      <p className="fraca">Se não chegar em alguns minutos, olhe a caixa de spam. Mandamos poucas mensagens por hora para cada endereço: se você já pediu várias, use a mais recente.</p>
      <button type="button" className="lk" onClick={aoCorrigir}>
        Corrigir o e-mail
      </button>
    </Resultado>
  );
}

export function EntrarComEmail({ voltar }: { voltar: string }) {
  const { erros, enviando, enviar } = useFormulario(async ({ email = '', senha = '' }) => {
    if (!EMAIL.test(email.trim())) return { email: 'Confira o e-mail.' };
    if (!senha) return { senha: 'Escreva a senha.' };
    const erro = await chamar('sign-in/email', { email: email.trim(), password: senha, callbackURL: voltar });
    if (erro) return erroDe(erro);
    window.location.href = voltar;
    return 'saindo';
  });
  return (
    <form method="post" onSubmit={enviar} noValidate>
      <CampoDoEmail erro={erros.email} />
      <CampoDaSenha erro={erros.senha} />
      <Geral erro={erros.geral} />
      <Enviar className="bt contorno" enviando={enviando} fazendo="Entrando">
        Entrar com e-mail
      </Enviar>
      <div className="par" style={{ gap: '6px 22px' }}>
        <Link className="lk" href={`/entrar/criar?voltar=${encodeURIComponent(voltar)}`}>
          Criar conta
        </Link>
        <Link className="lk" href="/entrar/senha">
          Esqueci a senha
        </Link>
      </div>
    </form>
  );
}

export function CriarConta({ voltar }: { voltar: string }) {
  const [escrito, setEscrito] = useState({ apelido: '', email: '' });
  const [mandou, setMandou] = useState(false);
  const { erros, enviando, enviar } = useFormulario(async ({ apelido = '', email = '', senha = '' }) => {
    const problemas: Erros = {
      apelido: problemaDoApelido(apelido) ?? undefined,
      email: EMAIL.test(email.trim()) ? undefined : 'Confira o e-mail.',
      senha: problemaDaSenha(senha, email.trim()) ?? undefined,
    };
    if (problemas.apelido || problemas.email || problemas.senha) return problemas;
    const erro = await chamar('sign-up/email', { name: apelido.trim(), email: email.trim(), password: senha, callbackURL: voltar });
    if (erro) return erroDe(erro);
    setEscrito({ apelido: apelido.trim(), email: email.trim() });
    setMandou(true);
    return null;
  });
  if (mandou) {
    return (
      <VejaOEmail aoCorrigir={() => setMandou(false)}>
        <p>
          Mandamos uma mensagem para <b>{escrito.email}</b>. Abra o link dela e escreva a sua senha para confirmar.
        </p>
      </VejaOEmail>
    );
  }
  return (
    <form method="post" onSubmit={enviar} noValidate>
      <Campo nome="apelido" rotulo="Apelido" ajuda="É o nome que aparece no site." erro={erros.apelido}>
        {(a) => <input {...a} autoComplete="nickname" maxLength={LIMITE_DO_APELIDO} defaultValue={escrito.apelido} required />}
      </Campo>
      <CampoDoEmail erro={erros.email} valor={escrito.email} />
      <CampoDaSenha nova erro={erros.senha} />
      <Geral erro={erros.geral} />
      <Enviar enviando={enviando} fazendo="Criando a conta">
        Criar conta
      </Enviar>
    </form>
  );
}

export function ConfirmarEmail({ token, voltar }: { token: string; voltar: string }) {
  const { erros, enviando, enviar } = useFormulario(async ({ senha = '' }) => {
    if (!senha) return { senha: 'Escreva a senha.' };
    const erro = await chamar('confirmar-email', { token, password: senha });
    if (erro?.codigo === 'INVALID_TOKEN') return { geral: 'Este link venceu ou já não vale. Se chegou uma mensagem mais nova, use a dela. Se não, crie a conta de novo.' };
    if (erro) return erroDe(erro);
    window.location.href = voltar;
    return 'saindo';
  });
  return (
    <form method="post" onSubmit={enviar} noValidate>
      <CampoDaSenha erro={erros.senha} />
      <Geral erro={erros.geral} />
      <Enviar enviando={enviando} fazendo="Confirmando">
        Confirmar e entrar
      </Enviar>
      <div className="par" style={{ gap: '6px 22px' }}>
        <Link className="lk" href="/entrar/senha">
          Não sei a senha
        </Link>
        <Link className="lk" href={`/entrar/criar?voltar=${encodeURIComponent(voltar)}`}>
          Criar a conta de novo
        </Link>
      </div>
    </form>
  );
}

export function PedirSenhaNova({ email: inicial }: { email: string }) {
  const [escrito, setEscrito] = useState(inicial);
  const [mandou, setMandou] = useState(false);
  const { erros, enviando, enviar } = useFormulario(async ({ email = '' }) => {
    if (!EMAIL.test(email.trim())) return { email: 'Confira o e-mail.' };
    const erro = await chamar('request-password-reset', { email: email.trim() });
    if (erro) return erroDe(erro);
    setEscrito(email.trim());
    setMandou(true);
    return null;
  });
  if (mandou) {
    return (
      <VejaOEmail aoCorrigir={() => setMandou(false)}>
        <p>
          Se <b>{escrito}</b> tiver uma conta aqui, vai chegar um link para criar a senha nova. Ele vale por 1 hora.
        </p>
      </VejaOEmail>
    );
  }
  return (
    <form method="post" onSubmit={enviar} noValidate>
      <CampoDoEmail erro={erros.email} valor={escrito} />
      <Geral erro={erros.geral} />
      <Enviar enviando={enviando} fazendo="Mandando">
        Mandar o link
      </Enviar>
    </form>
  );
}

export function CriarSenhaNova({ token }: { token: string }) {
  const [pronto, setPronto] = useState(false);
  const { erros, enviando, enviar } = useFormulario(async ({ senha = '' }) => {
    const problema = problemaDaSenha(senha);
    if (problema) return { senha: problema };
    const erro = await chamar('reset-password', { token, newPassword: senha });
    if (erro) return erroDe(erro);
    setPronto(true);
    return null;
  });
  if (pronto) {
    return (
      <Resultado titulo="Senha trocada">
        <p>As entradas em outros aparelhos foram encerradas. Entre com a senha nova.</p>
        <p className="fraca">Um Discord conectado continua entrando nesta conta. Se ele não for seu, desconecte no perfil.</p>
        {/* A sessão deste navegador também acabou. Recarregar atualiza o topo do site. */}
        <a className="bt" href="/entrar">
          Entrar
        </a>
      </Resultado>
    );
  }
  return (
    <form method="post" onSubmit={enviar} noValidate>
      <CampoDaSenha rotulo="Senha nova" nova erro={erros.senha} />
      <Geral erro={erros.geral} />
      {erros.geral === mensagens.INVALID_TOKEN!.geral && (
        <Link className="lk" href="/entrar/senha">
          Pedir outro link
        </Link>
      )}
      <Enviar enviando={enviando} fazendo="Salvando">
        Salvar a senha nova
      </Enviar>
    </form>
  );
}
