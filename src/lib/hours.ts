import { WEEKDAY_NAMES } from './brand';
import type { OpeningHour, Settings } from './types';

/** Minutos desde 00:00 para "HH:MM". */
function toMinutes(value: string): number {
  const [h = '0', m = '0'] = value.split(':');
  return Number(h) * 60 + Number(m);
}

export type StoreStatus = {
  isOpen: boolean;
  /** Texto curto para o cabeçalho: "Aberto até 23:30" / "Fechado". */
  label: string;
  /** Regra de hoje, quando existir. */
  today: OpeningHour | null;
};

/**
 * Decide se a loja está aberta.
 * No modo 'manual', vale a chave is_open_manual do painel.
 * No modo 'auto', vale a tabela de horários (turnos que passam da meia-noite
 * são tratados: close menor que open significa "vira o dia").
 */
export function storeStatus(settings: Settings, now = new Date()): StoreStatus {
  if (settings.hours_mode === 'manual') {
    return {
      isOpen: settings.is_open_manual,
      label: settings.is_open_manual ? 'Aberto agora' : 'Fechado',
      today: null,
    };
  }

  const weekday = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const today = settings.opening_hours.find((h) => h.weekday === weekday) ?? null;

  // Turno de ontem que atravessou a meia-noite ainda pode estar valendo.
  const yesterday = settings.opening_hours.find((h) => h.weekday === (weekday + 6) % 7);
  if (yesterday && !yesterday.closed) {
    const open = toMinutes(yesterday.open);
    const close = toMinutes(yesterday.close);
    if (close < open && minutes < close) {
      return { isOpen: true, label: `Aberto até ${yesterday.close}`, today };
    }
  }

  if (!today || today.closed) {
    return { isOpen: false, label: 'Fechado hoje', today };
  }

  const open = toMinutes(today.open);
  const close = toMinutes(today.close);
  const isOpen = close < open ? minutes >= open : minutes >= open && minutes < close;

  return {
    isOpen,
    label: isOpen ? `Aberto até ${today.close}` : `Fechado · abre ${today.open}`,
    today,
  };
}

/** Lista para exibir no rodapé, agrupada por dia. */
export function humanHours(settings: Settings): { day: string; hours: string }[] {
  return WEEKDAY_NAMES.map((day, weekday) => {
    const rule = settings.opening_hours.find((h) => h.weekday === weekday);
    if (!rule || rule.closed) return { day, hours: 'Fechado' };
    return { day, hours: `${rule.open} às ${rule.close}` };
  });
}
