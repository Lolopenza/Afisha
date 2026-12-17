import { formats } from "./i18n";
import {
  api,
  type EventCategory,
  type EventResponse,
  type EventQuery,
} from "../api/client";
import { toUiError } from "../api/problem";

export const cats = [
  "Все события",
  "Концерты",
  "Кино",
  "Театры",
  "Стендап",
  "Спорт",
  "Детям",
  "Фестивали",
  "Выставки",
  "Образование",
];
const codes: Record<EventCategory, number> = {
  CONCERT: 1,
  THEATRE: 3,
  SPORT: 5,
  LECTURE: 9,
};
export type Item = EventResponse & {
  id: string;
  cat: number;
  art?: string;
  age?: number;
  genre?: string;
  soon?: boolean;
};
export type Params = Record<string, string>;
export const day = (offset = 0, time = Date.now()) =>
  new Date(time + 18e6 + offset * 864e5).toISOString().slice(0, 10);
export const date = (s?: string) =>
  s && Number.isFinite(Date.parse(s))
    ? formats.date.format(new Date(s))
    : "Дата уточняется";
export const money = (v?: number) =>
  v == null
    ? "Цена уточняется"
    : v
      ? formats.amount.format(v) + " ₸"
      : "Бесплатно";
export const price = (v?: number) => (v ? "от " : "") + money(v);
export const mode =
  import.meta.env.VITE_DEMO ?? (import.meta.env.DEV ? "manual" : "off");
export function directory(items: Item[], city: string) {
  const cities = new Set<string>(),
    available = new Set<number>(),
    venues = new Set<string>();
  for (const event of items) {
    if (event.city?.trim()) cities.add(event.city);
    if (city && event.city !== city) continue;
    if (event.cat) available.add(event.cat);
    if (event.venueName?.trim()) venues.add(event.venueName);
  }
  return {
    cities: [...cities],
    categories: cats.filter((_, i) => !i || available.has(i)),
    venues: [...venues],
  };
}
function item(e: EventResponse): Item {
  return { ...e, id: e.id!, cat: e.category ? codes[e.category] : 0 };
}
export async function list(query: EventQuery, signal: AbortSignal) {
  const { data, error, response } = await api.GET("/api/events", {
    params: { query: { size: 25, status: "PUBLISHED", ...query } },
    signal,
  });
  if (!data) throw Error(toUiError(error, response.status).message);
  return {
    items: (data.content ?? []).filter((e) => e.id).map(item),
    more: data.last === false,
  };
}
export async function detail(id: string, signal: AbortSignal) {
  const { data, error, response } = await api.GET("/api/events/{id}", {
    params: { path: { id } },
    signal,
  });
  if (!data || data.status === "DRAFT")
    throw Error(toUiError(error, data ? 404 : response.status).message);
  return item(data);
}
export function serverFilters(p: Params): EventQuery {
  return {
    city: p.city || undefined,
    category: (Object.keys(codes) as EventCategory[]).find(
      (k) => cats[codes[k]] === p.cat,
    ),
    from: p.from ? p.from + "T00:00:00+05:00" : undefined,
    to: p.to ? p.to + "T23:59:59.999+05:00" : undefined,
  };
}
export function filter(items: Item[], p: Params) {
  const out = items.filter((e) => {
    const d = e.startsAt ? day(0, Date.parse(e.startsAt)) : "";
    return (
      (!p.city || e.city === p.city) &&
      (!p.cat || cats[e.cat] === p.cat) &&
      (!p.from || d >= p.from) &&
      (!p.to || (d && d <= p.to)) &&
      (!p.min || (e.price != null && e.price >= +p.min)) &&
      (!p.max || (e.price != null && e.price <= +p.max)) &&
      (!p.venue || e.venueName === p.venue) &&
      (!p.genre || e.genre === p.genre) &&
      (!p.age || e.age === +p.age) &&
      (!p.sale || !e.soon) &&
      (!p.soon || e.soon) &&
      (!p.q ||
        [e.title, e.venueName, cats[e.cat], e.genre]
          .join(" ")
          .toLowerCase()
          .includes(p.q.trim().toLowerCase()))
    );
  });
  if (p.sort === "По цене")
    out.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  if (p.sort === "По дате")
    out.sort((a, b) => Date.parse(a.startsAt!) - Date.parse(b.startsAt!));
  if (p.sort === "По новизне")
    out.sort((a, b) => Date.parse(b.createdAt!) - Date.parse(a.createdAt!));
  return out;
}
