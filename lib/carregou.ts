import { useSyncExternalStore } from 'react';

const nuncaMuda = () => () => {};

/**
 * Falso até o código da página estar pronto. Um formulário enviado antes disso iria do jeito antigo do navegador,
 * com a senha no endereço da página, e um clique se perderia.
 */
export const useCarregou = (): boolean => useSyncExternalStore(nuncaMuda, () => true, () => false);
