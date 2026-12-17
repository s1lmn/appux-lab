import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
const evidence = Boolean(process.env.APPUX_CAPTURE);
const after = page => page.locator('[data-panel="after"]');
const before = page => page.locator('[data-panel="before"]');
const shot = async (target,name) => {
  if (!evidence) return;
  await mkdir("docs/evidence",{recursive:true});
  await target.screenshot({path:`docs/evidence/${name}.png`,animations:"disabled", ...(typeof target.viewportSize === "function" ? {fullPage:true} : {})});
};
test("compare before/after new booking, independent state and explicit result", async ({page}) => {
  await page.setViewportSize({width:1280,height:940});
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"Запись без догадок."})).toBeVisible();
  await shot(page,"appux-desktop");
  await before(page).getByRole("button",{name:"Операции"}).click();
  await after(page).getByRole("button",{name:"Записаться на ремонт"}).click();
  await shot(page.locator(".devices"),"book-comparison");
  await after(page).getByRole("button",{name:"11:30",exact:true}).click();
  await after(page).getByRole("button",{name:"Записаться на ремонт"}).click();
  await expect(after(page).getByRole("status")).toContainText("21 декабря 2026 в 11:30");
  await expect(after(page).getByRole("heading",{name:"Запись подтверждена"})).toBeFocused();
  await expect(before(page)).toContainText("Действий 1");
  await expect(after(page)).toContainText("Действий 3");
  await shot(after(page),"booking-receipt");
  await before(page).getByRole("button",{name:"1130",exact:true}).click();
  await before(page).getByRole("button",{name:"Применить"}).click();
  await expect(before(page).getByRole("heading",{name:"Выполнено"})).toBeVisible();
  await expect(before(page)).toContainText("Действий 3");
  await expect(before(page)).not.toContainText("11:30");
});
test("move fixture: confirmation and records, 5 to 4 actions", async ({page}) => {
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/");
  await page.getByRole("button",{name:/Перенос визита/}).click();
  await expect(after(page)).toContainText("21 декабря · 09:00");
  await shot(page.locator(".devices"),"move-comparison");
  await before(page).getByRole("button",{name:"Журнал"}).click();
  await before(page).getByRole("button",{name:"Изменить"}).click();
  await before(page).getByRole("button",{name:"1400",exact:true}).click();
  await before(page).getByRole("button",{name:"Применить"}).click();
  await before(page).getByRole("button",{name:"Журнал"}).click();
  await expect(before(page)).toContainText("Действий 5");
  await expect(before(page)).toContainText("Сценарий пройден");
  await expect(before(page)).toContainText("14:00");
  await after(page).getByRole("button",{name:"Перенести визит"}).click();
  await expect(after(page).getByRole("button",{name:"09:00 Текущий"})).toBeDisabled();
  await after(page).getByRole("button",{name:"14:00",exact:true}).click();
  await after(page).getByRole("button",{name:"Подтвердить перенос"}).click();
  await expect(after(page)).toContainText("Сценарий открыт");
  await after(page).getByRole("button",{name:"Открыть мои записи"}).click();
  await expect(after(page)).toContainText("21 декабря · 14:00");
  await expect(after(page)).toContainText("Действий 4");
  await expect(after(page)).toContainText("Сценарий пройден");
});
test("recover after conflict using keyboard, alert focus and unavailable slot", async ({page}) => {
  await page.setViewportSize({width:1280,height:900});
  await page.goto("/");
  await page.getByRole("button",{name:/Слот уже занят/}).click();
  await before(page).getByRole("button",{name:"Операции"}).click();
  await before(page).getByRole("button",{name:"1130",exact:true}).click();
  await before(page).getByRole("button",{name:"Применить"}).click();
  await expect(before(page)).toContainText("Ошибка 409");
  const begin = after(page).getByRole("button",{name:"Записаться на ремонт"});
  await begin.focus();
  await page.keyboard.press("Enter");
  await expect(after(page).getByRole("heading",{name:"Выберите время визита"})).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(after(page).getByRole("button",{name:"11:30",exact:true})).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const alert = after(page).getByRole("alert");
  await expect(alert).toContainText("Время 11:30 уже занято");
  await expect(alert).toBeFocused();
  await shot(page.locator(".devices"),"recover-comparison");
  await expect(after(page).getByRole("button",{name:"11:30 Занято"})).toBeDisabled();
  await expect(after(page)).not.toContainText("Сценарий пройден");
  await after(page).getByRole("button",{name:"14:00",exact:true}).click();
  await after(page).getByRole("button",{name:"Записаться на ремонт"}).click();
  await expect(after(page).getByRole("status")).toContainText("14:00");
  await expect(after(page)).toContainText("Действий 5");
  await expect(after(page)).toContainText("Сценарий пройден");
  await before(page).getByRole("button",{name:"1400",exact:true}).click();
  await before(page).getByRole("button",{name:"Применить"}).click();
  await expect(before(page)).toContainText("Действий 5");
  await expect(before(page)).toContainText("Сценарий пройден");
});
test("journey map links to an open finding, filter and try actions work", async ({page}) => {
  await page.goto("/");
  await page.getByRole("link",{name:/Карта сценариев/}).click();
  await page.getByRole("button",{name:/Перенос визита/}).click();
  await expect(page.getByRole("heading",{name:"Найти визит"})).toBeVisible();
  await shot(page.locator(".lab"),"journey-map");
  await page.getByRole("link",{name:/UX-07/}).click();
  await expect(page.locator("#UX-07")).toHaveJSProperty("open",true);
  if (process.env.APPUX_VERIFY_EVIDENCE) {
    const evidence = await page.locator(".findings details a.finding-link").evaluateAll(links => links.map(link => link.href));
    for (const url of new Set(evidence)) {
      const screenshot = await page.request.get(url);
      expect(screenshot.ok(), url).toBeTruthy();
      expect(screenshot.headers()["content-type"], url).toBe("image/png");
      expect((await screenshot.body()).subarray(0,8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]));
    }
    const pdf = await page.request.get("/evidence/appux-audit.pdf");
    expect(pdf.ok()).toBeTruthy();
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    expect((await pdf.body()).subarray(0,5).toString()).toBe("%PDF-");
  }
  await page.getByRole("button",{name:/^Высокий/}).click();
  await expect(page.locator(".findings details")).toHaveCount(3);
  await page.getByText("Ошибка не объясняет выход",{exact:true}).click();
  await page.getByRole("button",{name:"Повторить сценарий →"}).click();
  await expect(page.locator("#scenario-goal")).toContainText("получите ошибку");
});
for (const width of [320,375,768,1280]) {
  test(`viewport ${width}: no horizontal overflow, no script/network errors and reset works`, async ({page}) => {
    await page.setViewportSize({width,height:900});
    const faults = [], remote = [];
    page.on("pageerror", e => faults.push(e.message));
    page.on("console", m => { if (m.type() === "error") faults.push(m.text()); });
    page.on("request", r => { if (!r.url().startsWith(`http://127.0.0.1:` + (process.env.APPUX_TEST_PORT ?? "4273") + "/")) remote.push(r.url()); });
    await page.goto("/");
    await page.getByRole("button",{name:"Исправленная",exact:true}).click();
    await expect(before(page)).toHaveCount(0);
    if(width === 375) await shot(page,"appux-mobile");
    await after(page).getByRole("button",{name:"Записаться на ремонт"}).click();
    await after(page).getByRole("button",{name:"Записаться на ремонт"}).click();
    await expect(after(page).getByRole("alert")).toContainText("Сначала выберите");
    await expect(after(page)).toContainText("Действий 2");
    await page.getByRole("button",{name:"Сбросить демо"}).click();
    await expect(after(page)).toContainText("Действий 0");
    await expect(after(page).getByRole("heading",{name:"Запись в мастерскую"})).toBeVisible();
    await page.getByRole("button",{name:"Исходная",exact:true}).click();
    await expect(after(page)).toHaveCount(0);
    await page.getByRole("button",{name:"Рядом",exact:true}).click();
    for (const url of ["#demo","#journey","#audit"]) {
      await page.goto(url);
      await expect(page.getByRole("heading",{level:2})).toBeVisible();
      const bounds = await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
      expect(bounds[0]).toBeLessThanOrEqual(bounds[1]);
    }
    expect(faults).toEqual([]);
    expect(remote).toEqual([]);
    expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie])).toEqual([0,0,""]);
  });
}
test("fixed variant accessibility scans: home, slot selection, error and audit", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button",{name:"Исправленная",exact:true}).click();
  for (const stage of ["home","pick","error","audit"]) {
    if (stage === "pick" || stage === "error") await after(page).getByRole("button",{name:"Записаться на ремонт"}).click();
    if (stage === "audit") await page.getByRole("link",{name:/Аудит/}).click();
    const results = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    expect(results.violations,`axe in ${stage}`).toEqual([]);
  }
});
