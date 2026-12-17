export const scenarios = {
  book: { title: "Новая запись", goal: "Запишитесь на диагностику ноутбука на 21 декабря в 11:30.", target: "11:30", number: "01" },
  move: { title: "Перенос визита", goal: "Перенесите запись с 09:00 на 14:00 и найдите новое время в журнале.", target: "14:00", number: "02" },
  recover: { title: "Слот уже занят", goal: "Выберите 11:30, получите ошибку и запишитесь на 14:00.", target: "14:00", number: "03" }
};
export const times = ["09:00", "11:30", "14:00"];
export function init(kind) {
  if (!Object.hasOwn(scenarios, kind)) throw new TypeError("Unknown scenario");
  return { kind, step: "home", time: "", appointment: kind === "move" ? "09:00" : "", error: "", actions: 0, conflictSeen: false, verified: false };
}
export function transition(state, event) {
  if (!event || typeof event !== "object") return state;
  function next(data) { return { ...state, actions: state.actions + 1, ...data }; }
  switch (event.type) {
    case "begin":
      if (state.step !== "home") return state;
      return next({step: "pick", time: "", error: ""});
    case "select":
      if (state.step !== "pick" || !times.includes(event.time) || (state.kind === "move" && event.time === state.appointment)) return state;
      if (state.kind === "recover" && event.time === "11:30" && state.conflictSeen) return state;
      return next({ time: event.time, error: "" });
    case "confirm":
      if (state.step !== "pick") return state;
      if (!state.time) return next({ error: "empty" });
      if (state.kind === "recover" && state.time === "11:30") return next({ time: "", error: "busy", conflictSeen: true });
      return next({ step: "receipt", appointment: state.time, error: "", verified: false });
    case "records":
      if (!state.appointment || !["home", "receipt"].includes(state.step)) return state;
      return next({ step: "records", verified: state.step === "receipt" });
    case "back":
      if (!["pick", "records", "receipt"].includes(state.step)) return state;
      return next({step: "home", error: ""});
    case "modify":
      if (state.step !== "records") return state;
      return next({ step: "pick", time: "", error: "" });
    default:
      return state;
  }
}
export function completed(state) {
  return state.appointment === scenarios[state.kind].target
    && (state.kind !== "move" || state.verified)
    && (state.kind !== "recover" || state.conflictSeen);
}
export const findings = [
  { id: "UX-01", priority: 1, title: "«Операции» не обещают запись", area: "Навигация", heuristic: "Соответствие реальному миру", before: "На старте запись спрятана под «Операциями». Название ничего не говорит о результате.", after: "Назвать действие «Записаться на ремонт» и вывести его на главный экран.", test: "Быстрый путь: экран записи открывается первой кнопкой. Название доступно по роли.", journey: "book", proof: "evidence/book-comparison.png" },
  { id: "UX-02", priority: 2, title: "Запись выглядит как код операции", area: "Обратная связь", heuristic: "Видимость статуса системы", before: "Успех обозначен «Выполнено» и кодом без даты, выбранного времени и места.", after: "Показать подтверждение, время, вид услуги и адрес в одном экранном блоке.", test: "На подтверждении видны «11:30» и дата 21 декабря; текст доступен как live status.", journey: "book", proof: "evidence/booking-receipt.png" },
  { id: "UX-03", priority: 1, title: "Перенос спрятан в журнале", area: "Поиск действия", heuristic: "Распознавание вместо запоминания", before: "Нужно найти «Журнал» и догадаться, что «Изменить» означает перенос времени.", after: "Вынести «Перенести визит» на карточку активной записи и сохранить путь через журнал.", test: "Подтверждённое новое время видно и в карточке, и в журнале.", journey: "move", proof: "evidence/move-comparison.png" },
  { id: "UX-04", priority: 1, title: "Ошибка не объясняет выход", area: "Восстановление", heuristic: "Распознавание и исправление ошибок", before: "«Ошибка 409» не объясняет, сохранилось ли время и что делать дальше.", after: "Объяснить, что время занято, заблокировать его и предложить ближайший свободный слот.", test: "После конфликта выбор 14:00 завершает запись; 11:30 больше недоступно.", journey: "recover", proof: "evidence/recover-comparison.png" },
  { id: "UX-05", priority: 2, title: "Фокус не сообщает о результате", area: "Клавиатура и AT", heuristic: "Видимость статуса; WCAG 4.1.3", before: "Техническая ошибка не объявляется как сообщение, и ввод продолжается без подсказки.", after: "Оставить динамическую ошибку в aria-live; установить фокус на неё и дать понятное сообщение.", test: "В улучшенной версии при ошибке фокус на сообщении с ролью alert; сценарий можно пройти клавиатурой.", journey: "recover", proof: "evidence/recover-comparison.png" },
  { id: "UX-06", priority: 2, title: "Время выглядит неоднозначно", area: "Доступность", heuristic: "Согласованность; WCAG 3.3.2", before: "Слоты обозначены цифрами без разделителя и без полного описания назначения.", after: "Использовать привычный формат 11:30 и подписать группу кнопок «Выберите время визита».", test: "Слот выбирается по нормальному времени; выбранное состояние объявляется через aria-pressed.", journey: "move", proof: "evidence/move-comparison.png" },
  { id: "UX-07", priority: 3, title: "Активная запись скрыта при входе", area: "Состояние", heuristic: "Узнавание вместо запоминания", before: "Главный экран не помогает найти ближайший визит: всё находится в журнале.", after: "Вернуть дату, время, адрес и действие в карточку «Ваш визит».", test: "В сценарии переноса время 09:00 видно без дополнительных нажатий.", journey: "move", proof: "evidence/move-comparison.png" }
];
export const journey = {
  book: [{ stage:"Найти запись",before:"Операции",after:"Записаться на ремонт",id:"UX-01"},{stage:"Выбрать время",before:"Коды 0900, 1130, 1400",after:"Дата и слоты в формате ЧЧ:ММ",id:"UX-06"},{stage:"Понять результат",before:"Выполнено · M-204",after:"Запись подтверждена: дата, время и адрес",id:"UX-02"}],
  move: [{ stage:"Найти визит",before:"Открыть «Журнал»",after:"Визит виден на главной",id:"UX-07"},{stage:"Изменить",before:"Изменить → 1400 → Применить",after:"Перенести визит → 14:00 → Подтвердить перенос",id:"UX-03"},{stage:"Проверить время",before:"Журнал → строка M-204",after:"Открыть мои записи → карточка визита",id:"UX-02"}],
  recover: [{ stage:"Получить отказ",before:"Ошибка 409",after:"Время 11:30 уже занято",id:"UX-04"},{stage:"Восстановить выбор",before:"Найти другое время без подсказки",after:"Сообщение имеет роль alert; 14:00 предложено явно",id:"UX-05"},{stage:"Подтвердить",before:"Применить → Выполнено",after:"Записаться на ремонт → Запись подтверждена",id:"UX-02"}]
};
