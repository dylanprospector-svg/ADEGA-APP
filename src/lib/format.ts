const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function money(value: number | null | undefined): string {
  return BRL.format(Number(value ?? 0));
}

/** Aceita "12,90" ou "12.90" e devolve número. */
export function parseMoney(input: FormDataEntryValue | null | undefined): number {
  if (input == null) return 0;
  const raw = String(input).trim().replace(/\s/g, '').replace(/R\$/i, '');
  if (!raw) return 0;
  // "1.234,56" -> "1234.56"   |   "1234.56" -> "1234.56"
  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

export function parseInteger(
  input: FormDataEntryValue | null | undefined,
  fallback = 0,
): number {
  if (input == null || String(input).trim() === '') return fallback;
  const n = Number.parseInt(String(input), 10);
  return Number.isFinite(n) ? n : fallback;
}

/** Mantém apenas dígitos — usado para telefone e WhatsApp. */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

/** (11) 98765-4321 */
export function formatPhone(value: string): string {
  const d = digitsOnly(value).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

const dateTimeFmt = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const timeFmt = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
});

const dateFmt = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateTimeFmt.format(d);
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : timeFmt.format(d);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  // Datas puras ("2026-03-14") não devem sofrer deslocamento de fuso.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateFmt.format(d);
}

/** "há 4 min" — usado na fila de pedidos. */
export function relativeFromNow(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '—';
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours}h ${minutes % 60}min`;
  return `há ${Math.floor(hours / 24)}d`;
}

export function abvLabel(abv: number | null | undefined): string | null {
  if (abv == null) return null;
  return `${String(abv).replace('.', ',')}% vol.`;
}

export function volumeLabel(ml: number | null | undefined): string | null {
  if (!ml) return null;
  return ml >= 1000 ? `${(ml / 1000).toFixed(1).replace('.', ',')} L` : `${ml} ml`;
}
