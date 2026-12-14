import type { EventCategory, EventStatus } from './api/client';

export const CATEGORY_LABEL: Record<EventCategory, string> = {
  CONCERT: 'Концерт',
  THEATRE: 'Театр',
  SPORT: 'Спорт',
  LECTURE: 'Лекция',
};

export const STATUS_LABEL: Record<EventStatus, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликовано',
  CANCELLED: 'Отменено',
};

// Время браузера; местное время площадки появится на этапе 2
const dateTime = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export function formatDateTime(iso?: string): string {
  return iso ? dateTime.format(new Date(iso)) : '—';
}

export function formatPrice(price?: number): string {
  if (price === undefined || price === null) return 'цена не указана';
  if (price === 0) return 'бесплатно';
  return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'KZT' }).format(price);
}

// <input type="datetime-local"> ↔ ISO-момент
export function toInputDateTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromInputDateTime(value: string): string | undefined {
  return value ? new Date(value).toISOString() : undefined;
}
