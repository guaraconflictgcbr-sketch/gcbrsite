/** Gerador do Pix copia e cola estático (padrão EMV do Banco Central). Mesmas regras do site antigo. */
export type DadosDoPix = { chave: string; nome: string; cidade: string; centavos: number; txid: string };

const campo = (id: string, valor: string): string => id + String(valor.length).padStart(2, '0') + valor;

const semAcento = (texto: string, limite: number): string =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().slice(0, limite);

export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function codigoPix({ chave, nome, cidade, centavos, txid }: DadosDoPix): string {
  if (!Number.isSafeInteger(centavos) || centavos <= 0) throw new Error('O valor do Pix precisa ser um número inteiro de centavos, maior que zero.');
  const corpo =
    campo('00', '01') +
    campo('01', '11') +
    campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave.trim())) +
    campo('52', '0000') +
    campo('53', '986') +
    campo('54', (centavos / 100).toFixed(2)) +
    campo('58', 'BR') +
    campo('59', semAcento(nome, 25)) +
    campo('60', semAcento(cidade, 15)) +
    campo('62', campo('05', txid.replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***')) +
    '6304';
  return corpo + crc16(corpo);
}
