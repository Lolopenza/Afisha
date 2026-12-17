import { languageNames, locale } from "./i18n";
import { useContext, useEffect, useState } from "react";
import {
  MapPin,
  ChevronDown,
  Search,
  Heart,
  Ticket,
  UserRound,
  House,
  LayoutGrid,
  Globe,
  MicVocal,
  Clapperboard,
  Drama,
  Mic,
  Trophy,
  Baby,
  PartyPopper,
} from "lucide-react";
import { Art, Context, Modal } from "./ui";
import { cats, filter, type Item } from "./model";
export function SearchBox({ items }: { items: Item[] }) {
  const { params, go, demo } = useContext(Context);
  const [value, set] = useState(params.q || "");
  const [query, debounce] = useState("");
  const [focus, show] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => debounce(value.trim()), 240);
    return () => clearTimeout(id);
  }, [value]);
  const results = filter(items, { q: query }).slice(0, 5);
  return (
    <form
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        show(false);
        go({ q: value.trim(), view: "all" }, true);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") show(false);
      }}
    >
      <Search />
      <input
        type="search"
        aria-label="Поиск"
        value={value}
        placeholder={
          demo ? "События, артисты и площадки" : "События и площадки"
        }
        onFocus={() => show(true)}
        onChange={(e) => {
          set(e.target.value);
          show(true);
        }}
      />
      {focus && query && (
        <div className="results">
          {results.map((e) => (
            <button
              type="button"
              key={e.id}
              onClick={() => {
                show(false);
                go({ event: e.id });
              }}
            >
              <Art e={e} />
              <span>
                {e.title}
                <small>{e.venueName}</small>
              </span>
            </button>
          ))}
          <button className="link">
            {results.length ? "Все результаты" : "Искать в каталоге"}
          </button>
        </div>
      )}
    </form>
  );
}
const icons = [
  LayoutGrid,
  MicVocal,
  Clapperboard,
  Drama,
  Mic,
  Trophy,
  Baby,
  PartyPopper,
];
export function Header({ items }: { items: Item[] }) {
  const { params, go, open, demo, options, loadOptions } = useContext(Context);
  const city = (
    <button className="city" onClick={() => open("Город")}>
      <MapPin />
      {params.city || "Казахстан"}
      <ChevronDown />
    </button>
  );
  return (
    <header>
      <div className="top">
        <button className="logo" onClick={() => go({}, true)}>
          <img alt="" src="/icon.svg" />
          afisha
        </button>
        {(options.cities.length > 0 || params.city || loadOptions) && city}
        <div className="desktop grow">
          <SearchBox key={params.q} items={items} />
        </div>
        <button className="lang" onClick={() => open("Язык")}>
          <Globe />
          RU
          <ChevronDown />
        </button>
        <button
          className="desktop"
          aria-label="Избранное"
          onClick={() => go({ view: "fav" }, true)}
        >
          <Heart />
        </button>
        {demo && (
          <>
            <button className="desktop" onClick={() => open("Мои билеты")}>
              <Ticket />
              Мои билеты
            </button>
            <button className="soft desktop" onClick={() => open("Вход")}>
              <UserRound />
              Войти
            </button>
          </>
        )}
        <button
          className="mobile"
          aria-label="Найти"
          onClick={() => open("Поиск")}
        >
          <Search />
        </button>
      </div>
      {options.categories.length > 1 && (
        <>
          <nav>
            {options.categories
              .filter((c) => cats.indexOf(c) < 8)
              .map((c) => {
                const i = cats.indexOf(c),
                  Icon = icons[i];
                return (
                  <button
                    key={c}
                    className={(params.cat || cats[0]) === c ? "active" : ""}
                    onClick={() => go(i ? { cat: c } : {}, true)}
                  >
                    <Icon />
                    {c}
                  </button>
                );
              })}
            {options.categories.some((c) => cats.indexOf(c) >= 8) && (
              <>
                <button
                  onClick={() => open("Ещё")}
                  className={cats.indexOf(params.cat) >= 8 ? "active" : ""}
                >
                  Ещё
                  <ChevronDown />
                </button>
              </>
            )}{" "}
          </nav>
        </>
      )}
      <div className="bottom">
        <button onClick={() => go({}, true)}>
          <House />
          Главная
        </button>
        <button onClick={() => open("Поиск")}>
          <Search />
          Поиск
        </button>
        <button onClick={() => go({ view: "fav" }, true)}>
          <Heart />
          Избранное
        </button>
        {demo && (
          <>
            <button onClick={() => open("Мои билеты")}>
              <Ticket />
              Билеты
            </button>
            <button onClick={() => open("Вход")}>
              <UserRound />
              Профиль
            </button>
          </>
        )}{" "}
      </div>
    </header>
  );
}
export function Menu({ name, items }: { name: string; items: Item[] }) {
  const { go, open, options, loadOptions } = useContext(Context);
  const copy: Record<string, string> = {
    Вход: "Вход и регистрация пока недоступны. Избранное хранится в этом браузере.",
    "Мои билеты": "Для просмотра билетов нужен аккаунт. Вход пока недоступен.",
    Помощь:
      "Выберите город и дату, откройте событие или сохраните его сердечком. Онлайн-продажи пока недоступны.",
    Организаторам: "Публикация событий через личный кабинет пока недоступна.",
    "О компании":
      "Afisha — каталог концертов, спектаклей и других событий Казахстана.",
    "Возврат билетов":
      "Обратитесь к продавцу, указанному в подтверждении заказа. Через Afisha возврат пока недоступен.",
  };
  return (
    <Modal title={name} close={() => open("")}>
      {name === "Поиск" ? (
        <SearchBox items={items} />
      ) : name === "Город" ? (
        <>
          <div className="choices">
            {[...options.cities, "Весь Казахстан"].map((c) => (
              <button
                key={c}
                onClick={() =>
                  go({ city: c === "Весь Казахстан" ? "" : c }, true)
                }
              >
                {c}
              </button>
            ))}
          </div>
          {loadOptions && (
            <button className="soft" onClick={loadOptions}>
              Загрузить ещё события
            </button>
          )}
        </>
      ) : name === "Ещё" ? (
        <div className="choices">
          {options.categories
            .filter((c) => cats.indexOf(c) >= 8)
            .map((cat) => (
              <button key={cat} onClick={() => go({ cat }, true)}>
                {cat}
              </button>
            ))}
          <button onClick={() => go({ view: "all" }, true)}>
            Все мероприятия
          </button>
        </div>
      ) : name === "Язык" ? (
        <div className="choices">
          {Object.entries(languageNames).map(([code, text]) => (
            <button
              key={code}
              disabled={code !== locale}
              onClick={() => open("")}
            >
              {text} {code === locale ? "✓" : "· скоро"}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p>{copy[name] || "Информация пока не опубликована."}</p>
        </>
      )}
    </Modal>
  );
}
