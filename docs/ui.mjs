import { completed, findings, init, journey, scenarios, times, transition } from "./model.mjs";

const root = document.querySelector("#view");
const edition = { before: "Исходная", after: "Исправленная", compare: "Рядом" };
let scenario = "book";
let view = "compare";
let severity = "all";
let state = pair();
function pair() { return { before: init(scenario), after: init(scenario) }; }
const icons = {
  calendar:'<path d="M5 5h14v14H5zM5 9h14M8 3v4m8-4v4m-7 6h2m2 0h2"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  wrench:'<path d="M21 5a5 5 0 0 1-6 7L7 20a2 2 0 0 1-3-3l8-8a5 5 0 0 1 7-6l-3 3 2 2z"/>',
  clock:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  pin:'<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 0 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  check:'<path d="m5 12 4 4 9-9"/>',
  reset:'<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/>',
};
const icon = (id, size = 21) => `<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg>`;
const textButton = (label, action, css = "button", opts = "") => `<button type="button" class="${css}" ${opts} data-action="${action}">${label}</button>`;
const back = fixed => textButton(fixed ? "← На главную" : "‹ Назад", "back", "small-btn");
const workshop = "Лесная, 14 · вход со двора";
const date = "21 декабря 2026";
const panels = ["before", "after"];

function appHTML(name) {
  const s = state[name];
  const fixed = name === "after";
  const type = fixed ? "after" : "before";
  const head = fixed
    ? `<div class="app-brand"><span class="app-icon">${icon("wrench", 19)}</span><div><b>Маяк</b><small>Сервисная мастерская</small></div></div><span class="app-label">ЛИЧНЫЙ КАБИНЕТ</span>`
    : '<div class="app-brand legacy-brand"><span class="app-icon">М</span><div><b>МАЯК / SVC</b><small>Панель клиента</small></div></div><span class="app-label">ID 204</span>';
  let body = "";
  switch (s.step) {
    case "home":
      body = fixed ? `
        <p class="app-over">Самостоятельная запись</p><h3 tabindex="-1" data-focus>Запись в мастерскую</h3>
        ${s.appointment ? `
          <article class="inner-card visit-card"><div class="date-icon">${icon("calendar")}</div><div><span class="kicker">Ваш визит</span><h4>21 декабря · ${s.appointment}</h4><p>Диагностика ноутбука</p><p class="low">${workshop}</p></div></article>
          ${textButton('Перенести визит ' + icon("arrow", 18), "begin", "button primary")}
          ${textButton("Мои записи", "records", "small-btn")}`
          : `<p>Выберите удобное время для диагностики ноутбука. Визит занимает около 30 минут.</p>
             <div class="inner-card service-card"><div class="date-icon">${icon("wrench")}</div><div><span class="kicker">Услуга</span><h4>Диагностика ноутбука</h4><p class="low">${workshop}</p></div></div>
             ${textButton('Записаться на ремонт ' + icon("arrow", 18), "begin", "button primary")}`}
      ` : `
        <p class="app-over">Кабинет</p><h3 tabindex="-1" data-focus>Панель клиента</h3>
        <p>Выберите раздел системы.</p>
        <ul class="legacy-nav">
          <li>${s.appointment ? '<span class="legacy-row dim">Операции <span>—</span></span>' : textButton("Операции <span>›</span>", "begin", "legacy-row")}</li>
          ${s.appointment ? `<li>${textButton("Журнал <span>›</span>", "records", "legacy-row")}</li>` : '<li><span class="legacy-row dim">Журнал <span>—</span></span></li>'}
        </ul>
        <p class="footnote">M-204 · SVC 2.4</p>
      `;
      break;
    case "pick": {
      const moved = Boolean(s.appointment);
      const confirmation = moved ? "Подтвердить перенос" : "Записаться на ремонт";
      const errorText = s.error === "busy" ? "Время 11:30 уже занято. Выберите другой слот: ближайшее свободное время — 14:00." : "Сначала выберите время визита.";
      const error = !s.error ? "" : fixed
        ? `<p role="alert" tabindex="-1" data-error class="warning">${errorText}</p>`
        : `<p class="warning legacy-warning">${s.error === "busy" ? "Ошибка 409" : "Ошибка 400"}</p>`;
      body = `${back(fixed)}<h3 tabindex="-1" data-focus>${fixed ? (moved ? "Перенос визита" : "Выберите время визита") : "Операция M-204"}</h3>
        <p>${fixed ? date + " · Диагностика ноутбука" : "21.12 · D-01"}</p>
        <div class="time-grid" role="group" aria-label="${fixed ? "Выберите время визита" : "Параметр"}">
        ${times.map(time => {
          const unavailable = (s.kind === "move" && time === s.appointment) || (s.kind === "recover" && time === "11:30" && s.conflictSeen);
          const display = fixed ? time : time.replace(":","");
          return `<button type="button" class="time" data-action="select" data-time="${time}" aria-pressed="${s.time === time}" ${unavailable ? "disabled" : ""}>${display}${unavailable && fixed ? `<small>${s.conflictSeen ? "Занято" : "Текущий"}</small>` : ""}</button>`;
        }).join("")}</div>
        ${error}
        ${textButton(fixed ? confirmation + " " + icon("arrow", 18) : "Применить", "confirm", "button primary")}
        ${fixed ? '<p class="footnote">Демо: номер телефона вводить не нужно.</p>' : ''}
      `;
      break;
    }
    case "receipt":
      body = fixed ? `
        <div class="receipt-mark">${icon("check",28)}</div>
        <section role="status"><h3 tabindex="-1" data-focus>${s.kind === "move" ? "Визит перенесён" : "Запись подтверждена"}</h3>
        <p class="receipt-time">${date} в <strong>${s.appointment}</strong></p><p>Диагностика ноутбука · ${workshop}</p></section>
        ${textButton('Открыть мои записи ' + icon("arrow", 18), "records", "button primary")}
        ${back(true)}
      ` : `
        <h3 tabindex="-1" data-focus>Выполнено</h3><p>Код операции: M-204</p>
        ${textButton("Журнал", "records", "button primary")}${back(false)}
      `;
      break;
    case "records":
      body = `${back(fixed)}
        <h3 tabindex="-1" data-focus>${fixed ? "Мои записи" : "Журнал"}</h3>
        ${fixed ? `<div class="inner-card visit-card"><div class="date-icon">${icon("calendar")}</div><div><span class="kicker">Запланировано</span><h4>21 декабря · ${s.appointment}</h4><p>Диагностика ноутбука</p><p class="low">${workshop}</p></div></div>` : `<p class="legacy-record">M-204 · 21.12 / ${s.appointment} · D-01</p>`}
        ${textButton(fixed ? "Перенести визит" : "Изменить", "modify", "button primary")}
      `;
      break;
    default:
      throw new Error("Unexpected demo state");
  }
  return `<section class="device ${type}" aria-labelledby="edition-${name}" data-panel="${name}">
      <header class="device-top"><div><span class="edition-badge">${fixed ? "B" : "A"}</span><strong id="edition-${name}">${edition[name]}</strong></div><span>${fixed ? "После правок" : "До аудита"}</span></header>
      <div class="app-shell"><div class="app-head">${head}</div><div class="app-body">${body}</div></div>
      <div class="device-bottom"><span>Действий <b>${s.actions}</b></span><span class="${completed(s) ? "done" : ""}">${completed(s) ? "✓ Сценарий пройден" : "Сценарий открыт"}</span></div>
    </section>`;
}
const scenariosHTML = () => `<div class="scenario-list" role="group" aria-label="Сценарий">${Object.entries(scenarios).map(([id,s]) => `<button type="button" data-scenario="${id}" aria-pressed="${id === scenario}"><span>${s.number}</span>${s.title}</button>`).join("")}</div>`;
const modes = () => `<div class="modes" role="group" aria-label="Режим сравнения">${["before","after","compare"].map(m => `<button type="button" data-mode="${m}" aria-pressed="${m === view}">${edition[m]}</button>`).join("")}</div>`;
function demo() {
  return `<section class="lab" aria-labelledby="section-heading">
    <div class="session-head"><div><p class="eyebrow">Рабочий стенд</p><h2 id="section-heading" tabindex="-1">Выберите сценарий</h2></div>
    <button class="reset-button" type="button" data-reset>${icon("reset",17)} Сбросить демо</button></div>
    ${scenariosHTML()}
    <div class="lab-bar"><p id="scenario-goal">${scenarios[scenario].goal}</p>${modes()}</div>
    <div class="devices devices-${view}">${(view === "compare" ? panels : [view]).map(appHTML).join("")}</div>
    <p class="caption"><strong>Как читать:</strong> версии независимы. Счётчик фиксирует нажатия в самой мастерской, не время и не конверсию. Переключение сценария обнуляет обе версии.</p>
  </section>`;
}
function mapPage() {
  return `<section class="lab" aria-labelledby="section-heading">
    <div class="session-head"><div><p class="eyebrow">Маршрут клиента</p><h2 id="section-heading" tabindex="-1">Карта сценариев</h2></div><a class="reset-button" href="#demo">Открыть демо ${icon("arrow", 17)}</a></div>
    ${scenariosHTML()}<p class="journey-goal">${scenarios[scenario].goal}</p>
    <ol class="journey">${journey[scenario].map((j,i) => `<li><span class="stage-num">0${i + 1}</span><div><h3>${j.stage}</h3><div class="route"><p><b>До</b>${j.before}</p><p><b>После</b>${j.after}</p></div><a class="finding-link" href="#audit-${j.id}">${j.id} · Связанное замечание</a></div></li>`).join("")}</ol>
    <p class="caption">Карта описывает экранные сценарии экспертной проверки. Пользовательские интервью и полевые замеры не проводились.</p>
  </section>`;
}
const labels = { 1: "Высокий", 2: "Средний", 3: "Низкий" };
function auditPage() {
  const visible = findings.filter(f => severity === "all" || f.priority === Number(severity));
  return `<section class="lab" aria-labelledby="section-heading">
    <div class="session-head"><div><p class="eyebrow">Реестр замечаний</p><h2 id="section-heading" tabindex="-1">Экспертный аудит</h2></div><a class="reset-button" href="evidence/appux-audit.pdf" download>Отчёт PDF ↓</a></div>
    <p class="journey-goal">Высокий — задача теряется или прерывается. Средний — растёт неопределённость. Низкий — лишние действия без потери результата.</p>
    <div class="scenario-list filter" role="group" aria-label="Приоритет">${[["all","Все"],...Object.entries(labels)].map(([id,label]) => `<button type="button" aria-pressed="${id === severity}" data-severity="${id}">${label} <span>${id === "all" ? findings.length : findings.filter(f => f.priority === Number(id)).length}</span></button>`).join("")}</div>
    <div class="findings">${visible.map(f => `<details id="${f.id}">
      <summary><span class="priority p${f.priority}">P${f.priority}</span><span><b>${f.title}</b><small>${f.id} · ${f.area}</small></span><span class="plus">+</span></summary>
      <div class="finding-body"><p><b>Эвристика:</b> ${f.heuristic}.</p><div class="route"><p><b>Наблюдение</b>${f.before}</p><p><b>Рекомендация</b>${f.after}</p></div><p><b>Как проверить:</b> ${f.test}</p><div class="finding-actions"><a class="finding-link" href="${f.proof}">Скриншот</a><button type="button" class="link-button" data-try="${f.journey}">Повторить сценарий →</button></div></div>
    </details>`).join("")}</div>
  </section>`;
}
function page() {
  return location.hash.startsWith("#audit") ? "audit" : location.hash === "#journey" ? "journey" : "demo";
}
function focus(where) { root.querySelector(where)?.focus({ preventScroll: true }); }
function render(focusTarget) {
  const p = page();
  document.querySelectorAll("[data-page]").forEach(link => {
    if (link.dataset.page === p) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
  const match = p === "audit" ? location.hash.match(/^#audit-(UX-0[1-7])$/) : null;
  if (match) severity = "all";
  root.innerHTML = p === "audit" ? auditPage() : p === "journey" ? mapPage() : demo();
  if (match) {
    const item = document.getElementById(match[1]);
    if (item) { item.open = true; item.scrollIntoView({block:"center"}); item.querySelector("summary").focus({preventScroll:true}); }
  } else if (focusTarget) focus(focusTarget);
}
root.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.scenario) {
    if (button.dataset.scenario !== scenario) { scenario = button.dataset.scenario; state = pair(); }
    render(`[data-scenario="${scenario}"]`);
  } else if (button.dataset.mode) {
    view = button.dataset.mode;
    render(`[data-mode="${view}"]`);
  } else if (Object.hasOwn(button.dataset,"reset")) {
    state = pair();
    render("[data-reset]");
  } else if (button.dataset.severity) {
    severity = button.dataset.severity;
    if (location.hash.startsWith("#audit-")) history.replaceState(null,"","#audit");
    render(`[data-severity="${severity}"]`);
  } else if (button.dataset.try) {
    scenario = button.dataset.try;
    state = pair();
    location.hash = "demo";
  } else if (button.dataset.action) {
    const panel = button.closest("[data-panel]");
    const name = panel.dataset.panel;
    const previous = state[name];
    const changed = transition(previous,{type:button.dataset.action,time:button.dataset.time});
    if (changed === previous) return;
    state[name] = changed;
    const css = `[data-panel="${name}"]`;
    const oldAction = `[data-action="${button.dataset.action}"]${button.dataset.time ? `[data-time="${button.dataset.time}"]` : ""}`;
    panel.outerHTML = appHTML(name);
    if (name === "after" && changed.error) focus(`${css} [data-error]`);
    else if (previous.step !== changed.step) focus(`${css} [data-focus]`);
    else focus(`${css} ${oldAction}`);
  }
});
window.addEventListener("hashchange", () => render("#section-heading"));
render();
