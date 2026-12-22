import {
  dateKey,
  dayTotals,
  emptyState,
  isCooked,
  isExcluded,
  limitStatus,
  mealBudget,
  setTone,
  setsFor,
} from './logic.js';

const HOUR_MS = 3600_000;
const DAY_MS = 24 * HOUR_MS;
const MEAL_DEFAULT_HOUR = { breakfast: 9, lunch: 13, snack: 16, dinner: 19 };

const SALAD_RE = /салат|salāt|salad/i;
const SOUP_RE = /суп|zup|miso|мисо|рамен|ramen|фо\b|pho\b/i;
const MAIN_PROTEIN_RE = /куриц|курин|cāļ|vist|индей|tītar|свин|c[uū]kga|говяд|мясн|котлет|шашлык|филе|рыб|лосос|тун|треск|минта|кревет|maki|суши|утк|pīl|chicken|turkey|pork|beef|fish|salmon|tuna/i;
const SIDE_RE = /картоф|kartup|рис|rīsi|греч|пюре|батат|batāt|рагу|ragū|овощ|брокколи|капуст|булгур|кускус|нут|фасол|хлеб|тост|суп|zup|miso|мисо|яблок|банан|banān/i;

const PLACE_ALIASES = {
  lido: 'lido',
  rimi: 'rimi',
  bistro: 'bistro',
  'бистро 3 эт.': 'bistro',
  ganbei: 'ganbei',
  'gan bei': 'ganbei',
  cili: 'cili',
  'čili pizza': 'cili',
  hesburger: 'hesburger',
  cafe: 'cafe',
  кафе: 'cafe',
  delivery: 'delivery',
  доставка: 'delivery',
  home: 'home',
  дом: 'home',
  'готовлю дома': 'home',
};

// Priority order ensures specific proteins (e.g. chicken) win over generic words (e.g. gaļas, egg rice).
const INGREDIENT_PATTERNS = [
  ['chicken', /куриц|курин|курят|cāļ|vist|chicken/i],
  ['turkey', /индей|tītar|turkey/i],
  ['duck', /утк|утин|pīl|duck/i],
  ['pork', /свин|бекон|ветчин|c[uū]kga|šķiņķ|bekon|pork/i],
  ['fish', /рыб|лосос|тун[ечц]|треск|минта|кревет|суши|нигири|хосомаки|урамаки|маки|гункан|сашими|garnel|zivs|tunc|tunziv|tunč|menc|mintaj|\blasis?\b|laša|maki|sushi|fish|salmon|tuna|prawn/i],
  ['beef', /говяд|телят|мясн|бургер|фрикадельк|liellop|frikadeļ|burger|beef/i],
  ['egg', /омлет|яйц|яич|olas|omlet|egg/i],
  ['dairy', /творо[гж]|йогурт|кефир|сырник|\bskyr\b|скир|biezpien|m[aā]jas\s+sier|jogurt|yogh?urt/i],
  ['oats', /овсян|auzu\s+pārsl|oats/i],
  ['legumes', /\bнут\b|фасол|чечевиц|chickpea|bean/i],
];

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
const sum = (items, field) => round1(items.reduce((total, item) => total + (Number(item[field]) || 0), 0));
const totalsOf = (items) => ({
  kcal: Math.round(sum(items, 'kcal')),
  protein: sum(items, 'protein'),
  fat: sum(items, 'fat'),
});
const normText = (s) => String(s ?? '').trim().toLowerCase();
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function emptyWithWhy(why) {
  const result = [];
  Object.defineProperty(result, 'why', { value: why, enumerable: false });
  return result;
}

function normPlace(place) {
  const key = normText(place);
  if (!key) return '';
  return PLACE_ALIASES[key] ?? key;
}

function normalizeMain(main) {
  if (!main || typeof main !== 'object') return null;
  let items;
  if (main.item && typeof main.item === 'object') {
    items = [main.item];
  } else if (Array.isArray(main.items) && main.items.length) {
    items = main.items.filter((x) => x && typeof x === 'object');
  } else if (isNum(main.kcal)) {
    items = [{
      name: main.name ?? '',
      grams: main.grams ?? null,
      kcal: main.kcal,
      protein: Number(main.protein) || 0,
      fat: Number(main.fat) || 0,
    }];
  } else {
    return null;
  }
  if (!items.length || !items.every((x) => isNum(x.kcal))) return null;
  const totals = totalsOf(items);
  return {
    id: main.id ?? null,
    name: main.name ?? items[0].name ?? '',
    items,
    totals,
    price: isNum(main.price) ? main.price : null,
    names: new Set([main.name, ...items.map((x) => x.name)].filter(Boolean).map(normText)),
  };
}

function resolvePlaces(main, normMain, sets, swaps) {
  const found = new Set();
  if (Array.isArray(main.places)) {
    for (const p of main.places) {
      const k = normPlace(p);
      if (k) found.add(k);
    }
  }
  if (main.place) {
    const k = normPlace(main.place);
    if (k) found.add(k);
  }
  if (!found.size) {
    if (typeof main.id === 'string' && /^(?:lm-|lido)/i.test(main.id)) {
      found.add('lido');
    }
    for (const [placeKey, groups] of Object.entries(swaps)) {
      const matched = (groups ?? []).some((group) =>
        (group ?? []).some((d) => normMain.names.has(normText(d?.item?.name)))
      );
      if (matched) found.add(normPlace(placeKey));
    }
    if (!found.size) {
      for (const s of sets) {
        const matched = normMain.names.has(normText(s?.name))
          || (s?.items ?? []).some((it) => normMain.names.has(normText(it?.name)));
        if (matched) {
          for (const p of s.places ?? []) {
            const k = normPlace(p);
            if (k) found.add(k);
          }
        }
      }
    }
  }
  return [...found];
}

function toItem(entry) {
  const src = entry.item ?? entry;
  return {
    name: src.name,
    grams: src.grams ?? null,
    kcal: Number(src.kcal) || 0,
    protein: Number(src.protein) || 0,
    fat: Number(src.fat) || 0,
  };
}

function collectCandidates({ foods, sets, swaps, salads }) {
  const list = [];
  const push = (kind, places, item, extra = {}) => {
    if (!item || !item.name || !isNum(item.kcal) || item.kcal <= 0) return;
    list.push({
      kind,
      places: [...new Set((places ?? []).map(normPlace).filter(Boolean))],
      item,
      price: isNum(extra.price) ? extra.price : null,
      has: extra.has,
      removable: extra.removable,
      limit: extra.limit,
      id: extra.id ?? null,
    });
  };

  // Precompute names of set items sitting at set.side so swap groups can be recognized as sides.
  const sideNamesByPlace = new Map();
  for (const s of sets) {
    if (typeof s?.side === 'number' && s.items?.[s.side]) {
      const sideName = normText(s.items[s.side].name);
      for (const p of s.places ?? []) {
        const k = normPlace(p);
        if (!sideNamesByPlace.has(k)) sideNamesByPlace.set(k, new Set());
        sideNamesByPlace.get(k).add(sideName);
      }
    }
  }

  for (const [rawPlace, groups] of Object.entries(swaps)) {
    const placeKey = normPlace(rawPlace);
    const knownSides = sideNamesByPlace.get(placeKey) ?? new Set();
    for (const group of groups ?? []) {
      const entries = (group ?? []).filter((d) => d?.item?.name && isNum(d.item.kcal));
      if (!entries.length) continue;
      const isSetSideGroup = entries.some((d) => knownSides.has(normText(d.item.name)));
      const saladCount = entries.filter((d) => SALAD_RE.test(d.item.name)).length;
      const isSaladGroup = !isSetSideGroup && saladCount >= entries.length / 2;
      for (const d of entries) {
        const item = toItem(d);
        const name = item.name;
        const extra = { price: d.price, has: d.has, removable: d.removable, limit: d.limit, id: d.id };
        if (isSetSideGroup) {
          push('side', [placeKey], item, extra);
        } else if (isSaladGroup && SALAD_RE.test(name) && item.protein < 20) {
          push('salad', [placeKey], item, extra);
        } else if (SIDE_RE.test(name) && (SOUP_RE.test(name) || !MAIN_PROTEIN_RE.test(name))) {
          push('side', [placeKey], item, extra);
        }
      }
    }
  }

  for (const s of sets) {
    if (typeof s?.side !== 'number' || !s.items) continue;
    const places = s.places ?? [];
    const sideItem = s.items[s.side];
    if (sideItem) {
      push('side', places, toItem(sideItem), { removable: s.removable, limit: s.limit });
    }
    const saladItem = s.items[s.side + 1];
    if (saladItem && SALAD_RE.test(saladItem.name)) {
      push('salad', places, toItem(saladItem), { removable: s.removable, limit: s.limit });
    }
  }

  for (const f of foods) {
    if (!f || isCooked(f) || !isNum(f.kcal) || f.kcal <= 10) continue;
    const places = f.place ? [f.place] : [];
    const extra = { price: f.price, has: f.has, removable: f.removable, limit: f.limit, id: f.id };
    if (SALAD_RE.test(f.name) && (Number(f.protein) || 0) < 20) {
      push('salad', places, toItem(f), extra);
    } else if (SIDE_RE.test(f.name) && (SOUP_RE.test(f.name) || !MAIN_PROTEIN_RE.test(f.name)) && (Number(f.protein) || 0) < 20) {
      push('side', places, toItem(f), extra);
    }
  }

  for (const s of salads) {
    if (!s?.item) continue;
    push('salad', s.places ?? [], toItem(s), {
      price: s.price,
      has: s.has,
      removable: s.removable,
      limit: s.limit,
      id: s.id,
    });
  }

  return list;
}

function dedupeCandidates(list) {
  const byName = new Map();
  for (const cand of list) {
    const k = normText(cand.item.name);
    const prev = byName.get(k);
    if (!prev || (prev.price === null && cand.price !== null)) {
      byName.set(k, cand);
    }
  }
  return [...byName.values()];
}

function whyComplete(extras, totals) {
  if (extras.length >= 2) {
    return totals.fat <= 20 ? 'Гарнир и салат, мало жира' : 'Гарнир и салат в остаток дня';
  }
  const extraProtein = sum(extras.map((e) => e.item), 'protein');
  const extraFat = sum(extras.map((e) => e.item), 'fat');
  if (extraProtein >= 10) return 'Добавит белка и влезает в лимит';
  if (extraFat <= 5) return 'Лёгкое дополнение, мало жира';
  return 'Влезает в остаток дня';
}

export function completeWith(main, ctx) {
  const normMain = normalizeMain(main);
  if (!normMain) return [];

  const context = ctx && typeof ctx === 'object' ? ctx : {};
  const state = context.state ?? null;
  const safeState = state ?? emptyState();
  const foods = Array.isArray(context.foods) ? context.foods : [];
  const sets = Array.isArray(context.sets) ? context.sets : [];
  const swaps = context.swaps && typeof context.swaps === 'object' ? context.swaps : {};
  const salads = Array.isArray(context.salads) ? context.salads : [];
  const excluded = Array.isArray(context.excluded) ? context.excluded : [];
  const key = context.key || dateKey(new Date());

  const budget = isNum(context.budget)
    ? Math.max(0, context.budget)
    : state
      ? Math.max(0, dayTotals(state, key).leftKcal)
      : 0;
  const maxKcal = budget * 1.1;

  if (budget <= 0 || normMain.totals.kcal > maxKcal) {
    return emptyWithWhy('Основное блюдо уже превышает остаток калорий');
  }

  const mainPlaces = resolvePlaces(main, normMain, sets, swaps);
  const allCandidates = collectCandidates({ foods, sets, swaps, salads });
  const placeMatches = mainPlaces.length
    ? allCandidates.filter((c) => c.places.some((p) => mainPlaces.includes(p)))
    : [];
  // Keep candidates scoped to the main's place when that place has any candidates (even if all are excluded).
  const pool = placeMatches.length ? placeMatches : allCandidates;

  const limitCatalog = [...foods, ...sets];
  const allowed = pool.filter((c) => {
    if (normMain.id && c.id && c.id === normMain.id) return false;
    if (normMain.names.has(normText(c.item.name))) return false;
    if (isExcluded(c, excluded)) return false;
    if (c.limit && limitStatus(safeState, limitCatalog, c, key)?.nextKey) return false;
    return true;
  });

  const sides = dedupeCandidates(allowed.filter((c) => c.kind === 'side'));
  const saladList = dedupeCandidates(allowed.filter((c) => c.kind === 'salad'));

  const combos = [];
  for (const side of sides) {
    for (const salad of saladList) {
      if (normText(side.item.name) !== normText(salad.item.name)) {
        combos.push([side, salad]);
      }
    }
  }
  for (const salad of saladList) combos.push([salad]);
  for (const side of sides) combos.push([side]);

  const byComboName = new Map();
  for (const extras of combos) {
    const totals = totalsOf([...normMain.items, ...extras.map((e) => e.item)]);
    if (totals.kcal > maxKcal) continue;
    const name = extras.map((e) => e.item.name).join(' + ');
    const priceKnown = normMain.price !== null && extras.every((e) => e.price !== null);
    const price = priceKnown ? round2(extras.reduce((s, e) => s + e.price, normMain.price)) : null;
    const option = {
      name,
      items: extras.map((e) => e.item),
      price,
      kcal: totals.kcal,
      protein: totals.protein,
      fat: totals.fat,
      why: whyComplete(extras, totals),
      isCombo: Number(extras.length === 2),
      limited: Number(extras.some((e) => Boolean(e.limit))),
      lean: Number(totals.fat <= 20),
    };
    const prev = byComboName.get(name);
    if (!prev || (prev.price === null && option.price !== null)) {
      byComboName.set(name, option);
    }
  }

  const ranked = [...byComboName.values()].sort((a, b) =>
    b.isCombo - a.isCombo
    || a.limited - b.limited
    || b.lean - a.lean
    || a.fat - b.fat
    || b.protein - a.protein
    || Number(b.price !== null) - Number(a.price !== null)
    || b.kcal - a.kcal
  );

  if (!ranked.length) {
    return emptyWithWhy('Ничего не подходит под остаток калорий и ограничения');
  }

  return ranked.slice(0, 3).map(({ name, items, price, kcal, protein, fat, why }) => ({
    name,
    items,
    price,
    kcal,
    protein,
    fat,
    why,
  }));
}

function inferNextMeal(hour) {
  if (!isNum(hour)) return 'dinner';
  if (hour < 11) return 'breakfast';
  if (hour < 16) return 'lunch';
  return hour < 18 ? 'snack' : 'dinner';
}

function matchIngredientText(text) {
  if (!text) return null;
  for (const [key, pattern] of INGREDIENT_PATTERNS) {
    if (pattern.test(text)) return key;
  }
  return null;
}

function mainIngredient(target) {
  if (!target || typeof target !== 'object') return null;
  const candidates = [
    target.items?.[0]?.name,
    target.name,
    ...(Array.isArray(target.has) ? target.has : []),
  ];
  for (const text of candidates) {
    const found = matchIngredientText(text);
    if (found) return found;
  }
  return null;
}

function collectRecentIngredients(state, targetKey, targetMeal, hour, setsById, foodsById) {
  const entries = Array.isArray(state?.entries) ? state.entries : [];
  if (!entries.length) return new Set();

  let refMs;
  if (isNum(hour)) {
    refMs = new Date(`${targetKey}T00:00:00`).getTime() + hour * HOUR_MS;
  } else {
    const defaultMs = new Date(`${targetKey}T00:00:00`).getTime() + (MEAL_DEFAULT_HOUR[targetMeal] ?? 20) * HOUR_MS;
    const sameDayTimes = entries
      .filter((e) => e.date === targetKey)
      .map((e) => Date.parse(e.at))
      .filter(Number.isFinite);
    refMs = sameDayTimes.length ? Math.max(defaultMs, ...sameDayTimes) : defaultMs;
  }

  const fromMs = refMs - DAY_MS;
  const toMs = refMs + HOUR_MS;
  const recent = new Set();

  for (const entry of entries) {
    const ts = Date.parse(entry?.at);
    const inWindow = Number.isFinite(ts) ? (ts >= fromMs && ts <= toMs) : entry?.date === targetKey;
    if (!inWindow) continue;
    const linked = (entry.itemId && (setsById.get(entry.itemId) ?? foodsById.get(entry.itemId))) || null;
    const ing = mainIngredient(linked) ?? mainIngredient(entry);
    if (ing) recent.add(ing);
  }

  return recent;
}

export function nextMeal(state, key, meal, ctx) {
  const context = ctx && typeof ctx === 'object' ? ctx : {};
  const safeState = state ?? context.state ?? emptyState();
  const targetKey = key || context.key || dateKey(new Date());
  const hour = isNum(context.hour) ? context.hour : undefined;
  const targetMeal = meal || inferNextMeal(hour);
  const excluded = Array.isArray(context.excluded) ? context.excluded : [];
  const sets = Array.isArray(context.sets) ? context.sets : [];
  const foods = Array.isArray(context.foods) ? context.foods : [];

  const budget = mealBudget(safeState, targetMeal, targetKey, hour ?? 0);
  const proteinGap = dayTotals(safeState, targetKey).leftProtein;

  const setsById = new Map(sets.filter((s) => s?.id).map((s) => [s.id, s]));
  const foodsById = new Map(foods.filter((f) => f?.id).map((f) => [f.id, f]));
  const recentIngredients = collectRecentIngredients(safeState, targetKey, targetMeal, hour, setsById, foodsById);
  const limitCatalog = [...foods, ...sets];

  const picks = setsFor(sets, { meal: targetMeal, budget, excluded, key: targetKey })
    .filter((r) => r.fits && budget > 0)
    .filter((r) => !limitStatus(safeState, limitCatalog, r.set, targetKey)?.nextKey)
    .filter((r) => {
      const ing = mainIngredient(r.set);
      return !ing || !recentIngredients.has(ing);
    })
    .filter((r) => (proteinGap > 0 ? r.protein > 0 : true))
    .sort((a, b) =>
      Number(Boolean(a.set.limit)) - Number(Boolean(b.set.limit))
      || Number(setTone(a.set, a) === 'bad') - Number(setTone(b.set, b) === 'bad')
      || Math.min(b.protein, proteinGap || b.protein) - Math.min(a.protein, proteinGap || a.protein)
      || b.protein - a.protein
      || a.fat - b.fat
    )
    .slice(0, 3)
    .map((r) => ({
      ...r.set,
      kcal: r.kcal,
      protein: r.protein,
      fat: r.fat,
      notes: r.notes,
    }));

  return {
    meal: targetMeal,
    budget,
    proteinGap,
    picks,
  };
}
