// Carregado antes do servidor nos testes de navegador: só as chamadas ao Discord são simuladas.
import { discordSimulado } from './discord.ts';

const original = globalThis.fetch;
globalThis.fetch = (entrada, init) => {
  const url = new URL(typeof entrada === 'string' || entrada instanceof URL ? entrada : entrada.url);
  return url.hostname === 'discord.com' ? discordSimulado(entrada, init) : original(entrada, init);
};
