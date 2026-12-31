/** Contas de calendário no horário de Brasília. Um "dia" é o número de dias desde 1970 no calendário local. */
const FUSO = 'America/Sao_Paulo';
export const DIA_MS = 86_400_000;

const partes = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtDia = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const fmtDiaAno = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const fmtHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO });

/** Converte AAAA-MM-DD em número de dia. */
export const diaDe = (data: string): number => Date.parse(`${data}T00:00:00Z`) / DIA_MS;

/** Converte número de dia em AAAA-MM-DD. */
export const dataDe = (dia: number): string => new Date(dia * DIA_MS).toISOString().slice(0, 10);

/** O dia do calendário de Brasília em que o instante cai. */
export const diaEmBrasilia = (instante: Date): number => diaDe(partes.format(instante));

const comoData = (quando: Date | string): Date => new Date((typeof quando === 'string' ? diaDe(quando) : diaEmBrasilia(quando)) * DIA_MS);

const comOrdinal = (texto: string): string => texto.replace(/^1 de /, '1º de ');

/** "7 de janeiro". O primeiro dia do mês sai como "1º de janeiro". */
export const porExtenso = (quando: Date | string): string => comOrdinal(fmtDia.format(comoData(quando)));
/** "7 de janeiro de 2027" */
export const porExtensoComAno = (quando: Date | string): string => comOrdinal(fmtDiaAno.format(comoData(quando)));
/** "31 de dezembro, 14:30" */
export const comHora = (quando: Date): string => `${porExtenso(quando)}, ${fmtHora.format(quando)}`;
export const hora = (quando: Date): string => fmtHora.format(quando);

export const contarDias = (n: number): string => (n === 1 ? '1 dia' : `${n} dias`);
export const faltam = (n: number): string => `${n === 1 ? 'Falta' : 'Faltam'} ${contarDias(n)}`;
