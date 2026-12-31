/** Respostas do Discord para os testes de login. O `code` escolhe a pessoa ou a falha. */
export const pessoas: Record<string, { id: string; username: string; global_name: string | null; email?: string }> = {
  falcao: { id: '200000000000000001', username: 'falcao.gc', global_name: 'Falcão' },
};

export async function discordSimulado(entrada: string | URL | Request, init?: RequestInit): Promise<Response> {
  const pedido = new Request(entrada, init);
  const url = new URL(pedido.url);
  if (url.hostname !== 'discord.com') throw new Error(`O teste tentou sair para ${url.hostname}`);
  if (url.pathname === '/api/oauth2/token') {
    const code = new URLSearchParams(await pedido.text()).get('code') ?? '';
    if (code === 'fora-do-ar') throw new TypeError('fetch failed');
    if (code === 'erro-500') return new Response('ops', { status: 500 });
    return Response.json({ access_token: `segredo-${code}`, refresh_token: 'segredo-renovar', token_type: 'Bearer', expires_in: 604800, scope: 'identify' });
  }
  const code = pedido.headers.get('authorization')?.replace('Bearer segredo-', '') ?? '';
  // Nos testes de navegador, o code já diz quem é: identificador~nick.
  const [id = '', nick = ''] = code.split('~');
  const pessoa = nick ? { id, username: decodeURIComponent(nick), global_name: null } : pessoas[code];
  return pessoa ? Response.json({ discriminator: '0', avatar: null, verified: true, ...pessoa }) : new Response('ops', { status: 503 });
}
