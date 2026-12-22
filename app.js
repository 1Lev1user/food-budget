import { dateKey, dayRecord, setDayType, addEntry, removeEntry, dayTotals, portion, frequentItems, parseNumber,
  limitStatus, setTone, allFoods, saveFood, deleteFood, restoreFoods, updateEntry, mealItems, isCooked, mealAt, mealOf, periodStats,
  mealBudget, setsFor, excludedByName, isExcluded, weekSpend, WEEK_BUDGET, alternatives, swapSet } from "./logic.js";
import { SETS, SWAPS, SALADS, PLACES, EXCLUSIONS, DEFAULT_EXCLUDED } from "./sets.js";
import { load, save, exportText, parseImport } from "./store.js";
import { CATALOG } from "./catalog.js";
import { renderCatalog } from "./screens/catalog.js";
import { renderPlan } from "./screens/plan.js";
import { renderMorning } from "./screens/morning.js";
import { renderSuggestBlocks } from "./screens/suggest-block.js";
import { setPlanned } from "./shopping.js";
import { createTile } from "./tile.js";
import { calm, countTo, grow, growStroke, enter, leave, pulse, moveUnderline, slide, watchResume } from "./motion.js";
import { APP_VERSION } from "./version.js";

// Reading window.localStorage itself can throw when storage is blocked.
const storage = {
  getItem: (k) => window.localStorage.getItem(k),
  setItem: (k, v) => window.localStorage.setItem(k, v),
};
const MEAL_NAMES = { breakfast: "Завтрак", lunch: "Обед", dinner: "Ужин", snack: "Перекус" };
const ICONS = {
  breakfast: "M4 17h16M6 14a6 6 0 0 1 12 0M12 4v3M4 8l2 2M20 8l-2 2",
  lunch: "M4 11h16a8 8 0 0 1-16 0ZM9 4c-1 1.5 1 2.5 0 4M14 4c-1 1.5 1 2.5 0 4",
  dinner: "M19 14.5A8 8 0 0 1 9.500 5a8 8 0 1 0 9.500 9.500Z",
  snack: "M12 8c-4-3-8 0-7 5s4 7 7 6c3 1 6-1 7-6s-3-8-7-5ZM12 8c0-3 1-4 3-5",
};

const $ = (id) => document.getElementById(id);
const foods = () => allFoods(CATALOG, state);
const excluded = () => state.settings.excluded ?? DEFAULT_EXCLUDED;
// Weekly limits count a food whether it was eaten alone or in a set.
const limitFor = (item, key) => limitStatus(state, [...foods(), ...SETS], item, key);
const budgetFor = (id, key) => mealBudget(state, id, key, new Date().getHours());
const today = () => dateKey(new Date());
const weekBudget = () => state.settings.weekBudget ?? WEEK_BUDGET;
const money = (n) => `${n.toFixed(2).replace(".", ",").replace(",00", "")} €`;

let state;
let view = "today";
let meal = "lunch";
let source = "sets";
let place = "";
let saladOpen = false;
// Dishes swapped by hand, per set, until the app is reopened.
const swaps = {};
let periodDays = 7;
let activeItem = null;
let formTarget = null;
let undoId = null;
let toastTimer;
// True for the render after a screen opens: bars grow, numbers count up and rows enter once.
let opening = true;
// What Today showed last, so a changed value moves from the old one to the new one.
const shown = {};
let registration;
let doneMeals = new Set();
const tabLine = el("i");
tabLine.id = "tab-line";
tabLine.setAttribute("aria-hidden", "true");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text, onClick) {
  const node = el("button", className, text);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

function icon(path) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", path);
  svg.appendChild(p);
  return svg;
}

function formatDate(key, options = { weekday: "long", day: "numeric", month: "long" }) {
  return new Date(`${key}T00:00:00`).toLocaleDateString("ru-RU", options);
}

function commit(next) {
  state = next;
  const ok = save(storage, next);
  $("notice").hidden = ok;
  $("notice").textContent = ok ? "" : "Данные не сохраняются: память браузера недоступна или заполнена.";
}

function syncTab(animated) {
  const current = $("tabbar").querySelector("[aria-current]");
  if (current) moveUnderline(tabLine, current, animated);
}

const VIEW_ORDER = { today: 0, plan: 1, catalog: 2, morning: 3, stats: 4, meal: 5 };

function show(next) {
  if (next === view) {
    $(`view-${view}`).scrollTop = 0;
    return;
  }
  const prevOrder = VIEW_ORDER[view] ?? 0;
  const nextOrder = VIEW_ORDER[next] ?? 0;
  const change = () => {
    view = next;
    opening = true;
    for (const name of ["today", "plan", "catalog", "morning", "stats", "meal"]) $(`view-${name}`).hidden = name !== view;
    $("tabbar").hidden = view === "meal";
    for (const tab of $("tabbar").querySelectorAll("[data-view]")) {
      if (tab.dataset.view === view) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }
    render();
    syncTab(true);
    $(`view-${view}`).scrollTop = 0;
  };
  const direction = nextOrder < prevOrder ? "back" : "forward";
  if (document.startViewTransition && !calm.matches) {
    document.documentElement.dataset.direction = direction;
    document.startViewTransition(change);
  } else {
    change();
    slide($(`view-${view}`), direction);
  }
}

function render() {
  if (view === "today") renderToday();
  else if (view === "plan") {
    renderPlan($("view-plan"), {
      state,
      today: today(),
      excluded: excluded(),
      weekBudget: weekBudget(),
      formatDate,
      onCommit: (next) => {
        commit(next);
        render();
      },
      onOpenSwap: openSwapChoices,
      onToast: (text) => toast(text),
      opening,
      motion: { enter, pulse },
    });
  } else if (view === "morning") {
    renderMorning($("view-morning"), {
      state,
      today: today(),
      hour: new Date().getHours(),
      excluded: excluded(),
      formatDate,
      onCommit: (next) => {
        commit(next);
        render();
      },
      onOpenPlan: () => show("plan"),
      opening,
      motion: { enter, pulse },
    });
  } else if (view === "meal") renderMeal();
  else if (view === "catalog") {
    renderCatalog($("view-catalog"), {
      state,
      excluded: excluded(),
      limitFor: (item) => limitFor(item, today()),
      formatDate,
      onSelect: openPortion,
      onAddFood: () => openForm("Новое блюдо", { tags: [] }, {}),
      opening,
      motion: { enter },
    });
  } else renderStats();
  opening = false;
}

function fillList(blocks) {
  $("meal-list").replaceChildren(...blocks);
  if (opening) enter(blocks);
}

function renderToday() {
  const key = today();
  const totals = dayTotals(state, key);
  const rec = dayRecord(state, key);
  const left = Math.round(totals.leftKcal);

  $("today-label").textContent = formatDate(key);
  $("day-type").textContent = rec.type === "gym" ? "День зала" : "Обычный день";
  // Start point of a move: the old value if it changed, else empty on open, else no move.
  const startOf = (name, value, empty) => {
    const old = shown[name];
    shown[name] = value;
    return old !== undefined && old !== value ? old : opening ? empty : value;
  };
  const leftAbs = Math.abs(left);
  const leftProtein = Math.round(totals.leftProtein);
  countTo($("left-kcal"), leftAbs, startOf("kcal", leftAbs, 0));
  $("left-label").textContent = left < 0 ? "ккал перебор" : "ккал осталось";
  countTo($("left-protein"), leftProtein, startOf("protein", leftProtein, 0));
  $("protein-goal").textContent = totals.leftProtein === 0 ? "норма набрана" : `цель ${rec.proteinTarget} г`;
  $("eaten-kcal").textContent = `съедено ${Math.round(totals.eatenKcal)}`;
  $("limit-kcal").textContent = `лимит ${rec.limit}`;
  const ringOffset = 100 - Math.min(100, (totals.eatenKcal / rec.limit) * 100);
  const proteinShare = Math.min(1, totals.eatenProtein / rec.proteinTarget);
  $("ring-value").style.strokeDashoffset = String(ringOffset);
  $("protein-bar").style.transform = `scaleX(${proteinShare})`;
  const ringFrom = startOf("ring", ringOffset, 100);
  if (ringFrom !== ringOffset) growStroke($("ring-value"), ringOffset, ringFrom);
  const proteinFrom = startOf("proteinBar", proteinShare, 0);
  if (proteinFrom !== proteinShare) grow($("protein-bar"), proteinShare, "X", 0, undefined, proteinFrom);
  $("view-today").classList.toggle("over", left < 0);

  const spent = weekSpend(state, key);
  $("week-spent").textContent = `${money(spent)} из ${money(weekBudget())}`;
  $("week-note").textContent = spent > weekBudget() ? `сверх на ${money(Math.round((spent - weekBudget()) * 100) / 100)}` : `ещё ${money(Math.round((weekBudget() - spent) * 100) / 100)}`;
  const weekShare = Math.min(1, spent / weekBudget());
  $("week-bar").style.transform = `scaleX(${weekShare})`;
  const weekFrom = startOf("weekBar", weekShare, 0);
  if (weekFrom !== weekShare) grow($("week-bar"), weekShare, "X", 0, undefined, weekFrom);

  const entries = state.entries.filter((e) => e.date === key);
  const wasDone = doneMeals;
  doneMeals = new Set();
  $("meals").replaceChildren(...Object.entries(MEAL_NAMES).map(([id, name]) => {
    const mine = entries.filter((e) => mealOf(e) === id);
    const fits = setsFor(SETS, { meal: id, budget: budgetFor(id, key), excluded: excluded(), key }).filter((f) => f.fits && !limitFor(f.set, key)?.nextKey).length;
    const node = button(mine.length ? "meal done" : "meal", undefined, () => {
      meal = id;
      $("search").value = "";
      source = "sets";
      saladOpen = false;
      show("meal");
    });
    const note = mine.length
      ? `${mine.length === 1 ? mine[0].name : `${mine.length} блюда`}, ${Math.round(mine.reduce((s, e) => s + e.kcal, 0))} ккал`
      : left > 0 ? `Наборов: ${fits}` : "Лимит дня набран";
    node.append(icon(ICONS[id]), el("b", "", name), el("small", "", note));
    if (mine.length) {
      doneMeals.add(id);
      if (!opening && !wasDone.has(id)) pulse(node);
    }
    return node;
  }));
  if (opening) enter($("view-today").children);
}

function foodRow(item, left, key) {
  const limit = limitFor(item, key);
  const row = el("li", "row");
  const info = button("info", undefined, () => openPortion(item));
  const facts = [isCooked(item) ? null : item.place, `${item.kcal} ккал`, `Б ${item.protein}`, `Ж ${item.fat}`].filter(Boolean).join(" · ");
  info.append(el("b", "", item.name), el("small", "", facts + (item.source.kind === "estimate" ? " ≈" : "")));
  if (limit) {
    info.append(el("small", "limit", limit.nextKey ? `Снова можно с ${formatDate(limit.nextKey, { day: "numeric", month: "long" })}` : `За 7 дней: ${limit.used} из ${limit.max}`));
  }
  const eaten = state.entries.some((e) => e.date === key && e.itemId === item.id && mealOf(e) === meal);
  const add = button(eaten ? "add done" : "add", eaten ? "Съел ✓" : "Съел", () => record(item, portion(item, { factor: 1 })));
  add.setAttribute("aria-label", `Съел: ${item.name}`);
  row.classList.toggle("off", item.kcal > left || !!limit?.nextKey);
  row.append(createTile(item), info, add);
  return row;
}

function group(title, items, left, key) {
  if (!items.length) return [];
  const list = el("ul", "card");
  list.append(...items.map((item) => foodRow(item, left, key)));
  return [el("h2", "", title), list];
}

const euro = (price) => (price === null ? "цена не найдена" : `${price.toFixed(2).replace(".", ",")} €`);

function setCard(found, key) {
  const { set, items, notes, fits } = found;
  const original = SETS.find((s) => s.id === set.id);
  const card = el("article", ["card set", fits ? "" : "big", setTone(set, found)].filter(Boolean).join(" "));
  const parts = el("ul", "parts");
  parts.append(...items.map((item, index) => {
    const line = el("li", "", `${item.name}, ${item.grams} г`);
    if (alternatives(SWAPS, set, index, excluded()).length) {
      const swap = button("swap", "Заменить", () => openSwap(original, set, index));
      swap.setAttribute("aria-label", `Заменить: ${item.name}`);
      line.append(swap);
    }
    return line;
  }));
  const cardHead = el("div", "set-head");
  cardHead.append(createTile(set), el("h3", "", set.name));
  card.append(cardHead, parts);
  for (const change of set.swapped ?? []) card.append(el("p", "note", `Замена: ${change}`));
  for (const note of notes) card.append(el("p", "note", note[0].toUpperCase() + note.slice(1)));
  const limit = limitFor(set, key);
  if (set.limit === "fastfood") card.append(el("p", "note fast", `Фастфуд: за 7 дней ${limit.used} из ${limit.max}`));
  if (limit?.nextKey) card.append(el("p", "note", `Снова можно с ${formatDate(limit.nextKey, { day: "numeric", month: "long" })}`));
  if (!fits) card.append(el("p", "note", "Больше, чем доля этого приёма пищи"));
  const foot = el("div", "foot");
  const facts = el("p", "facts");
  facts.append(el("b", "", `≈ ${found.kcal} ккал · белок ${Math.round(found.protein)} г`), el("small", "", `жир ${Math.round(found.fat)} г · ${euro(set.price)} · ${set.places.map((p) => PLACES[p]).join(", ")}`));
  const eaten = state.entries.some((e) => e.date === key && e.itemId === set.id && mealOf(e) === meal);
  const add = button(eaten ? "add done" : "add", eaten ? "Съел ✓" : "Съел", () =>
    record({ ...set, kcal: found.kcal, name: set.swapped ? `${set.name} (с заменой)` : set.name }, { price: set.price, kcal: found.kcal, protein: Math.round(found.protein * 10) / 10, factor: 1 }));
  add.setAttribute("aria-label", `Съел: ${set.name}`);
  foot.append(facts, add);
  card.append(foot);
  return card;
}

function openSwapChoices(title, choices) {
  $("swap-title").textContent = title;
  if (!choices.length) {
    $("swap-list").replaceChildren(el("p", "note", "Нет подходящих вариантов для замены."));
  } else {
    $("swap-list").replaceChildren(...choices.map((choice) => {
      const btn = button("option", undefined, () => {
        $("swap-dialog").close();
        choice.onPick();
      });
      btn.append(el("b", "", choice.title));
      if (choice.subtitle) btn.append(el("small", "", choice.subtitle));
      return btn;
    }));
  }
  $("swap-dialog").showModal();
}

function openSwap(original, shown, index) {
  const current = shown.items[index];
  const options = alternatives(SWAPS, shown, index, excluded());
  openSwapChoices(
    `Вместо: ${current.name}`,
    options.map((d) => {
      const price = d.price ? ` · ${euro(d.price)}` : "";
      return {
        title: `${d.item.name}, ${d.item.grams} г`,
        subtitle: `${d.item.kcal} ккал · Б ${Math.round(d.item.protein)}${price}`,
        onPick: () => {
          (swaps[original.id] ??= {})[index] = d.item.name;
          if (d.item.name === original.items[index].name) delete swaps[original.id][index];
          render();
        },
      };
    }),
  );
}

// Ready salads to put next to a lunch.
function saladBlock() {
  const list = SALADS.filter((s) => (!place || s.places.includes(place)) && !isExcluded(s, excluded()));
  if (!list.length) return null;
  const box = el("details", "card addon");
  box.open = saladOpen;
  box.addEventListener("toggle", () => { saladOpen = box.open; });
  box.append(el("summary", "", "Добавить салат"));
  for (const s of list) {
    const row = el("div", "row");
    const info = el("p", "info");
    const note = Object.entries(s.removable ?? {}).filter(([k]) => excluded().includes(k)).map(([, n]) => ` · ${n}`).join("");
    info.append(el("b", "", s.name), el("small", "", `≈ ${s.item.kcal} ккал · ${s.item.grams} г · ${euro(s.price)} · Lido${note}`));
    const add = button("add", "Съел", () =>
      record({ id: s.id, name: s.name }, { price: s.price, kcal: s.item.kcal, protein: s.item.protein, factor: 1 }));
    add.setAttribute("aria-label", `Съел: ${s.name}`);
    row.append(createTile({ place: "Lido", name: s.name }), info, add);
    box.append(row);
  }
  return box;
}

function renderSets(key) {
  const budget = budgetFor(meal, key);
  $("meal-budget").textContent = `На этот приём пищи: около ${budget} ккал · за 7 дней ${money(weekSpend(state, key))} из ${money(weekBudget())}`;
  $("places").replaceChildren(...[["", "Все"], ...Object.entries(PLACES)].map(([id, name]) => {
    const chip = button("chip", name, () => {
      place = id;
      render();
    });
    chip.setAttribute("aria-pressed", String(place === id));
    return chip;
  }));
  const blocks = setsFor(SETS, { meal, place, budget, excluded: excluded(), key }).map((found) => {
    const chosen = swaps[found.set.id];
    if (!chosen) return setCard(found, key);
    // The card keeps its place in the list after a swap.
    const [changed] = setsFor([swapSet(SWAPS, found.set, chosen)], { meal, place: "", budget, excluded: excluded(), key });
    return setCard(changed ?? found, key);
  });
  if (!blocks.length) {
    const empty = el("div", "card empty empty-actions");
    empty.append(el("p", "", "Здесь сегодня наборов нет."));
    if (place) {
      empty.append(button("chip", "Показать все места", () => {
        place = "";
        render();
      }));
    }
    blocks.push(empty);
  }
  const salads = meal === "lunch" || meal === "dinner" ? saladBlock() : null;
  if (salads) blocks.unshift(salads);
  fillList(blocks);
}

function renderMeal() {
  const key = today();
  const left = Math.round(dayTotals(state, key).leftKcal);
  const query = $("search").value.trim().toLowerCase();
  $("meal-title").textContent = MEAL_NAMES[meal];
  $("meal-left").textContent = left < 0 ? `перебор ${-left}` : `осталось ${left}`;
  for (const b of $("source").children) b.setAttribute("aria-pressed", String(b.dataset.source === source));
  const sets = source === "sets";
  $("places").hidden = $("meal-budget").hidden = !sets;
  $("search").hidden = $("add-food").hidden = sets;
  const showSuggest = !sets ? !query : true;
  $("meal-suggest").hidden = !showSuggest;
  if (showSuggest) {
    renderSuggestBlocks($("meal-suggest"), {
      state,
      foods: foods(),
      today: key,
      hour: new Date().getHours(),
      meal,
      place: sets ? place : "",
      excluded: excluded(),
      onRecordComplete: (chosen, extra) =>
        record(
          { id: chosen.id ?? null, name: `${chosen.name} + ${extra.name}`, kcal: extra.kcal },
          { price: extra.price ?? undefined, kcal: extra.kcal, protein: Math.round(extra.protein * 10) / 10, factor: 1 },
        ),
      onRecordNext: (pick, targetMeal) =>
        record(
          { id: pick.id ?? null, name: pick.name, kcal: pick.kcal, limit: pick.limit },
          { price: typeof pick.price === "number" ? pick.price : undefined, kcal: pick.kcal, protein: Math.round(pick.protein * 10) / 10, factor: 1 },
          targetMeal,
        ),
      onPlanBreakfast: (pick, targetDay) => {
        commit(setPlanned(state, targetDay, [pick.id]));
        render();
        toast(`На завтра: ${pick.name}`);
      },
      opening,
      motion: { enter },
    });
  }
  if (sets) return renderSets(key);

  // A search looks through everything; otherwise only the chosen meal and source.
  const pool = query
    ? foods().filter((i) => i.name.toLowerCase().includes(query))
    : mealItems(foods(), meal).filter((i) => isCooked(i) === (source === "cooked") && !excludedByName(i, excluded()));
  pool.sort((a, b) => b.protein / (b.kcal || 1) - a.protein / (a.kcal || 1));
  const open = (i) => i.kcal <= left && !limitFor(i, key)?.nextKey;
  const usualIds = new Set(frequentItems(state, foods(), key, []).map((i) => i.id));
  const fits = pool.filter((i) => !i.limit && open(i));
  const usual = query ? [] : fits.filter((i) => usualIds.has(i.id)).slice(0, 3);
  const rest = fits.filter((i) => !usual.includes(i));

  const blocks = [
    ...group("Берёте часто", usual, left, key),
    ...group("Влезает сейчас, сначала белковое", rest, left, key),
    ...group("Не каждый день", pool.filter((i) => i.limit), left, key),
    ...group("Сегодня уже не влезает", pool.filter((i) => !i.limit && !open(i)), left, key),
  ];
  if (!blocks.length) {
    const empty = el("div", "card empty empty-actions");
    empty.append(el("p", "", query ? "Ничего не найдено. Добавьте своё блюдо ниже." : "Здесь пока пусто. Добавьте своё блюдо ниже."));
    if (query) {
      empty.append(button("chip", "Сбросить поиск", () => {
        $("search").value = "";
        render();
      }));
    }
    blocks.push(empty);
  }
  fillList(blocks);
}

function renderStats() {
  const key = today();
  const stats = periodStats(state, key, periodDays);
  for (const b of $("period").children) b.setAttribute("aria-pressed", String(Number(b.dataset.days) === periodDays));

  const hasPeriodData = stats.days.some((d) => d.eaten !== null);
  $("stats-empty").hidden = hasPeriodData;
  $("stats-empty-text").textContent = periodDays === 7 ? "За эту неделю записей пока нет." : "За этот месяц записей пока нет.";
  $("chart-card").hidden = $("stats-kv").hidden = $("today-section").hidden = $("stats-open-quick").hidden = !hasPeriodData;
  if (!hasPeriodData) {
    if (opening) enter([$("stats-empty")]);
    return;
  }

  const entries = state.entries.filter((e) => e.date === key).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  $("today-empty").hidden = entries.length > 0;
  $("today-list").hidden = entries.length === 0;
  const rows = entries.map((entry) => {
    const row = el("li", "row");
    const info = button("info", undefined, () => openEntry(entry));
    const time = new Date(entry.at).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    info.append(el("b", "", entry.name), el("small", "", `${MEAL_NAMES[mealOf(entry)]} · ${time} · Б ${entry.protein} г`));
    const del = button("delete", "✕", async () => {
      if (row.dataset.leaving) return;
      row.dataset.leaving = "1";
      await leave(row);
      commit(removeEntry(state, entry.id));
      render();
    });
    del.setAttribute("aria-label", `Удалить: ${entry.name}`);
    row.append(info, el("span", "kcal", String(entry.kcal)), del);
    return row;
  });
  $("today-list").replaceChildren(...rows);
  if (opening) enter(rows);

  const top = Math.max(1, ...stats.days.map((d) => Math.max(d.limit, d.eaten ?? 0)));
  const activeCount = stats.days.filter((d) => (d.eaten ?? 0) > 0).length;
  const barDur = activeCount > 7 ? 160 : 200;
  const maxDelay = 300 - barDur;
  let barIdx = 0;
  $("chart").className = periodDays > 7 ? "dense" : "";
  $("chart").setAttribute("aria-label", stats.days.filter((d) => d.eaten !== null).map((d) => `${formatDate(d.key)}: ${Math.round(d.eaten)} из ${d.limit}`).join("; ") || "Нет записей");
  $("chart").replaceChildren(...stats.days.map((day) => {
    const column = el("div", day.eaten === null ? "none" : day.eaten > day.limit ? "over" : "");
    const track = el("span");
    const bar = el("i");
    const value = day.eaten ?? 0;
    bar.style.height = `${(value / top) * 100}%`;
    if (value > 0) {
      const delay = activeCount > 1 ? Math.round((barIdx / (activeCount - 1)) * maxDelay) : 0;
      if (opening) grow(bar, 1, "Y", delay, barDur);
      barIdx += 1;
    }
    const mark = el("u");
    mark.style.bottom = `${(day.limit / top) * 100}%`;
    track.append(bar, mark);
    column.append(track, el("small", "", periodDays > 7 ? "" : formatDate(day.key, { weekday: "short" })));
    return column;
  }));
  const balance = Math.round(stats.balance);
  $("balance-label").textContent = balance < 0 ? `Перебор за ${periodDays} дней` : `Запас за ${periodDays} дней`;
  $("balance").textContent = `${Math.abs(balance)} ккал`;
  $("avg-protein").textContent = `${stats.avgProtein} из ${state.settings.protein} г`;
  $("days-over").textContent = String(stats.over);
}

function toast(text, entryId) {
  undoId = entryId;
  $("toast-text").textContent = text;
  $("toast-undo").hidden = !entryId;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    $("toast").classList.remove("show");
    undoId = null;
  }, 4000);
}

function confirmLimit(item) {
  const limit = limitFor(item, today());
  if (!limit?.nextKey) return true;
  return window.confirm(`Лимит уже использован. Снова можно с ${formatDate(limit.nextKey)}. Всё равно записать?`);
}

function record(item, p, mealOverride) {
  if (!confirmLimit(item)) return false;
  const entryMeal = mealOverride ?? (view === "meal" ? meal : mealAt(new Date()));
  const next = addEntry(state, { itemId: item.id, name: item.name, kcal: p.kcal, protein: p.protein, factor: p.factor, price: p.price, limit: item.limit, meal: entryMeal }, new Date());
  commit(next);
  render();
  toast(`Записано: ${item.name}, ${p.kcal} ккал`, next.entries.at(-1).id);
  return true;
}

function openPortion(item) {
  activeItem = item;
  $("portion-title").textContent = item.name;
  const recipe = $("recipe");
  recipe.replaceChildren();
  recipe.hidden = !item.recipe;
  if (item.recipe) {
    for (const [tag, lines] of [["ul", item.recipe.ingredients], ["ol", item.recipe.steps]]) {
      if (!lines?.length) continue;
      const list = el(tag);
      list.append(...lines.map((line) => el("li", "", line)));
      recipe.appendChild(list);
    }
  }
  const priceText = typeof item.price === "number" ? ` · ${money(item.price)}` : "";
  $("portion-facts").textContent = `${item.place} · ${item.portion} · ${item.kcal} ккал · белок ${item.protein} г · жир ${item.fat} г${priceText}`;
  $("grams-row").hidden = item.grams === null;
  $("portion-grams").value = item.grams ?? "";
  $("food-edit").parentElement.hidden = Boolean(item.readOnly);
  $("portion-dialog").showModal();
}

function addPortion(p) {
  const item = activeItem;
  const price = p.price ?? (typeof item.price === "number" ? Math.round(item.price * p.factor * 100) / 100 : undefined);
  $("portion-dialog").close();
  record(item, price === undefined ? p : { ...p, price });
}

// One form serves two jobs: a food in the list, or an entry already eaten.
function openForm(title, values, target) {
  formTarget = target;
  $("food-form").reset();
  $("food-title").textContent = title;
  $("food-error").hidden = true;
  $("food-extra").hidden = !!target.entry;
  for (const key of ["name", "kcal", "protein", "fat", "portion", "grams", "place"]) $(`food-${key}`).value = values[key] ?? "";
  $("food-limit").value = values.limit ?? "";
  $("food-cook").checked = (values.tags ?? []).includes("cook");
  $("food-dialog").showModal();
}

function openEntry(entry) {
  openForm("Изменить запись", entry, { entry });
}

function submitForm(e) {
  e.preventDefault();
  const fail = (text) => {
    $("food-error").textContent = text;
    $("food-error").hidden = false;
  };
  const number = (id, max) => {
    const n = parseNumber($(id).value);
    return n !== null && n >= 0 && n <= max ? n : null;
  };
  const name = $("food-name").value.trim();
  const kcal = number("food-kcal", 3000);
  const protein = number("food-protein", 300);
  if (!name) return fail("Введите название");
  if (kcal === null || protein === null) return fail("Ккал 0–3000, белок 0–300");
  if (formTarget.entry) {
    commit(updateEntry(state, formTarget.entry.id, { name, kcal, protein }));
  } else {
    const fat = number("food-fat", 300);
    if (fat === null) return fail("Жир 0–300 г");
    const gramsText = $("food-grams").value.trim();
    const grams = gramsText ? number("food-grams", 3000) : null;
    if (gramsText && !grams) return fail("Граммы 1–3000");
    const old = formTarget.food;
    const tags = (old?.tags ?? [meal]).filter((t) => t !== "cook");
    if ($("food-cook").checked) tags.push("cook");
    const item = {
      ...old,
      id: old?.id ?? `u${Date.now()}`,
      name, kcal, protein, fat, grams, tags,
      portion: $("food-portion").value.trim() || "1 порция",
      place: $("food-place").value.trim() || "Своё",
      source: { kind: "user", url: null },
    };
    if ($("food-limit").value) item.limit = $("food-limit").value;
    else delete item.limit;
    source = isCooked(item) ? "cooked" : "bought";
    commit(saveFood(state, item));
  }
  $("food-dialog").close();
  render();
}

function submitQuick(e) {
  e.preventDefault();
  const kcal = parseNumber($("quick-kcal").value);
  const protein = parseNumber($("quick-protein").value) ?? 0;
  const name = $("quick-name").value.trim() || "Своя запись";
  const fail = (text) => {
    $("quick-error").textContent = text;
    $("quick-error").hidden = false;
  };
  if (!kcal || kcal < 1 || kcal > 5000) return fail("Ккал: 1–5000");
  if (protein < 0 || protein > 300) return fail("Белок: 0–300 г");
  const next = addEntry(state, { itemId: null, name, kcal, protein, factor: 1, meal: mealAt(new Date()) }, new Date());
  commit(next);
  $("quick-dialog").close();
  render();
  toast(`Записано: ${name}, ${kcal} ккал`, next.entries.at(-1).id);
}

function openExcluded() {
  $("excluded-list").replaceChildren(...Object.entries(EXCLUSIONS).map(([id, name]) => {
    const label = el("label");
    const box = el("input");
    box.type = "checkbox";
    box.value = id;
    box.checked = excluded().includes(id);
    label.append(box, ` ${name}`);
    return label;
  }));
  $("excluded-dialog").showModal();
}

function openSettings() {
  $("set-normal").value = state.settings.normalKcal;
  $("set-gym").value = state.settings.gymKcal;
  $("set-protein").value = state.settings.protein;
  $("set-week").value = weekBudget();
  for (const box of $("set-days").querySelectorAll("input")) box.checked = state.settings.gymDays.includes(Number(box.value));
  $("settings-error").hidden = true;
  $("settings-dialog").showModal();
}

function submitSettings(e) {
  e.preventDefault();
  const normalKcal = parseNumber($("set-normal").value);
  const gymKcal = parseNumber($("set-gym").value);
  const protein = parseNumber($("set-protein").value);
  const fail = (text) => {
    $("settings-error").textContent = text;
    $("settings-error").hidden = false;
  };
  if (!normalKcal || normalKcal < 800 || normalKcal > 6000) return fail("Обычный день: ккал 800–6000");
  if (!gymKcal || gymKcal < 800 || gymKcal > 6000) return fail("День зала: ккал 800–6000");
  if (!protein || protein < 20 || protein > 400) return fail("Белок: 20–400 г");
  const week = parseNumber($("set-week").value);
  if (!week || week < 10 || week > 1000) return fail("Бюджет: 10–1000 €");
  const gymDays = [...$("set-days").querySelectorAll("input:checked")].map((box) => Number(box.value));
  const key = today();
  let next = { ...state, settings: { ...state.settings, normalKcal, gymKcal, protein, gymDays, weekBudget: week } };
  if (state.days[key]) next = setDayType(next, key, state.days[key].type);
  commit(next);
  $("settings-dialog").close();
  render();
}

function doExport() {
  const url = URL.createObjectURL(new Blob([exportText(state)], { type: "application/json" }));
  const a = el("a");
  a.href = url;
  a.download = `food-budget-${today()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function doImport(input) {
  const file = input.files[0];
  if (!file) return;
  const result = parseImport(await file.text());
  input.value = "";
  if (!result.ok) return alert(`Ошибка импорта: ${result.error}`);
  if (confirm("Заменить текущие данные импортированными?")) {
    commit(result.state);
    $("settings-dialog").close();
    render();
  }
}

// A new worker took over: reload once so the new files run. Not on first install, not in a loop,
// and not while a dialog is open (wait until it closes).
function watchNewWorker() {
  if (!navigator.serviceWorker.controller) return;
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    const reload = () => {
      if (reloading) return;
      reloading = true;
      location.reload();
    };
    const open = document.querySelector("dialog[open]");
    if (open) open.addEventListener("close", reload, { once: true });
    else reload();
  });
}

function init() {
  const loaded = load(storage);
  state = loaded.state;
  if (loaded.damaged) {
    $("notice").textContent = "Данные были повреждены, загружены настройки по умолчанию";
    $("notice").hidden = false;
  }
  const on = (id, type, handler) => $(id).addEventListener(type, handler);

  for (const tab of $("tabbar").querySelectorAll("[data-view]")) tab.addEventListener("click", () => show(tab.dataset.view));
  on("back", "click", () => show("today"));
  on("day-type", "click", () => {
    const key = today();
    commit(setDayType(state, key, dayRecord(state, key).type === "gym" ? "normal" : "gym"));
    render();
  });
  on("source", "click", (e) => {
    if (!e.target.dataset.source) return;
    source = e.target.dataset.source;
    render();
  });
  on("period", "click", (e) => {
    if (!e.target.dataset.days) return;
    periodDays = Number(e.target.dataset.days);
    opening = true;
    render();
  });
  on("stats-go-today", "click", () => show("today"));
  const openQuick = () => {
    $("quick-form").reset();
    $("quick-error").hidden = true;
    $("quick-dialog").showModal();
  };
  on("open-quick", "click", openQuick);
  on("stats-open-quick", "click", openQuick);
  on("search", "input", render);
  on("add-food", "click", () => openForm("Новое блюдо", { tags: source === "cooked" ? ["cook"] : [] }, {}));
  on("quick-form", "submit", submitQuick);
  on("quick-cancel", "click", () => $("quick-dialog").close());

  on("portion-factors", "click", (e) => {
    const factor = parseNumber(e.target.dataset.factor);
    if (factor !== null) addPortion(portion(activeItem, { factor }));
  });
  on("portion-grams-add", "click", () => {
    const grams = parseNumber($("portion-grams").value);
    if (!grams || grams < 1 || grams > 3000) return alert("Граммы: 1–3000");
    addPortion(portion(activeItem, { grams }));
  });
  on("swap-cancel", "click", () => $("swap-dialog").close());
  on("portion-cancel", "click", () => $("portion-dialog").close());
  on("food-edit", "click", () => {
    $("portion-dialog").close();
    openForm("Изменить блюдо", activeItem, { food: activeItem });
  });
  on("food-delete", "click", () => {
    if (!window.confirm(`Удалить из списка: ${activeItem.name}?`)) return;
    commit(deleteFood(state, CATALOG, activeItem.id));
    $("portion-dialog").close();
    render();
  });
  on("food-form", "submit", submitForm);
  on("food-cancel", "click", () => $("food-dialog").close());

  on("open-settings", "click", openSettings);
  on("settings-form", "submit", submitSettings);
  on("open-excluded", "click", () => {
    $("settings-dialog").close();
    openExcluded();
  });
  on("excluded-form", "submit", (e) => {
    e.preventDefault();
    const list = [...$("excluded-list").querySelectorAll("input:checked")].map((box) => box.value);
    commit({ ...state, settings: { ...state.settings, excluded: list } });
    $("excluded-dialog").close();
    render();
  });
  on("excluded-cancel", "click", () => $("excluded-dialog").close());
  on("settings-cancel", "click", () => $("settings-dialog").close());
  on("restore-foods", "click", () => {
    commit(restoreFoods(state));
    $("settings-dialog").close();
    render();
  });
  on("export", "click", doExport);
  on("import-file", "change", (e) => doImport(e.target));

  on("toast-undo", "click", () => {
    const id = undoId;
    undoId = null;
    clearTimeout(toastTimer);
    if (id) commit(removeEntry(state, id));
    $("toast").classList.remove("show");
    render();
  });

  watchResume(document, window, {
    onReturn: () => {
      opening = true;
      render();
      registration?.update().catch(() => {});
    },
    onFocus: render,
  });
  $("app-version").textContent = `Версия ${APP_VERSION}`;
  if ("serviceWorker" in navigator) {
    watchNewWorker();
    navigator.serviceWorker.register("sw.js").then((reg) => { registration = reg; }).catch(() => {});
    navigator.storage?.persist?.();
  }
  render();
  $("tabbar").prepend(tabLine);
  syncTab(false);
  window.addEventListener("resize", () => syncTab(false));
  document.fonts?.ready?.then(() => syncTab(false));
}

init();
