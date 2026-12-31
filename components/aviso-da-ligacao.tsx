/** O que deu errado ao conectar o Discord. O Discord devolve a pessoa para a página em que ela estava, com o erro no endereço. */
export function AvisoDaLigacao({ erro }: { erro: unknown }) {
  if (!erro) return null;
  const textos = new Map([
    ['access_denied', 'Você cancelou no Discord. A sua conta continua como estava.'],
    [
      'account_already_linked_to_different_user',
      'Esse Discord já tem uma conta própria no site. Se os seus pedidos estão nela, saia desta e entre com o Discord. Se estão nesta, abra um ticket e peça para a equipe liberar o Discord.',
    ],
  ]);
  return (
    <p className="av" role="alert">
      {textos.get(String(erro)) ?? 'Não deu para conectar o Discord. Tente de novo.'}
    </p>
  );
}
