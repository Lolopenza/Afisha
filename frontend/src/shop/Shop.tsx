import { useState, useEffect } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { Context, type Nav } from "./ui";
import { Header, Menu } from "./Header";
import { Catalog, Filters } from "./Catalog";
import { Event } from "./Event";
import {
  directory,
  list,
  detail,
  mode,
  serverFilters,
  type Params,
} from "./model";
import "@fontsource-variable/onest";
import "./shop.css";
const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60000, retry: false, refetchOnWindowFocus: false },
  },
});
export function Shop() {
  return (
    <QueryClientProvider client={client}>
      <Store />
    </QueryClientProvider>
  );
}
const read = () => Object.fromEntries(new URLSearchParams(location.search));
function useEvents(params: Params, enabled: boolean) {
  const query = serverFilters(params);
  return useInfiniteQuery({
    queryKey: ["events", query],
    queryFn: ({ signal, pageParam }) =>
      list({ ...query, page: pageParam }, signal),
    enabled,
    initialPageParam: 0,
    getNextPageParam: (last, _, n) => (last.more ? n + 1 : undefined),
  });
}
function Store() {
  const [p, set] = useState<Params>(read);
  const [menu, open] = useState("");
  useEffect(() => {
    const back = () => {
      set(read());
      open("");
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const demo =
    mode !== "off" &&
    (p.source === "demo" || (mode === "on" && p.source !== "api"));
  const params = { ...p, city: p.city ?? (demo ? "Алматы" : "") };
  const go: Nav = (changes, reset = false) => {
    const next: Params = {
      ...(reset ? { city: params.city, source: p.source } : p),
      ...changes,
    };
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(next))
      if (v || k === "city") search.set(k, v);
    history.pushState(null, "", "/?" + search);
    open("");
    set(read());
    window.scrollTo(0, 0);
  };
  const storage = "saved-" + demo;
  const [saved, update] = useState<Record<string, string[]>>(() => {
    try {
      return JSON.parse(localStorage.getItem("saved") || "{}") || {};
    } catch {
      return {};
    }
  });
  const fav = saved[storage] || [];
  function toggle(id: string) {
    const next = {
      ...saved,
      [storage]: fav.includes(id) ? fav.filter((v) => v !== id) : [...fav, id],
    };
    update(next);
    try {
      localStorage.setItem("saved", JSON.stringify(next));
    } catch {
      /* session only */
    }
  }
  const samples = useQuery({
    queryKey: ["demo"],
    queryFn: async () => (await import("./demo")).demo,
    enabled: demo,
  });
  const real = !demo;
  const live = useEvents(p, real);
  const unfiltered = useEvents({}, real);
  const single = useQuery({
    queryKey: ["event", p.event],
    queryFn: ({ signal }) => detail(p.event, signal),
    enabled: real && !!p.event,
  });
  const favorites = useQuery({
    queryKey: ["favorites", fav],
    queryFn: async ({ signal }) =>
      Promise.all(fav.map((id) => detail(id, signal))),
    enabled: real && p.view === "fav",
  });
  const all = demo
    ? samples.data || []
    : live.data?.pages.flatMap((pg) => pg.items) || [];
  const items = demo
    ? all.filter((e) => !params.city || e.city === params.city)
    : all;
  const current = demo ? all.find((e) => e.id === p.event) : single.data;
  const base = demo
    ? all
    : (unfiltered.data?.pages.flatMap((page) => page.items) ?? []);
  const options = directory(
    base === all ? all : base.concat(items),
    params.city,
  );
  const loadOptions =
    real && unfiltered.hasNextPage
      ? () => {
          if (!unfiltered.isFetching) void unfiltered.fetchNextPage();
        }
      : undefined;
  const state = demo
    ? samples
    : p.event
      ? single
      : p.view === "fav"
        ? favorites
        : live;
  useEffect(() => {
    document.title =
      (current?.title || p.cat || "События Казахстана") + " — Afisha";
  }, [current, p.cat]);
  return (
    <Context.Provider
      value={{ params, go, demo, open, fav, toggle, options, loadOptions }}
    >
      {mode !== "off" && (
        <div className="source">
          <span>
            {demo ? "Демоданные · Покупка отключена" : "События из API"}
          </span>
          <button
            onClick={() =>
              go(
                { source: demo ? "api" : "demo", city: demo ? "" : "Алматы" },
                true,
              )
            }
          >
            {demo ? "Открыть каталог API" : "Открыть демо"} ↗
          </button>
        </div>
      )}
      <div className="wrap">
        <Header items={items} />
        <main>
          {state.isPending ? (
            <div className="skeleton" aria-label="Загрузка" />
          ) : state.error ? (
            <div className="empty" role="alert">
              <h2>{state.error.message}</h2>
              <button className="soft" onClick={() => state.refetch()}>
                Повторить
              </button>
            </div>
          ) : p.event ? (
            current ? (
              <Event key={current.id} e={current} items={items} />
            ) : (
              <h2>Событие не найдено</h2>
            )
          ) : (
            <Catalog
              items={
                p.view === "fav"
                  ? demo
                    ? all.filter((e) => fav.includes(e.id))
                    : favorites.data || []
                  : items
              }
              more={real && live.hasNextPage && p.view !== "fav"}
              load={() => {
                if (!live.isFetching) void live.fetchNextPage();
              }}
            />
          )}
        </main>
        <footer>
          {(demo
            ? [
                "О компании",
                "Организаторам",
                "Помощь",
                "Возврат билетов",
                "Контакты",
                "Социальные сети",
                "Политика конфиденциальности",
                "Пользовательское соглашение",
              ]
            : ["Помощь"]
          ).map((s) => (
            <button key={s} onClick={() => open(s)}>
              {s}
            </button>
          ))}
        </footer>
      </div>
      {menu === "Фильтры" ? (
        <Filters items={items} />
      ) : (
        menu && <Menu name={menu} items={items} />
      )}
    </Context.Provider>
  );
}
