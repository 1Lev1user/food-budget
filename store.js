import { emptyState } from "./logic.js";

export const KEY = "food-budget";
export const BAD_KEY = "food-budget-damaged";

function isFinitePositive(n) {
  return typeof n === "number" && isFinite(n) && n > 0;
}

function isFiniteNonNegative(n) {
  return typeof n === "number" && isFinite(n) && n >= 0;
}

function isValidDateKey(str) {
  if (typeof str !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const date = new Date(str + "T00:00:00");
  if (isNaN(date.getTime())) return false;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}` === str;
}

function validateSettings(s) {
  if (!s || typeof s !== "object") return false;
  if (!isFinitePositive(s.normalKcal)) return false;
  if (!isFinitePositive(s.gymKcal)) return false;
  if (!isFinitePositive(s.protein)) return false;
  if (!Array.isArray(s.gymDays)) return false;
  if (s.gymDays.length > 7) return false;
  for (const d of s.gymDays) {
    if (!Number.isInteger(d) || d < 0 || d > 6) return false;
  }
  if (s.weekBudget !== undefined && !isFinitePositive(s.weekBudget)) return false;
  return s.excluded === undefined || (Array.isArray(s.excluded) && s.excluded.every((k) => typeof k === "string"));
}

function validateDayRecord(dr) {
  if (!dr || typeof dr !== "object") return false;
  if (dr.type !== "gym" && dr.type !== "normal") return false;
  if (!isFinitePositive(dr.limit)) return false;
  if (!isFinitePositive(dr.proteinTarget)) return false;
  return true;
}

function validateEntry(e) {
  if (!e || typeof e !== "object") return false;
  if (typeof e.id !== "string") return false;
  if (!isValidDateKey(e.date)) return false;
  if (typeof e.at !== "string" || isNaN(Date.parse(e.at))) return false;
  if (e.itemId !== null && typeof e.itemId !== "string") return false;
  if (typeof e.name !== "string") return false;
  if (!isFiniteNonNegative(e.kcal)) return false;
  if (!isFiniteNonNegative(e.protein)) return false;
  if (typeof e.factor !== "number" || !isFinite(e.factor)) return false;
  if (e.price !== undefined && !isFiniteNonNegative(e.price)) return false;
  return true;
}

function validateFood([id, f]) {
  if (!f || typeof f !== "object" || f.id !== id || id === "__proto__") return false;
  if (![f.name, f.place, f.portion].every((t) => typeof t === "string")) return false;
  if (![f.kcal, f.protein, f.fat].every(isFiniteNonNegative)) return false;
  if (f.grams !== null && !isFinitePositive(f.grams)) return false;
  if (!Array.isArray(f.tags) || !f.tags.every((t) => typeof t === "string")) return false;
  return !!f.source && typeof f.source.kind === "string";
}

function validatePlanned(p) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return false;
  return Object.entries(p).every(([k, v]) => isValidDateKey(k) && v && typeof v === "object"
    && Array.isArray(v.breakfast) && v.breakfast.every((id) => typeof id === "string"));
}

function validateStateShape(obj) {
  if (!obj || typeof obj !== "object") return false;
  if (obj.version !== 1) return false;
  if (!validateSettings(obj.settings)) return false;
  if (!obj.days || typeof obj.days !== "object") return false;
  if (Object.prototype.hasOwnProperty.call(obj.days, "__proto__")) return false;
  for (const [k, v] of Object.entries(obj.days)) {
    if (!isValidDateKey(k)) return false;
    if (!validateDayRecord(v)) return false;
  }
  if (obj.foods !== undefined) {
    if (!obj.foods || typeof obj.foods !== "object" || Array.isArray(obj.foods)) return false;
    if (!Object.entries(obj.foods).every(validateFood)) return false;
  }
  if (obj.hidden !== undefined) {
    if (!Array.isArray(obj.hidden) || !obj.hidden.every((id) => typeof id === "string")) return false;
  }
  if (obj.planned !== undefined && !validatePlanned(obj.planned)) return false;
  if (!Array.isArray(obj.entries)) return false;
  for (const e of obj.entries) {
    if (!validateEntry(e)) return false;
  }
  return true;
}

export function load(storage) {
  let raw;
  try {
    raw = storage.getItem(KEY);
  } catch (_) {
    return { state: emptyState(), damaged: false };
  }
  if (raw === null) {
    return { state: emptyState(), damaged: false };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (_) {
    try {
      storage.setItem(BAD_KEY, raw);
    } catch (_) {}
    return { state: emptyState(), damaged: true };
  }
  if (!validateStateShape(parsed)) {
    try {
      storage.setItem(BAD_KEY, raw);
    } catch (_) {}
    return { state: emptyState(), damaged: true };
  }
  return { state: parsed, damaged: false };
}

export function save(storage, state) {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (_) {
    return false;
  }
}

export function exportText(state) {
  return JSON.stringify(state);
}

export function parseImport(text) {
  if (typeof text !== "string") {
    return { ok: false, error: "Входные данные должны быть строкой" };
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (_) {
    return { ok: false, error: "Неверный JSON" };
  }
  if (!validateStateShape(parsed)) {
    return { ok: false, error: "Неверная структура данных" };
  }
  return { ok: true, state: parsed };
}