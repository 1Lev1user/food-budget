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
    ...(entryData.limit && { limit: entryData.limit }),
    ...(typeof entryData.price === 'number' && { price: entryData.price }),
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

export function parseNumber(text) {
  if (text === null || text === undefined || text === '') return null;
  const normalized = String(text).replace(',', '.').trim();
  if (normalized === '') return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export const LIMITS = { sushi: 2, pizza: 1, burger: 1, fastfood: 2 };

export const WEEK_BUDGET = 70;

// Money for lunches and dinners in the last 7 days, today included.
export function weekSpend(state, todayKey) {
  const d = new Date(todayKey + 'T00:00:00');
  d.setDate(d.getDate() - 6);
  const first = dateKey(d);
  const total = state.entries
    .filter((e) => e.date >= first && e.date <= todayKey && ['lunch', 'dinner'].includes(mealOf(e)))
    .reduce((sum, e) => sum + (e.price ?? 0), 0);
  return Math.round(total * 100) / 100;
}

// Entries saved before they carried their limit, from sets that no longer exist.
const LEGACY_LIMITS = { 's-g-mon': 'fastfood', 's-g-tue': 'fastfood', 's-g-wed': 'fastfood', 's-g-fri': 'sushi' };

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
    .filter((e) => (e.limit ?? LEGACY_LIMITS[e.itemId] ?? (ids.has(e.itemId) ? item.limit : null)) === item.limit)
    .filter((e) => e.date >= first && e.date <= todayKey)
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

export const MEAL_SHARE = { breakfast: 0.2, lunch: 0.35, dinner: 0.35, snack: 0.1 };

// Hour after which a meal that was not logged no longer keeps a share.
const MEAL_ENDS = { breakfast: 11, lunch: 16, snack: 18 };

// What is left today, split over the meals that are still ahead.
export function mealBudget(state, meal, key, hour = 0) {
  const left = Math.max(0, dayTotals(state, key).leftKcal);
  const eaten = new Set(state.entries.filter((e) => e.date === key).map(mealOf));
  const open = MEALS.filter((m) => m === meal || (!eaten.has(m) && !(hour >= MEAL_ENDS[m])));
  return Math.round((left * MEAL_SHARE[meal]) / open.reduce((sum, m) => sum + MEAL_SHARE[m], 0));
}

const NAME_STEMS = {
  offal: /(?:^|[^а-яё])печен|субпродукт/i,
  zucchini: /кабач|цукин|цуккин|kaba[čc]|zucchini/i,
  eggplant: /баклажан|bakla[žz][aā]n|eggplant/i,
  tomato: /помидор|томат|tom[aā]t/i,
  pork: /свин|c[uū]kga[lļ]|pork/i,
  fish: /рыб|тун[ечц]|лосос|треск|минта|суши|tunzivs|tun[čc]|\blasis?\b|laša/i,
  mushroom: /гриб|mushroom/i,
  dairy: /творо[гж]|йогурт|кефир|сметан|сырник|молок|молоч|(?:^|[^а-яё])скир|\bskyr\b|yogh?urt|jogurt|biezpien|m[aā]jas\s+sier|kef[iī]r|kr[eē]jum|\bdairy\b|\bcurd\b|\bmilk\b/i,
};

function matchesExclusion(item, excluded, respectRemovable) {
  if (!excluded.length) return false;
  const names = [item?.name, item?.item?.name, ...(item?.items ?? []).map((x) => x.name)].filter(Boolean);
  return excluded.some((key) =>
    (item?.has ?? []).includes(key)
    || (!(respectRemovable && item?.removable?.[key]) && Boolean(NAME_STEMS[key]) && names.some((name) => NAME_STEMS[key].test(name)))
  );
}

export function excludedByName(item, excluded) {
  return matchesExclusion(item, excluded, false);
}

export function isExcluded(item, excluded) {
  return matchesExclusion(item, excluded, true);
}

const sum = (items, field) => round1(items.reduce((total, item) => total + item[field], 0));
const totalsOf = (items) => ({ kcal: Math.round(sum(items, 'kcal')), protein: sum(items, 'protein'), fat: sum(items, 'fat') });
// A meal may run a little over its share before it counts as too big.
const roomFor = (budget) => budget * 1.1;

// Card colour, chosen by the owner: 'bad' for limited, fatty or protein-poor sets, 'good' for lean protein.
export function setTone(set, { kcal, protein, fat }) {
  const density = (protein / kcal) * 100;
  if (set.limit || fat > 25 || density < 5) return 'bad';
  return fat <= 20 && density >= 7 ? 'good' : '';
}

// Weekday lunches carry their days and the week they were published for.
function served(set, key) {
  if (!key) return true;
  if ((set.from && key < set.from) || (set.until && key > set.until)) return false;
  return !set.days || set.days.includes(new Date(`${key}T12:00:00`).getDay());
}

export function setsFor(sets, { meal, place, budget, excluded, key }) {
  return sets
    .filter((s) => served(s, key))
    .filter((s) => s.meals.includes(meal) && (!place || s.places.includes(place)))
    .filter((s) => !isExcluded(s, excluded))
    .map((set) => {
      const { items } = set;
      const totals = totalsOf(items);
      const notes = [...(set.remove ?? []), ...Object.entries(set.removable ?? {}).filter(([key]) => excluded.includes(key)).map(([, note]) => note)];
      return { set, items, notes, fits: totals.kcal <= roomFor(budget), ...totals };
    })
    .sort((a, b) => b.fits - a.fits
      || Number(a.set.limit === 'fastfood') - Number(b.set.limit === 'fastfood')
      || Number(a.set.has?.includes('fish') ?? false) - Number(b.set.has?.includes('fish') ?? false)
      || b.protein - a.protein || a.fat - b.fat);
}

// Side and salad for a main dish already taken: the three leanest that still fit.
export function addOns(menu, main, budget, excluded) {
  const allowed = (list) => list.filter((x) => !isExcluded(x, excluded));
  const found = [];
  for (const side of [...allowed(menu.sides), null]) {
    for (const salad of allowed(menu.salads)) {
      const extras = side ? [side, salad] : [salad];
      const totals = totalsOf([main.item, ...extras.map((x) => x.item)]);
      if (totals.kcal <= roomFor(budget)) {
        found.push({ name: extras.map((x) => x.item.name).join(' + '), price: Math.round(extras.reduce((s, x) => s + x.price, main.price) * 100) / 100, withSide: !!side, ...totals });
      }
    }
  }
  return found.sort((a, b) => b.withSide - a.withSide || a.fat - b.fat || b.kcal - a.kcal).slice(0, 3);
}

const swapList = (swaps, set, index) => (swaps[set.places[0]] ?? []).find((list) => list.some((d) => d.item.name === set.items[index].name));

// Dishes that can stand in for one dish of a set.
export function alternatives(swaps, set, index, excluded) {
  const list = swapList(swaps, set, index) ?? [];
  return list.filter((d) => d.item.name !== set.items[index].name && !isExcluded(d, excluded));
}

// The set with some dishes replaced: chosen is { index: dish name }.
export function swapSet(swaps, set, chosen) {
  let price = set.price;
  let has = set.has ?? [];
  let changed = false;
  const items = set.items.map((item, index) => {
    const list = chosen[index] && swapList(swaps, set, index);
    const next = list?.find((d) => d.item.name === chosen[index]);
    if (!next) return item;
    const old = list.find((d) => d.item.name === item.name);
    changed = true;
    price = price === null || old.price === null || next.price === null ? null : Math.round((price - old.price + next.price) * 100) / 100;
    has = [...new Set([...has.filter((k) => !(old.has ?? []).includes(k)), ...(next.has ?? [])])];
    return next.item;
  });
  const swapped = items.flatMap((x, n) => (x === set.items[n] ? [] : [`${set.items[n].name} → ${x.name}`]));
  return changed ? { ...set, items, price, has, swapped } : set;
}
