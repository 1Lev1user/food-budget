import {
  emptyState,
  dateKey,
  dayRecord,
  setDayType,
  addEntry,
  limitStatus,
  allFoods,
  saveFood,
  deleteFood,
  restoreFoods,
  updateEntry,
  removeEntry,
  dayTotals,
  weekBalance,
  isTopProtein,
  portion,
  frequentItems,
  filterCatalog,
  parseNumber,
  DEFAULT_SETTINGS,
} from "./logic.js";

import { KEY, load, save, exportText, parseImport } from "./store.js";

import { CATALOG, DEFAULT_FREQUENT } from "./catalog.js";

// Reading window.localStorage itself can throw when storage is blocked.
const storage = {
  getItem: (k) => window.localStorage.getItem(k),
  setItem: (k, v) => window.localStorage.setItem(k, v),
};

let state;
let damaged = false;
let currentDayType = "normal";

const foods = () => allFoods(CATALOG, state);

const els = {
  todayLabel: document.getElementById("today-label"),
  leftKcal: document.getElementById("left-kcal"),
  leftProtein: document.getElementById("left-protein"),
  weekBalance: document.getElementById("week-balance"),
  dayNormal: document.getElementById("day-normal"),
  dayGym: document.getElementById("day-gym"),
  openSettings: document.getElementById("open-settings"),
  notice: document.getElementById("notice"),
  frequent: document.getElementById("frequent"),
  search: document.getElementById("search"),
  tags: document.getElementById("tags"),
  fits: document.getElementById("fits"),
  byProtein: document.getElementById("by-protein"),
  catalog: document.getElementById("catalog"),
  openQuick: document.getElementById("open-quick"),
  todayList: document.getElementById("today-list"),
  todayEmpty: document.getElementById("today-empty"),
  quickDialog: document.getElementById("quick-dialog"),
  quickForm: document.getElementById("quick-form"),
  quickKcal: document.getElementById("quick-kcal"),
  quickProtein: document.getElementById("quick-protein"),
  quickName: document.getElementById("quick-name"),
  quickError: document.getElementById("quick-error"),
  quickCancel: document.getElementById("quick-cancel"),
  portionDialog: document.getElementById("portion-dialog"),
  portionTitle: document.getElementById("portion-title"),
  portionFactors: document.getElementById("portion-factors"),
  gramsRow: document.getElementById("grams-row"),
  portionGrams: document.getElementById("portion-grams"),
  portionGramsAdd: document.getElementById("portion-grams-add"),
  portionCancel: document.getElementById("portion-cancel"),
  settingsDialog: document.getElementById("settings-dialog"),
  settingsForm: document.getElementById("settings-form"),
  setNormal: document.getElementById("set-normal"),
  setGym: document.getElementById("set-gym"),
  setProtein: document.getElementById("set-protein"),
  setDays: document.getElementById("set-days"),
  settingsError: document.getElementById("settings-error"),
  settingsCancel: document.getElementById("settings-cancel"),
  exportBtn: document.getElementById("export"),
  importFile: document.getElementById("import-file"),
};

let activePortionItem = null;

function showNotice(text) {
  els.notice.textContent = text;
  els.notice.hidden = false;
}

function clearNotice() {
  els.notice.hidden = true;
  els.notice.textContent = "";
}

function commit(newState) {
  state = newState;
  if (save(storage, newState)) clearNotice();
  else showNotice("Данные не сохраняются: память браузера недоступна или заполнена.");
  return true;
}

function render() {
  const today = dateKey(new Date());
  const totals = dayTotals(state, today);
  const rec = dayRecord(state, today);

  currentDayType = rec.type;

  els.todayLabel.textContent = formatDateRu(today);
  els.leftKcal.textContent = String(Math.round(totals.leftKcal));
  els.leftKcal.classList.toggle("over", totals.leftKcal < 0);
  els.leftProtein.textContent = String(Math.round(totals.leftProtein));

  const wb = weekBalance(state, today);
  if (wb.days === 0) {
    els.weekBalance.textContent = "нет записей";
  } else if (wb.balance >= 0) {
    els.weekBalance.textContent = `За 7 дней: запас ${Math.round(wb.balance)} ккал (дней: ${wb.days})`;
  } else {
    els.weekBalance.textContent = `За 7 дней: перебор ${Math.round(-wb.balance)} ккал (дней: ${wb.days})`;
  }

  els.dayNormal.setAttribute("aria-pressed", rec.type === "normal" ? "true" : "false");
  els.dayGym.setAttribute("aria-pressed", rec.type === "gym" ? "true" : "false");

  renderFrequent(today);
  renderCatalog(today, totals.leftKcal);
  renderTodayList(today);
}

function formatDateRu(key) {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const options = { weekday: "long", day: "numeric", month: "long" };
  return date.toLocaleDateString("ru-RU", options);
}

let toastTimer;
function toast(text) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1600);
}

function renderFrequent(today) {
  els.frequent.replaceChildren();
  const items = frequentItems(state, foods(), today, DEFAULT_FREQUENT);
  for (const item of items) {
    els.frequent.appendChild(createCatalogRow(item, today));
  }
}

function renderCatalog(today, leftKcal) {
  els.catalog.replaceChildren();
  const activeTagBtn = els.tags.querySelector('[aria-pressed="true"]');
  const tag = activeTagBtn ? activeTagBtn.dataset.tag : "";
  const query = els.search.value.trim();
  const sortByProtein = els.byProtein.checked;
  const fitsOnly = els.fits.checked;

  const items = filterCatalog(foods(), { tag, query, sortByProtein });

  for (const item of items) {
    const row = createCatalogRow(item, today);
    if (fitsOnly && item.kcal > leftKcal) {
      row.classList.add("nofit");
    }
    els.catalog.appendChild(row);
  }
}

function createCatalogRow(item, today) {
  const row = document.createElement("div");
  row.className = "catalog-row";

  const mainBtn = document.createElement("button");
  mainBtn.type = "button";
  mainBtn.className = "catalog-main";
  mainBtn.dataset.itemId = item.id;

  const nameSpan = document.createElement("span");
  nameSpan.className = "item-name";
  nameSpan.textContent = item.name;

  const metaSpan = document.createElement("span");
  metaSpan.className = "item-meta";
  const placePortion = `${item.place} · ${item.portion}`;
  const kcalProtein = `${item.kcal} ккал · Б ${item.protein} г · Ж ${item.fat} г`;
  metaSpan.textContent = `${placePortion} · ${kcalProtein}`;
  if (item.source.kind === "estimate") {
    const approx = document.createElement("span");
    approx.className = "approx";
    approx.textContent = " ≈";
    metaSpan.appendChild(approx);
  }

  mainBtn.appendChild(nameSpan);
  mainBtn.appendChild(metaSpan);

  const limit = limitStatus(state, foods(), item, today);
  if (limit) {
    const note = document.createElement("span");
    note.className = "item-limit";
    note.textContent = limit.nextKey
      ? `Снова можно с: ${formatDateRu(limit.nextKey)}`
      : `Не чаще ${limit.max} раз за 7 дней (было ${limit.used})`;
    mainBtn.appendChild(note);
    if (limit.nextKey) row.classList.add("limited");
  }

  mainBtn.addEventListener("click", () => {
    addCatalogItem(item, today, 1);
  });

  const adjustBtn = document.createElement("button");
  adjustBtn.type = "button";
  adjustBtn.className = "catalog-adjust";
  adjustBtn.textContent = item.recipe ? "Рецепт" : "±";
  adjustBtn.setAttribute("aria-label", `Изменить порцию: ${item.name}`);
  adjustBtn.addEventListener("click", () => openPortionDialog(item));

  row.appendChild(mainBtn);
  row.appendChild(adjustBtn);
  return row;
}

function confirmLimit(item) {
  const limit = limitStatus(state, foods(), item, dateKey(new Date()));
  if (!limit || !limit.nextKey) return true;
  return window.confirm(`Лимит уже использован. Снова можно с: ${formatDateRu(limit.nextKey)}. Всё равно записать?`);
}

function addCatalogItem(item, today, factor) {
  if (!confirmLimit(item)) return;
  const p = portion(item, { factor });
  const newState = addEntry(state, {
    itemId: item.id,
    name: item.name,
    kcal: p.kcal,
    protein: p.protein,
    factor: p.factor,
  }, new Date());
  if (commit(newState)) render();
  toast(`Добавлено: ${item.name}, ${p.kcal} ккал`);
}

function openPortionDialog(item) {
  activePortionItem = item;
  els.portionTitle.textContent = item.name;
  renderRecipe(item.recipe);
  els.portionFactors.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.factor === "1");
  });
  if (item.grams !== null) {
    els.gramsRow.hidden = false;
    els.portionGrams.value = String(item.grams);
    els.portionGrams.min = "1";
    els.portionGrams.max = "3000";
  } else {
    els.gramsRow.hidden = true;
  }
  els.portionDialog.showModal();
}

function renderRecipe(recipe) {
  const box = document.getElementById("recipe");
  box.replaceChildren();
  box.hidden = !recipe;
  if (!recipe) return;
  for (const [tag, lines] of [["ul", recipe.ingredients], ["ol", recipe.steps]]) {
    const list = document.createElement(tag);
    for (const line of lines) {
      const li = document.createElement("li");
      li.textContent = line;
      list.appendChild(li);
    }
    box.appendChild(list);
  }
}

function closePortionDialog() {
  activePortionItem = null;
  els.portionDialog.close();
}

function renderTodayList(today) {
  els.todayList.replaceChildren();
  const dayEntries = state.entries
    .filter((e) => e.date === today)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  if (dayEntries.length === 0) {
    els.todayEmpty.hidden = false;
    return;
  }
  els.todayEmpty.hidden = true;

  for (const entry of dayEntries) {
    const li = document.createElement("li");
    li.className = "today-entry";

    const time = new Date(entry.at);
    const hh = String(time.getHours()).padStart(2, "0");
    const mm = String(time.getMinutes()).padStart(2, "0");

    const timeSpan = document.createElement("span");
    timeSpan.className = "entry-time";
    timeSpan.textContent = `${hh}:${mm}`;

    const nameSpan = document.createElement("span");
    nameSpan.className = "entry-name";
    nameSpan.textContent = entry.name;
    nameSpan.setAttribute("role", "button");
    nameSpan.tabIndex = 0;
    nameSpan.addEventListener("click", () => openEntryForm(entry));

    const kcalSpan = document.createElement("span");
    kcalSpan.className = "entry-kcal";
    kcalSpan.textContent = `${entry.kcal} ккал`;

    const proteinSpan = document.createElement("span");
    proteinSpan.className = "entry-protein";
    proteinSpan.textContent = `Б ${entry.protein} г`;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "entry-delete";
    delBtn.textContent = "✕";
    delBtn.setAttribute("aria-label", "Удалить");
    delBtn.addEventListener("click", () => {
      const newState = removeEntry(state, entry.id);
      if (commit(newState)) render();
    });

    li.appendChild(timeSpan);
    li.appendChild(nameSpan);
    li.appendChild(kcalSpan);
    li.appendChild(proteinSpan);
    li.appendChild(delBtn);
    els.todayList.appendChild(li);
  }
}

function init() {
  const loaded = load(storage);
  state = loaded.state;
  damaged = loaded.damaged;
  if (damaged) {
    showNotice("Данные были повреждены, загружены настройки по умолчанию");
  }

  els.search.addEventListener("input", () => render());
  els.tags.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-tag]");
    if (!btn) return;
    els.tags.querySelectorAll("button[data-tag]").forEach((b) => {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
    render();
  });
  els.fits.addEventListener("change", () => render());
  els.byProtein.addEventListener("change", () => render());

  els.dayNormal.addEventListener("click", () => {
    const today = dateKey(new Date());
    const newState = setDayType(state, today, "normal");
    if (commit(newState)) render();
  });
  els.dayGym.addEventListener("click", () => {
    const today = dateKey(new Date());
    const newState = setDayType(state, today, "gym");
    if (commit(newState)) render();
  });

  els.openSettings.addEventListener("click", () => openSettingsDialog());
  els.settingsCancel.addEventListener("click", () => els.settingsDialog.close());
  els.settingsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    saveSettings();
  });

  els.exportBtn.addEventListener("click", () => doExport());
  els.importFile.addEventListener("change", (e) => doImport(e.target.files[0]));

  els.openQuick.addEventListener("click", () => {
    els.quickForm.reset();
    els.quickError.hidden = true;
    els.quickDialog.showModal();
  });
  els.quickCancel.addEventListener("click", () => els.quickDialog.close());
  els.quickForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handleQuickAdd();
  });

  els.portionGramsAdd.addEventListener("click", () => handlePortionGrams());
  els.portionCancel.addEventListener("click", () => closePortionDialog());

  window.addEventListener("focus", () => render());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") render();
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
    navigator.storage.persist?.();
  }

  render();
}

function openSettingsDialog() {
  els.setNormal.value = String(state.settings.normalKcal);
  els.setGym.value = String(state.settings.gymKcal);
  els.setProtein.value = String(state.settings.protein);
  const checkboxes = els.setDays.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach((cb) => {
    cb.checked = state.settings.gymDays.includes(Number(cb.value));
  });
  els.settingsError.hidden = true;
  els.settingsDialog.showModal();
}

function saveSettings() {
  const normalKcal = parseNumber(els.setNormal.value);
  const gymKcal = parseNumber(els.setGym.value);
  const protein = parseNumber(els.setProtein.value);

  if (!normalKcal || normalKcal < 800 || normalKcal > 6000) {
    showSettingsError("Обычный день: ккал 800–6000");
    return;
  }
  if (!gymKcal || gymKcal < 800 || gymKcal > 6000) {
    showSettingsError("День зала: ккал 800–6000");
    return;
  }
  if (!protein || protein < 20 || protein > 400) {
    showSettingsError("Белок: 20–400 г");
    return;
  }

  const gymDays = Array.from(els.setDays.querySelectorAll('input[type="checkbox"]:checked')).map(
    (cb) => Number(cb.value)
  );

  const newSettings = {
    normalKcal,
    gymKcal,
    protein,
    gymDays,
  };

  const today = dateKey(new Date());
  let newState = { ...state, settings: newSettings };
  if (state.days[today]) newState = setDayType(newState, today, state.days[today].type);
  if (commit(newState)) {
    els.settingsDialog.close();
    render();
  }
}

function showSettingsError(msg) {
  els.settingsError.textContent = msg;
  els.settingsError.hidden = false;
}

function doExport() {
  const text = exportText(state);
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const today = dateKey(new Date());
  const a = document.createElement("a");
  a.href = url;
  a.download = `food-budget-${today}.json`;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function doImport(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const result = parseImport(reader.result);
    if (!result.ok) {
      alert(`Ошибка импорта: ${result.error}`);
      return;
    }
    if (confirm("Заменить текущие данные импортированными?")) {
      if (commit(result.state)) {
        render();
      }
    }
  };
  reader.readAsText(file);
  els.importFile.value = "";
}

function handleQuickAdd() {
  const kcal = parseNumber(els.quickKcal.value);
  const protein = parseNumber(els.quickProtein.value) ?? 0;
  const name = els.quickName.value.trim() || "Быстрый ввод";

  if (!kcal || kcal < 1 || kcal > 5000) {
    showQuickError("Ккал: 1–5000");
    return;
  }
  if (protein < 0 || protein > 300) {
    showQuickError("Белок: 0–300 г");
    return;
  }

  const today = dateKey(new Date());
  const newState = addEntry(state, {
    itemId: null,
    name,
    kcal,
    protein,
    factor: 1,
  }, new Date());

  if (commit(newState)) {
    els.quickDialog.close();
    render();
  }
}

function showQuickError(msg) {
  els.quickError.textContent = msg;
  els.quickError.hidden = false;
}

function handlePortionGrams() {
  if (!activePortionItem) return;
  const grams = parseNumber(els.portionGrams.value);
  if (!grams || grams < 1 || grams > 3000) {
    alert("Граммы: 1–3000");
    return;
  }
  if (!confirmLimit(activePortionItem)) return;
  const p = portion(activePortionItem, { grams });
  const today = dateKey(new Date());
  const newState = addEntry(state, {
    itemId: activePortionItem.id,
    name: activePortionItem.name,
    kcal: p.kcal,
    protein: p.protein,
    factor: p.factor,
  }, new Date());
  if (commit(newState)) {
    closePortionDialog();
    render();
  }
}

els.portionFactors.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-factor]");
  if (!btn || !activePortionItem) return;
  const factor = parseNumber(btn.dataset.factor);
  if (factor == null) return;
  if (!confirmLimit(activePortionItem)) return;
  const p = portion(activePortionItem, { factor });
  const today = dateKey(new Date());
  const newState = addEntry(state, {
    itemId: activePortionItem.id,
    name: activePortionItem.name,
    kcal: p.kcal,
    protein: p.protein,
    factor: p.factor,
  }, new Date());
  if (commit(newState)) {
    closePortionDialog();
    render();
  }
});

// One form serves two jobs: a food in the list, or an entry already eaten.
let formTarget = null;
const $ = (id) => document.getElementById(id);

function openForm(title, values, target) {
  formTarget = target;
  $("food-form").reset();
  $("food-title").textContent = title;
  $("food-error").hidden = true;
  $("food-extra").hidden = !!target.entry;
  for (const key of ["name", "kcal", "protein", "fat", "portion", "grams", "place"]) {
    $(`food-${key}`).value = values[key] ?? "";
  }
  $("food-limit").value = values.limit ?? "";
  $("food-origo").checked = (values.tags ?? []).includes("origo");
  $("food-dialog").showModal();
}

function openEntryForm(entry) {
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
  let next;
  if (formTarget.entry) {
    next = updateEntry(state, formTarget.entry.id, { name, kcal, protein });
  } else {
    const fat = number("food-fat", 300);
    if (fat === null) return fail("Жир 0–300 г");
    const gramsText = $("food-grams").value.trim();
    const grams = gramsText ? number("food-grams", 3000) : null;
    if (gramsText && !grams) return fail("Граммы 1–3000");
    const old = formTarget.food;
    const origo = $("food-origo").checked;
    const item = {
      ...old,
      id: old?.id ?? `u${Date.now()}`,
      name,
      kcal,
      protein,
      fat,
      grams,
      portion: $("food-portion").value.trim() || "1 порция",
      place: $("food-place").value.trim() || "Своё",
      tags: [...(old?.tags ?? []).filter((t) => t !== "origo"), ...(origo ? ["origo"] : old ? [] : ["home"])],
      source: { kind: "user", url: null },
    };
    if ($("food-limit").value) item.limit = $("food-limit").value;
    else delete item.limit;
    next = saveFood(state, item);
  }
  commit(next);
  $("food-dialog").close();
  render();
}

$("food-form").addEventListener("submit", submitForm);
$("food-cancel").addEventListener("click", () => $("food-dialog").close());
$("add-food").addEventListener("click", () => openForm("Новое блюдо", {}, {}));
$("food-edit").addEventListener("click", () => {
  const item = activePortionItem;
  closePortionDialog();
  openForm("Изменить блюдо", item, { food: item });
});
$("food-delete").addEventListener("click", () => {
  const item = activePortionItem;
  if (!window.confirm(`Удалить из списка: ${item.name}?`)) return;
  commit(deleteFood(state, CATALOG, item.id));
  closePortionDialog();
  render();
});
$("restore-foods").addEventListener("click", () => {
  commit(restoreFoods(state));
  $("settings-dialog").close();
  render();
});

init();