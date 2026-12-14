import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Ticket,
  X,
} from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { cats, date, price, type Item, type Params } from "./model";
export type Nav = (change: Params, reset?: boolean) => void;
export const Context = createContext<{
  go: Nav;
  params: Params;
  fav: string[];
  toggle: (id: string) => void;
  demo: boolean;
  open: (s: string) => void;
}>(null!);
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Закрыть" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Art({ e }: { e: Item }) {
  const [failed, set] = useState(false);
  return e.art && !failed ? (
    <img loading="lazy" src={e.art} alt="" onError={() => set(true)} />
  ) : (
    <div className={"fallback c" + e.cat}>
      <Ticket />
      {e.title}
    </div>
  );
}
export function Save({ e }: { e: Item }) {
  const { fav, toggle } = useContext(Context);
  const active = fav.includes(e.id);
  return (
    <button
      className="save"
      aria-label="В избранное"
      aria-pressed={active}
      onClick={() => toggle(e.id)}
    >
      <Heart fill={active ? "currentColor" : "none"} />
    </button>
  );
}
export function Cards({
  items,
  grid = false,
}: {
  items: Item[];
  grid?: boolean;
}) {
  const { go } = useContext(Context);
  return (
    <div className={grid ? "grid" : "rail"}>
      {items.map((e) => (
        <article key={e.id}>
          <button className="card" onClick={() => go({ event: e.id })}>
            <div className="poster">
              <Art e={e} />
              {e.age != null && <small>{e.age}+</small>}
            </div>
            <strong>{e.title}</strong>
            <span>{date(e.startsAt)}</span>
            <span>{e.venueName}</span>
            <b>
              {e.status === "CANCELLED"
                ? "Отменено"
                : e.soon
                  ? "Скоро в продаже"
                  : price(e.price)}
            </b>
          </button>
          <Save e={e} />
        </article>
      ))}
    </div>
  );
}
export function Section({
  title,
  items,
  action,
}: {
  title: string;
  items: Item[];
  action?: () => void;
}) {
  if (!items.length) return null;
  return (
    <section>
      <div className="row">
        <h2>{title}</h2>
        {action && (
          <button className="link" onClick={action}>
            Смотреть все <ChevronRight />
          </button>
        )}
      </div>
      <Cards items={items} />
    </section>
  );
}
export function Hero({ items }: { items: Item[] }) {
  const { go } = useContext(Context);
  const [ref, api] = useEmblaCarousel({
    loop: true,
    duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 25,
  });
  const [at, set] = useState(0);
  useEffect(() => {
    if (!api) return;
    function update() {
      set(api!.selectedScrollSnap());
    }
    api.on("select", update);
    return () => {
      api.off("select", update);
    };
  }, [api]);
  return (
    <div className="hero" ref={ref}>
      <div className="slides">
        {items.map((e, i) => (
          <div
            key={e.id}
            inert={i !== at}
            className={"slide " + (e.id === "demo-30" ? "live" : "")}
            style={{
              backgroundImage:
                "url(" + (e.id === "demo-30" ? "/art/live.webp" : e.art) + ")",
            }}
          >
            <div className="copy">
              <div className="tags">
                <span>{cats[e.cat]}</span>
                <span>{e.age}+</span>
              </div>
              <h1>{e.title}</h1>
              <div className="meta">
                <span>
                  <CalendarDays />
                  {date(e.startsAt)}
                </span>
                <span>
                  <MapPin />
                  {e.city}, {e.venueName}
                </span>
              </div>
              <div className="action">
                <button className="primary" onClick={() => go({ event: e.id })}>
                  <Ticket />
                  Купить билет
                </button>
                {price(e.price)}
              </div>
            </div>
          </div>
        ))}
      </div>
      {items.length > 1 && (
        <>
          <div className="dots">
            {items.map((e, i) => (
              <button
                key={e.id}
                aria-label={e.title}
                aria-current={at === i}
                onClick={() => api?.scrollTo(i)}
              />
            ))}
          </div>
          <div className="arrows">
            <button aria-label="Назад" onClick={() => api?.scrollPrev()}>
              <ChevronLeft />
            </button>
            <button aria-label="Вперёд" onClick={() => api?.scrollNext()}>
              <ChevronRight />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
