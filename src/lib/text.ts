// Marcas de acento combinantes (U+0300–U+036F). Construído a partir de string
// para o arquivo-fonte permanecer 100% ASCII e imune a problemas de encoding.
const COMBINING_MARKS = new RegExp('[\\u0300-\\u036f]', 'g');

/** Minúsculas e sem acento — a busca não deve depender de digitação exata. */
export function foldAccents(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(COMBINING_MARKS, '');
}

/** Gera slug de URL a partir de um nome livre. */
export function slugify(value: string): string {
  return foldAccents(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem I, O, 0, 1

/** Código curto de acompanhamento do pedido (ex.: "K7QW3M"). */
export function generateOrderCode(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let code = '';
  for (const byte of bytes) code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  return code;
}
