import { useContext, useState } from "react";
import { MapPin, CalendarDays, Share2, Minus, Plus } from "lucide-react";
import { Art, Context, Modal, Save, Section } from "./ui";
import { cats, date, price, money, type Item } from "./model";
function Checkout({ e, close }: { e: Item; close: () => void }) {
  const [stage, set] = useState(0);
  const [count, qty] = useState(1);
  const [tariff, choose] = useState(0);
  const [session, time] = useState(0);
  const [buyer, save] = useState<string[]>([]);
  const rates = ["Входной билет", "Фан-зона", "VIP"];
  const cost = (tariff + 1) * (e.price || 0);
  const start = new Date(
    Date.parse(e.startsAt!) + session * 864e5,
  ).toISOString();
  return (
    <Modal
      title={["Выбор билетов", "Данные покупателя", "Проверка заказа"][stage]}
      close={close}
    >
      <p>Демо · Бронирование и оплата отключены</p>
      <h3>{e.title}</h3>
      <p>
        {e.city}, {e.venueName}
      </p>
      {!stage ? (
        <>
          <label>
            Сеанс
            <select value={session} onChange={(ev) => time(+ev.target.value)}>
              {[0, 1].map((i) => (
                <option key={i} value={i}>
                  {date(
                    new Date(Date.parse(e.startsAt!) + i * 864e5).toISOString(),
                  )}
                </option>
              ))}
            </select>
          </label>
          <label>
            Категория билета
            <select value={tariff} onChange={(ev) => choose(+ev.target.value)}>
              {rates.slice(0, e.cat === 1 && e.price ? 3 : 1).map((r, i) => (
                <option key={r} value={i}>
                  {r} · {money((e.price || 0) * (i + 1))}
                </option>
              ))}
            </select>
          </label>
          <div className="row">
            Количество{" "}
            <button
              className="soft"
              aria-label="Уменьшить"
              disabled={count === 1}
              onClick={() => qty(count - 1)}
            >
              <Minus />
            </button>
            {count}
            <button
              aria-label="Увеличить"
              className="soft"
              disabled={count === 8}
              onClick={() => qty(count + 1)}
            >
              <Plus />
            </button>
          </div>
        </>
      ) : (
        <p>
          {date(start)} · {rates[tariff]} × {count}
        </p>
      )}
      {stage === 1 ? (
        <form
          id="buyer"
          onSubmit={(ev) => {
            ev.preventDefault();
            save(Array.from(new FormData(ev.currentTarget).values(), String));
            set(2);
          }}
        >
          <p>
            Используйте вымышленные данные. Они останутся в окне до закрытия.
          </p>
          {["Имя", "Телефон", "Email"].map((s, i) => (
            <label key={s}>
              {s}
              <input
                type={["text", "tel", "email"][i]}
                name={s}
                defaultValue={buyer[i]}
                required
                pattern={
                  i === 1 ? "[+]?[0-9]{10,15}" : i === 0 ? ".*\\S.*" : undefined
                }
                placeholder={i === 1 ? "+77001234567" : ""}
              />
            </label>
          ))}
          <label>
            <input type="checkbox" required /> Согласен с условиями демонстрации
          </label>
        </form>
      ) : (
        stage === 2 && (
          <p>
            {buyer.join(" · ")}
            <br />
            Способ оплаты недоступен. Заказ не создан.
          </p>
        )
      )}
      <p>Сервисный сбор · 0 ₸</p>
      <h3>Итого · {money(count * cost)}</h3>
      <div className="row">
        {stage > 0 && <button onClick={() => set(stage - 1)}>Назад</button>}
        {stage === 1 ? (
          <button key="submit" className="primary" form="buyer">
            Проверить заказ
          </button>
        ) : (
          <button
            type="button"
            key="advance"
            className="primary"
            onClick={() => (stage ? close() : set(1))}
          >
            {stage ? "Завершить просмотр" : "Продолжить"}
          </button>
        )}
      </div>
    </Modal>
  );
}
export function Event({ e, items }: { e: Item; items: Item[] }) {
  const { go } = useContext(Context);
  const [show, buy] = useState(false);
  const [share, set] = useState("");
  const available = e.art && !e.soon;
  const button = (
    <div className="buy">
      <b>{price(e.price)}</b>
      <button
        className="primary"
        disabled={!available}
        onClick={() => buy(true)}
      >
        {available
          ? "Купить билет"
          : e.soon
            ? "Скоро в продаже"
            : e.status === "CANCELLED"
              ? "Отменено"
              : "Продажа недоступна"}
      </button>
    </div>
  );
  return (
    <>
      <div className="crumb">
        <button onClick={() => go({}, true)}>Главная</button> /{" "}
        <button onClick={() => go({ cat: cats[e.cat] }, true)}>
          {cats[e.cat]}
        </button>
      </div>
      <div className="detail">
        <div className="poster">
          <Art e={e} />
          <Save e={e} />
        </div>
        <div>
          <p>
            {cats[e.cat]} {e.age != null && " · " + e.age + "+"}
          </p>
          <h1>{e.title}</h1>
          <p>
            <CalendarDays /> {date(e.startsAt)}{" "}
            {e.durationMinutes && " · " + e.durationMinutes + " мин"}
          </p>
          <p>
            <MapPin /> {e.city}, {e.venueName}
          </p>
          <button
            className="soft"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.href);
                set("Ссылка скопирована");
              } catch {
                set(location.href);
              }
            }}
          >
            <Share2 />
            Поделиться
          </button>
          <p role="status">{share}</p>
          {e.description && (
            <>
              <h2>О событии</h2>
              <p>{e.description}</p>
            </>
          )}
        </div>
        <aside>
          <h3>Расписание</h3>
          <p>{date(e.startsAt)}</p>
          {available && <p>Деморежим · Без оплаты</p>}
          {button}
        </aside>
      </div>
      <Section
        title="Похожие мероприятия"
        items={items.filter((t) => t.id !== e.id && t.cat === e.cat)}
      />
      {show && <Checkout e={e} close={() => buy(false)} />}
    </>
  );
}
