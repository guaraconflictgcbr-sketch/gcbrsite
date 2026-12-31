import type { Mensagem } from '@/lib/email';

const NAO_FUI_EU = 'Se não foi você, ignore este e-mail. Nada acontece sem o clique.';

export const cartaDeConfirmacao = (para: string, endereco: string): Mensagem => ({
  tipo: 'confirmacao',
  para,
  assunto: 'Confirme o seu e-mail',
  texto: ['Falta um passo para usar a sua conta no site do Guará Conflict: confirmar que este e-mail é seu.', 'O link pede a senha que você escolheu no cadastro. Ele vale por 24 horas.'],
  botao: { texto: 'Confirmar e-mail', endereco },
  rodape: 'Se você não se cadastrou, ignore este e-mail. O cadastro é apagado sozinho.',
});

export const cartaDeSenha = (para: string, endereco: string): Mensagem => ({
  tipo: 'senha',
  para,
  assunto: 'Crie uma senha nova',
  texto: ['Alguém pediu para trocar a senha da sua conta no site do Guará Conflict.', 'O link vale por 1 hora e só funciona uma vez. Trocar a senha encerra as entradas em outros aparelhos.'],
  botao: { texto: 'Criar senha nova', endereco },
  rodape: NAO_FUI_EU,
});

/** Para quem tenta se cadastrar com um e-mail que já tem conta. A tela não diz isso, para não revelar quem usa o site. */
export const cartaDeContaExistente = (para: string, endereco: string): Mensagem => ({
  tipo: 'contaExistente',
  para,
  assunto: 'Você já tem uma conta',
  texto: ['Alguém tentou criar uma conta no site do Guará Conflict com este e-mail, mas ele já tem uma.', 'Se foi você, entre com a senha que já usa. Se não lembra dela, crie outra.'],
  botao: { texto: 'Criar senha nova', endereco },
  rodape: NAO_FUI_EU,
});

export const cartaDeDiscordLigado = (para: string, endereco: string): Mensagem => ({
  tipo: 'discordLigado',
  para,
  assunto: 'Um Discord foi conectado à sua conta',
  texto: ['Um Discord acabou de ser conectado à sua conta no site do Guará Conflict. A partir de agora, ele também entra nela.', 'Se foi você, não precisa fazer nada.', 'Se não foi, troque a senha e desconecte o Discord no perfil.'],
  botao: { texto: 'Ver o perfil', endereco },
  rodape: 'Este aviso é automático.',
});
