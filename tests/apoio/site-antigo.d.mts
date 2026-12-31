export function buildPixBrCode(dados: { pixKey: string; merchantName: string; merchantCity: string; amount: number; txid?: string }): string;
export const SEASONS: { startDate: string; endDate: string }[];
export const NEWS: { date: string }[];
export const VIPS: { level: number; badge: string; price: number; perks: string[] }[];
export const PATCHES: { name: string; price: number }[];
export const MODS: Record<string, { items: (string | { name: string; date: string })[] }>;
