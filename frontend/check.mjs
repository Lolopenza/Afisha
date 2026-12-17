import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, existsSync } from "node:fs";
const legacy =
  process.env.HOME +
  "/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell";
let b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync(legacy)
      ? legacy
      : undefined),
});
mkdirSync("screenshots", { recursive: true });
process.env.VITE_DEMO = "manual";
import { createServer } from "vite";
const server = await createServer({ server: { port: 5182, strictPort: true } });
await server.listen();
const p = await b.newPage();
p.setDefaultTimeout(4000);
p.on("pageerror", console.error);
try {
  await p.goto("http://localhost:5182/?source=demo");
  await p.waitForSelector(".hero");
  for (const width of [1440, 390, 360, 430, 768, 1024, 1280, 1920]) {
    await p.setViewportSize({ width, height: width > 700 ? 950 : 844 });
    await p.waitForTimeout(180);
    assert.equal(width, await p.evaluate(() => document.body.scrollWidth));
    await p.screenshot({ path: "screenshots/" + width + ".jpg", quality: 92 });
  }
  const click = async (s) =>
    p.getByRole("button", { name: s, exact: true }).first().click();
  for (const width of [1280, 390]) {
    await p.setViewportSize({ width, height: 850 });
    const shot = async (s) => {
      await p.waitForTimeout(170);
      await p.screenshot({ path: "screenshots/" + s + width + ".jpg" });
    };
    await click("Фильтры");
    await shot("filters");
    await click("Закрыть");
    await click("Сегодня");
    await shot("catalog");
    await click("Сбросить всё");
    await p.locator(".live button").click();
    await shot("event");
    await click("Купить билет");
    await shot("tickets");
    await click("Увеличить");
    await click("Продолжить");
    await shot("buyer");
    assert.equal(await p.locator("input:invalid:focus").count(), 0);
    await p.getByLabel("Имя").fill("Тест");
    await p.getByLabel("Телефон").fill("+77001234567");
    await p.getByLabel("Email").fill("test@example.com");
    await p.getByRole("checkbox").check();
    await click("Проверить заказ");
    await shot("review");
    await click("Завершить просмотр");
    await p.locator(".logo").click();
  }
  await p.setViewportSize({ width: 1280, height: 820 });
  await click("Алматы");
  await click("Астана");
  await p.getByText("Популярное в Астане").waitFor();
  await click("Астана");
  await click("Алматы");
  await click("Вперёд");
  await p.waitForTimeout(700);
  await p.screenshot({ path: "screenshots/second.jpg" });
  await click("Назад");
  await p.locator(".desktop input").fill("дюн");
  await p.locator(".results button").first().click();
  await p.locator(".detail").getByText("Дюна").waitFor();
  await p.locator(".detail .save").click();
  await click("Избранное");
  await p.reload();
  await p.locator(".grid .card").waitFor();
  assert.equal(await p.locator(".grid .card").count(), 1);
  await click("Войти");
  await click("Закрыть");
  await click("Мои билеты");
  await click("Закрыть");
  await p.route("**/api/events?*", (r) =>
    r.fulfill({ status: 500, json: { detail: "hidden" } }),
  );
  await p.goto("http://localhost:5182/");
  await p.getByText("Сервис временно недоступен").waitFor();
  await p.unrouteAll();
  await click("Повторить");
  await p
    .locator(".empty:not([role=alert]) h2,.grid article")
    .first()
    .waitFor();
  console.log(
    "API:",
    await p
      .locator("main")
      .innerText()
      .then((v) => v.slice(0, 100)),
  );
  assert.equal(await p.locator(".hero").count(), 0);
  await p.locator(".source button").click();
  await p.locator(".hero").waitFor();
  await p.locator(".source button").click();
  await p.getByText("События из API").waitFor();
  assert.equal(await p.locator(".hero").count(), 0);
  await p.screenshot({ path: "screenshots/api.jpg" });
} finally {
  await b.close();
  await server.close();
}
