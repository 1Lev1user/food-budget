export const DEFAULT_SETTINGS = {
  normalKcal: 1900,
  gymKcal: 2130,
  protein: 160,
  gymDays: [1, 3, 6],
};

let idCounter = 0;
function generateId() {
  return `${Date.now()}-${++idCounter}`;
}

export function emptyState() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS, gymDays: [...DEFAULT_SETTINGS.gymDays] },
    days: {},
    entries: [],
  };
}

export function dateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dayRecord(state, key) {
  const stored = state.days[key];
  if (stored) {
    return {
      type: stored.type,
      limit: stored.limit,
      proteinTarget: stored.proteinTarget,
    };
  }
  const date = new Date(key + 'T00:00:00');
  const dow = date.getDay();
  const isGym = state.settings.gymDays.includes(dow);
  const type = isGym ? 'gym' : 'normal';
  const limit = isGym ? state.settings.gymKcal : state.settings.normalKcal;
  return {
    type,
    limit,
    proteinTarget: state.settings.protein,
  };
}

export function setDayType(state, key, type) {
  const settings = state.settings;
  const limit = type === 'gym' ? settings.gymKcal : settings.normalKcal;
  const proteinTarget = settings.protein;
  const newDays = { ...state.days, [key]: { type, limit, proteinTarget } };
  return { ...state, days: newDays };
}

export function addEntry(state, entryData, at) {
  const key = dateKey(at);
  const dayRec = dayRecord(state, key);
  const newDays = state.days[key] ? state.days : { ...state.days, [key]: dayRec };
  const entry = {
    id: generateId(),
    date: key,
    at: new Date(at).toISOString(),
    itemId: entryData.itemId,
    name: entryData.name,
    kcal: entryData.kcal,
    protein: entryData.protein,
    factor: entryData.factor,
    ...(entryData.meal && { meal: entryData.meal }),
  };
  return {
    ...state,
    days: newDays,
    entries: [...state.entries, entry],
  };
}

export function removeEntry(state, id) {
  return {
    ...state,
    entries: state.entries.filter((e) => e.id !== id),
  };
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

export function dayTotals(state, key) {
  const dayEntries = state.entries.filter((e) => e.date === key);
  const eatenKcal = dayEntries.reduce((sum, e) => sum + e.kcal, 0);
  const eatenProtein = dayEntries.reduce((sum, e) => sum + e.protein, 0);
  const { limit, proteinTarget } = dayRecord(state, key);
  const leftKcal = round1(limit - eatenKcal);
  const leftProtein = round1(Math.max(0, proteinTarget - eatenProtein));
  return {
    eatenKcal: round1(eatenKcal),
    eatenProtein: round1(eatenProtein),
    leftKcal,
    leftProtein,
  };
}

export function weekBalance(state, todayKey) {
  const today = new Date(todayKey + 'T00:00:00');
  let balance = 0;
  let days = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dateKey(d);
    const dayEntries = state.entries.filter((e) => e.date === key);
    if (dayEntries.length > 0) {
      const { limit } = dayRecord(state, key);
      const eaten = dayEntries.reduce((sum, e) => sum + e.kcal, 0);
      balance += limit - eaten;
      days++;
    }
  }
  return { balance: round1(balance), days };
}

export function isTopProtein(item) {
  if (!item || item.kcal === 0) return false;
  return (item.protein * 100) / item.kcal >= 8;
}

export function portion(item, opts) {
  let factor;
  if ('factor' in opts) {
    factor = opts.factor;
  } else if ('grams' in opts) {
    factor = opts.grams / item.grams;
  } else {
    factor = 1;
  }
  const kcal = Math.round(item.kcal * factor);
  const protein = round1(item.protein * factor);
  return { kcal, protein, factor };
}

export function frequentItems(state, catalog, todayKey, defaultIds) {
  const today = new Date(todayKey + 'T00:00:00');
  const cutoff = new Date(today);
  cutoff.setDate(today.getDate() - 30);
  const cutoffKey = dateKey(cutoff);

  const counts = {};
  for (const entry of state.entries) {
    if (entry.date >= cutoffKey && entry.date <= todayKey) {
      counts[entry.itemId] = (counts[entry.itemId] || 0) + 1;
    }
  }

  const sortedHistory = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

  const catalogMap = new Map(catalog.map((item) => [item.id, item]));
  const seen = new Set();
  const result = [];

  for (const id of sortedHistory) {
    if (catalogMap.has(id) && !seen.has(id)) {
      result.push(catalogMap.get(id));
      seen.add(id);
    }
  }

  for (const id of defaultIds) {
    if (catalogMap.has(id) && !seen.has(id) && result.length < 8) {
      result.push(catalogMap.get(id));
      seen.add(id);
    }
  }

  return result.slice(0, 8);
}

export function filterCatalog(catalog, { tag, query, sortByProtein } = {}) {
  let items = [...catalog];

  if (tag) {
    if (tag === 'top') {
      items = items.filter(isTopProtein);
    } else {
      items = items.filter((item) => item.tags && item.tags.includes(tag));
    }
  }

  if (query) {
    const q = query.toLowerCase();
    items = items.filter((item) => item.name.toLowerCase().includes(q));
  }

  if (sortByProtein) {
    items.sort((a, b) => {
      const ratioA = a.kcal === 0 ? -1 : a.protein / a.kcal;
      const ratioB = b.kcal === 0 ? -1 : b.protein / b.kcal;
      return ratioB - ratioA;
    });
  }

  return items;
}

export function parseNumber(text) {
  if (text === null || text === undefined || text === '') return null;
  const normalized = String(text).replace(',', '.').trim();
  if (normalized === '') return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export const LIMITS = { sushi: 2, pizza: 1, burger: 1 };

// How often a limited food was logged in the last 7 days (today included).
export function limitStatus(state, catalog, item, todayKey) {
  const max = LIMITS[item.limit];
  if (!max) return null;
  const ids = new Set(catalog.filter((i) => i.limit === item.limit).map((i) => i.id));
  const shift = (key, days) => {
    const d = new Date(key + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return dateKey(d);
  };
  const first = shift(todayKey, -6);
  const dates = state.entries
    .filter((e) => ids.has(e.itemId) && e.date >= first && e.date <= todayKey)
    .map((e) => e.date)
    .sort();
  const used = dates.length;
  return { used, max, nextKey: used < max ? null : shift(dates[used - max], 7) };
}

// The built-in list with the owner's changes applied, followed by own foods.
export function allFoods(base, state) {
  const own = state.foods ?? {};
  const hidden = new Set(state.hidden ?? []);
  const ids = new Set(base.map((i) => i.id));
  return [
    ...base.filter((i) => !hidden.has(i.id)).map((i) => (Object.hasOwn(own, i.id) ? own[i.id] : i)),
    ...Object.values(own).filter((i) => !ids.has(i.id)),
  ];
}

export function saveFood(state, item) {
  return { ...state, foods: { ...state.foods, [item.id]: item } };
}

export function deleteFood(state, base, id) {
  const foods = { ...state.foods };
  delete foods[id];
  const builtIn = base.some((i) => i.id === id);
  return { ...state, foods, hidden: builtIn ? [...(state.hidden ?? []), id] : state.hidden ?? [] };
}

export function restoreFoods(state) {
  return { ...state, hidden: [] };
}

export function updateEntry(state, id, { name, kcal, protein }) {
  return { ...state, entries: state.entries.map((e) => (e.id === id ? { ...e, name, kcal, protein } : e)) };
}

export const MEALS = ['breakfast', 'lunch', 'dinner', 'snack'];

// A food without meal tags fits every main meal; snacks are small unlimited foods.
export function mealItems(catalog, meal) {
  if (meal === 'snack') return catalog.filter((i) => i.tags.includes('snack') || (i.kcal <= 220 && !i.limit && !isCooked(i)));
  return catalog.filter((i) => i.tags.includes(meal) || !MEALS.some((m) => i.tags.includes(m)));
}

export function isCooked(item) {
  return item.tags.includes('cook');
}

export function mealAt(date) {
  const hour = new Date(date).getHours();
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  return hour < 18 ? 'snack' : 'dinner';
}

export function mealOf(entry) {
  return entry.meal ?? mealAt(entry.at);
}

export function periodStats(state, todayKey, length) {
  const days = [];
  for (let back = length - 1; back >= 0; back--) {
    const d = new Date(todayKey + 'T00:00:00');
    d.setDate(d.getDate() - back);
    const key = dateKey(d);
    const has = state.entries.some((e) => e.date === key);
    days.push({ key, eaten: has ? dayTotals(state, key).eatenKcal : null, limit: dayRecord(state, key).limit });
  }
  const logged = days.filter((d) => d.eaten !== null);
  const protein = logged.reduce((sum, d) => sum + dayTotals(state, d.key).eatenProtein, 0);
  return {
    days,
    over: logged.filter((d) => d.eaten > d.limit).length,
    avgProtein: logged.length ? Math.round(protein / logged.length) : 0,
    balance: round1(logged.reduce((sum, d) => sum + d.limit - d.eaten, 0)),
  };
}
