import { it, expect } from "vitest";
import { directory, filter, serverFilters, day } from "./model";
import { demo } from "./demo";
import { toUiError } from "../api/problem";
it("различает границы дня в Алматы", () =>
  expect(day(0, Date.parse("2026-01-01T19:00Z"))).toBe("2026-01-02"));
it("не отправляет неизвестные параметры", () =>
  expect(
    serverFilters({ cat: "Спорт", max: "100", from: "2026-05-01" }),
  ).toEqual({ category: "SPORT", from: "2026-05-01T00:00:00+05:00" }));
it("выбирает бесплатные события", () =>
  expect(filter(demo, { max: "0", q: "микрОфОн" }).map((e) => e.title)).toEqual(
    ["Открытый микрофон"],
  ));
it("изолирует демоданные", () =>
  expect(new Set(demo.map((e) => e.art)).size).toBe(31));
it("скрывает детали сервера", () =>
  expect(toUiError({ detail: "internal" }, 500).message).not.toContain(
    "internal",
  ));
it("не подставляет города и категории при пустой выдаче", () => {
  expect(directory([], "")).toEqual({
    cities: [],
    categories: ["Все события"],
    venues: [],
  });
});
it("оставляет города доступными и ограничивает категории выбранным городом", () => {
  const result = directory(
    [
      { id: "a", city: "Тараз", cat: 5, venueName: "Стадион" },
      { id: "b", city: "Тараз", cat: 5 },
      { id: "c", city: "Семей", cat: 3 },
    ],
    "Тараз",
  );
  expect(result).toEqual({
    cities: ["Тараз", "Семей"],
    categories: ["Все события", "Спорт"],
    venues: ["Стадион"],
  });
});
