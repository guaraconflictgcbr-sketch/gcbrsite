'use client';

import { useSyncExternalStore } from 'react';
import { MAXIMO_POR_ITEM, produto } from '@/content/produtos';

/** Código do produto e quantidade. Fica só neste navegador; o preço vem sempre do catálogo. */
export type Carrinho = Record<string, number>;

const CHAVE = 'guara-carrinho';
const VAZIO: Carrinho = {};
const ouvintes = new Set<() => void>();
let texto: string | null = null;
let atual: Carrinho = VAZIO;
let semArmazenamento: string | null = null;

function lerTexto(): string | null {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return semArmazenamento;
  }
}

function ler(): Carrinho {
  const novo = lerTexto();
  if (novo === texto) return atual;
  texto = novo;
  try {
    const dados: unknown = JSON.parse(novo ?? '{}');
    atual = Object.fromEntries(
      Object.entries(dados && typeof dados === 'object' ? dados : {}).filter(([, q]) => Number.isInteger(q) && q > 0 && q <= MAXIMO_POR_ITEM),
    ) as Carrinho;
  } catch {
    atual = VAZIO;
  }
  return atual;
}

function gravar(novo: Carrinho) {
  const valor = JSON.stringify(novo);
  try {
    localStorage.setItem(CHAVE, valor);
  } catch {
    semArmazenamento = valor;
  }
  ouvintes.forEach((avisar) => avisar());
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar);
  window.addEventListener('storage', avisar);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener('storage', avisar);
  };
}

export const useCarrinho = (): Carrinho => useSyncExternalStore(assinar, ler, () => VAZIO);

/** Devolve o que dizer à pessoa. Só cabe um VIP: o novo entra no lugar do anterior. */
export function adicionar(id: string): string {
  const novo = produto(id);
  if (!novo) return 'Este item saiu da loja.';
  const carrinho = { ...ler() };
  if (novo.tipo === 'vip') {
    const anterior = Object.keys(carrinho).map(produto).find((p) => p?.tipo === 'vip' && p.id !== id);
    if (anterior) delete carrinho[anterior.id];
    carrinho[id] = 1;
    gravar(carrinho);
    return anterior ? `${novo.nome} no lugar do ${anterior.nome}` : `${novo.nome} no carrinho`;
  }
  if ((carrinho[id] ?? 0) >= MAXIMO_POR_ITEM) return `O limite é de ${MAXIMO_POR_ITEM} por pedido.`;
  carrinho[id] = (carrinho[id] ?? 0) + 1;
  gravar(carrinho);
  return `${novo.nome} no carrinho`;
}

export function mudarQuantidade(id: string, quantidade: number) {
  const carrinho = { ...ler() };
  if (quantidade < 1) delete carrinho[id];
  else carrinho[id] = Math.min(quantidade, MAXIMO_POR_ITEM);
  gravar(carrinho);
}

export const esvaziar = () => gravar({});

export function resumo(carrinho: Carrinho) {
  const linhas = Object.entries(carrinho).map(([id, quantidade]) => ({ id, quantidade, produto: produto(id) }));
  return {
    linhas,
    quantidade: linhas.reduce((n, l) => n + l.quantidade, 0),
    total: linhas.reduce((soma, l) => soma + (l.produto?.precoCentavos ?? 0) * l.quantidade, 0),
    indisponiveis: linhas.filter((l) => !l.produto).map((l) => l.id),
    vip: linhas.map((l) => l.produto).find((p) => p?.tipo === 'vip'),
  };
}
