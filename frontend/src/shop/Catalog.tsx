import { useContext } from "react";
import { CalendarDays, SlidersHorizontal, ChevronDown, X } from "lucide-react";
import { Context, Hero, Section, Modal, Cards } from "./ui";
import { cats, day, filter, type Item, type Params } from "./model";
const labels: Params = {
  q: "Поиск",
  from: "С",
  to: "По",
  min: "От ₸",
  max: "До ₸",
  venue: "Площадка",
  genre: "Жанр",
  age: "Возраст",
  sale: "В продаже",
  soon: "Скоро в продаже",
  sort: "Сортировка",
};
export function Filters({ items }: { items: Item[] }) {
  const { params: p, go, demo, open, options: directory } = useContext(Context);
  const options: Record<string, (string | undefined)[]> = {
    ...(directory.categories.length > 1
      ? { cat: directory.categories.slice(1) }
      : {}),
    ...(directory.venues.length ? { venue: directory.venues } : {}),
  };
  if (demo) {
    options.genre = items.map((e) => e.genre);
    options.age = ["0", "6", "12", "16", "18"];
  }
  return (
    <Modal title="Фильтры" close={() => open("")}>
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault();
          go(
            {
              ...(Object.fromEntries(new FormData(e.currentTarget)) as Params),
              view: "all",
            },
            false,
          );
        }}
      >
        {["from", "to", "min", "max"].map((k, i) => (
          <label key={k}>
            {["Дата от", "Дата до", "Цена от, ₸", "Цена до, ₸"][i]}
            <input
              type={i < 2 ? "date" : "number"}
              min={i >= 2 ? 0 : undefined}
              name={k}
              defaultValue={p[k]}
            />
          </label>
        ))}
        {Object.entries(options).map(([k, arr]) => (
          <label key={k}>
            {labels[k] || "Категория"}
            <select name={k} defaultValue={p[k]}>
              <option value="">Все</option>
              {Array.from(new Set(arr.filter(Boolean))).map((a) => (
                <option key={a} value={a}>
                  {a}
                  {k === "age" ? " +" : ""}
                </option>
              ))}
            </select>
          </label>
        ))}
        {demo && (
          <label>
            Билеты
            <select name="sale" defaultValue={p.sale}>
              <option value="">Все</option>
              <option value="1">В продаже</option>
            </select>
          </label>
        )}
        <button
          style={{ gridColumn: 1 }}
          className="soft"
          type="button"
          onClick={() => go({}, true)}
        >
          Сбросить
        </button>
        <button className="primary">Применить</button>
      </form>
    </Modal>
  );
}
function Quick() {
  const { go, open, params: p } = useContext(Context);
  const sunday = (7 - new Date(day()).getUTCDay()) % 7;
  return (
    <div className="quick">
      <div>
        {[
          [0, 0],
          [1, 1],
          [Math.max(0, sunday - 1), sunday],
          [0, sunday],
        ].map(([a, b], i) => (
          <button key={i} onClick={() => go({ from: day(a), to: day(b) })}>
            {["Сегодня", "Завтра", "На выходных", "На этой неделе"][i]}
          </button>
        ))}
        <button onClick={() => open("Фильтры")}>
          <CalendarDays />
          Выбрать дату
          <ChevronDown />
        </button>
        <button onClick={() => go({ max: p.max === "0" ? "" : "0", min: "" })}>
          Бесплатные
        </button>
      </div>
      <button onClick={() => open("Фильтры")}>
        <SlidersHorizontal />
        Фильтры
      </button>
    </div>
  );
}
export function Catalog({
  items,
  more,
  load,
}: {
  items: Item[];
  more: boolean;
  load: () => void;
}) {
  const { params: p, go, demo } = useContext(Context);
  const out = filter(items, p);
  if (
    !demo &&
    !items.length &&
    !more &&
    !p.view &&
    !p.city &&
    !p.cat &&
    !Object.keys(labels).some((k) => p[k])
  )
    return (
      <div className="empty">
        <h2>Пока нет опубликованных событий</h2>
        <p>Здесь появятся мероприятия после публикации.</p>
      </div>
    );
  const tags = Object.keys(labels).filter((k) => p[k]);
  const home = demo && !p.view && !p.cat && !tags.length && out.length > 0;
  const featured = [30, 0, 4, 2, 6]
    .map((n) => out.find((e) => e.id === "demo-" + n))
    .filter((e): e is Item => !!e);
  const all = () => go({ view: "all" }, true);
  return (
    <>
      {home && (
        <Hero
          key={p.city}
          items={featured.length ? featured : out.slice(0, 3)}
        />
      )}
      {p.view !== "fav" && <Quick />}
      {home ? (
        <>
          <Section
            title={
              "Популярное" +
              (p.city
                ? " в " +
                  (p.city === "Алматы"
                    ? p.city
                    : (
                        {
                          Астана: "Астане",
                          Караганда: "Караганде",
                          Шымкент: "Шымкенте",
                          Актобе: "Актобе",
                        } as Params
                      )[p.city])
                : "")
            }
            items={out.slice(0, 10)}
            action={all}
          />
          <Section
            title="Скоро в продаже"
            items={out.filter((e) => e.soon)}
            action={() => go({ soon: "1" })}
          />
          {[1, 2, 4, 3, 6, 5].map((n) => (
            <Section
              key={n}
              title={n === 2 ? "Кино сегодня" : cats[n]}
              items={filter(out, {
                cat: cats[n],
                ...(n === 2 ? { from: day(), to: day() } : {}),
              })}
              action={() => go({ cat: cats[n] })}
            />
          ))}
          <section>
            <h2>Выбор редакции</h2>
            <div className="picks">
              {out.slice(-3).map((e) => (
                <button
                  key={e.id}
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg,#111,transparent),url(" +
                      e.art +
                      ")",
                  }}
                  onClick={() => go({ event: e.id })}
                >
                  {e.title}
                </button>
              ))}
            </div>
          </section>
        </>
      ) : null}
      <section>
        <div className="row">
          <h2>{p.view === "fav" ? "Избранное" : p.cat || "Все мероприятия"}</h2>
          {!home && (
            <select
              aria-label="Сортировка"
              value={p.sort || ""}
              onChange={(e) => go({ sort: e.target.value })}
            >
              <option value="">
                {demo ? "По популярности" : "По умолчанию"}
              </option>
              {["По дате", "По цене", "По новизне"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
        </div>
        {(tags.length > 0 || p.cat) && (
          <div className="chips">
            {tags.map((k) => (
              <button key={k} onClick={() => go({ [k]: "" })}>
                {labels[k]}{" "}
                {["sale", "soon"].includes(k)
                  ? ""
                  : ["from", "to"].includes(k)
                    ? p[k].split("-").reverse().join(".")
                    : p[k]}{" "}
                <X />
              </button>
            ))}
            <button className="link" onClick={() => go({}, true)}>
              Сбросить всё
            </button>
          </div>
        )}
        {more && <p>Поиск и сортировка применены к загруженным событиям.</p>}
        {out.length ? (
          <Cards items={out} grid />
        ) : (
          <div className="empty">
            <h2>
              {p.view === "fav"
                ? "Здесь появятся сохранённые события"
                : "События не найдены"}
            </h2>
            <button
              className="soft"
              onClick={() =>
                p.view === "fav" || tags.length || p.cat
                  ? go({}, true)
                  : go({ city: "" }, true)
              }
            >
              {p.view === "fav"
                ? "На главную"
                : tags.length || p.cat
                  ? "Сбросить фильтры"
                  : "Все города"}
            </button>
          </div>
        )}
        {more && (
          <button className="soft more" onClick={load}>
            Загрузить ещё
          </button>
        )}
      </section>
    </>
  );
}
