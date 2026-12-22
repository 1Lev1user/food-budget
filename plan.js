import {
  LIMITS,
  MEALS,
  WEEK_BUDGET,
  addEntry,
  dateKey,
  dayRecord,
  emptyState,
  limitStatus,
  mealBudget,
  setTone,
  setsFor,
  weekSpend,
} from './logic.js';

const WARN_MISSING_MEAL = 'Не найдено подходящих наборов для всех приёмов пищи';
const WARN_KCAL = 'Калории превышают лимит дня более чем на 10%';
const WARN_PROTEIN = 'Не удалось набрать 90% цели по белку';
const WARN_UNKNOWN_PRICE = 'Цена части блюд не найдена';
const WARN_REPEAT = 'Недостаточно наборов, чтобы избежать повторов подряд';
const WARN_BUDGET = 'Обеды и ужины превышают недельный бюджет';

const MAX_MEAL_CANDIDATES = 28;
const MAX_BS_PAIRS = 45;

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isValidDateKey = (str) => {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(`${str}T00:00:00`);
  return !Number.isNaN(d.getTime()) && dateKey(d) === str;
};
const resolveKey = (raw) => (isValidDateKey(raw) ? raw : dateKey(new Date()));

function shiftKey(key, days) {
  const d = new Date(`${key}T00:00:00`);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

function normalizeCtx(ctx, explicitKey) {
  const raw = ctx && typeof ctx === 'object' ? ctx : {};
  const state = raw.state && typeof raw.state === 'object' ? raw.state : emptyState();
  const sets = Array.isArray(raw.sets) ? raw.sets : [];
  const foods = Array.isArray(raw.foods) ? raw.foods : [];
  const excluded = Array.isArray(raw.excluded)
    ? raw.excluded
    : (Array.isArray(state.settings?.excluded) ? state.settings.excluded : []);
  const key = resolveKey(explicitKey ?? raw.key);
  let weekBudget = WEEK_BUDGET;
  if (isNum(raw.weekBudget) && raw.weekBudget >= 0) weekBudget = raw.weekBudget;
  else if (isNum(state.settings?.weekBudget) && state.settings.weekBudget >= 0) weekBudget = state.settings.weekBudget;
  const limitCatalog = [...foods, ...sets];
  return { state, sets, foods, excluded, key, weekBudget, limitCatalog };
}

function enrichMeal(cand) {
  if (!cand) return null;
  return {
    ...cand.set,
    kcal: cand.kcal,
    protein: cand.protein,
    fat: cand.fat,
    notes: cand.notes,
  };
}

function limitUsageOf(state, limitCatalog, key) {
  const used = {};
  for (const lim of Object.keys(LIMITS)) {
    const status = limitStatus(state, limitCatalog, { limit: lim }, key);
    used[lim] = status ? status.used : 0;
  }
  return used;
}

function remainingFromUsed(usedMap) {
  const remaining = {};
  for (const [lim, max] of Object.entries(LIMITS)) {
    remaining[lim] = Math.max(0, max - (usedMap[lim] ?? 0));
  }
  return remaining;
}

function addTop(picked, list, limit, scoreFn) {
  const sorted = [...list].sort(scoreFn);
  for (const item of sorted.slice(0, limit)) {
    picked.add(item);
  }
}

function capCandidates(candidates) {
  if (candidates.length <= MAX_MEAL_CANDIDATES) return candidates;
  const picked = new Set();
  const byPrice = (c) => (isNum(c.set.price) ? c.set.price : Infinity);
  const byRatio = (c) => (isNum(c.set.price) && c.set.price > 0 ? c.protein / c.set.price : -1);

  addTop(picked, candidates, 6, (a, b) => a.protein === b.protein ? a.kcal - b.kcal : b.protein - a.protein);
  addTop(picked, candidates, 6, (a, b) => byPrice(a) - byPrice(b) || b.protein - a.protein);
  addTop(picked, candidates, 6, (a, b) => byRatio(b) - byRatio(a));
  addTop(picked, candidates, 4, (a, b) => a.kcal - b.kcal);
  addTop(picked, candidates, 4, (a, b) => b.kcal - a.kcal);
  for (const item of candidates) {
    if (picked.size >= MAX_MEAL_CANDIDATES) break;
    picked.add(item);
  }
  return [...picked];
}

function candidatesForMeal({ state, sets, excluded, key, meal, remainingLimits, avoidIds }) {
  const budgetState = { ...state, entries: [] };
  const budget = mealBudget(budgetState, meal, key, 0);
  const legal = setsFor(sets, { meal, budget, excluded, key })
    .filter((c) => !c.set.limit || (remainingLimits[c.set.limit] ?? 0) > 0);

  if (!legal.length) return { pool: [null], unavoidableRepeat: false };

  let chosen = legal;
  let unavoidableRepeat = false;
  if (avoidIds && avoidIds.size > 0) {
    const fresh = legal.filter((c) => !c.set.id || !avoidIds.has(c.set.id));
    if (fresh.length > 0) chosen = fresh;
    else unavoidableRepeat = true;
  }

  return { pool: capCandidates(chosen), unavoidableRepeat };
}

function respectsLimits(items, remainingLimits) {
  let counts = null;
  for (const c of items) {
    const lim = c?.set?.limit;
    if (!lim || !LIMITS[lim]) continue;
    counts ??= {};
    counts[lim] = (counts[lim] ?? 0) + 1;
    if (counts[lim] > (remainingLimits[lim] ?? 0)) return false;
  }
  return true;
}

function pairBS(bPool, sPool, remainingLimits) {
  const pairs = [];
  for (const b of bPool) {
    for (const s of sPool) {
      if (!respectsLimits([b, s], remainingLimits)) continue;
      const kcal = (b?.kcal ?? 0) + (s?.kcal ?? 0);
      const protein = round1((b?.protein ?? 0) + (s?.protein ?? 0));
      const fat = round1((b?.fat ?? 0) + (s?.fat ?? 0));
      const price = round2((isNum(b?.set?.price) ? b.set.price : 0) + (isNum(s?.set?.price) ? s.set.price : 0));
      const count = (b ? 1 : 0) + (s ? 1 : 0);
      const unknownPrice = (b && !isNum(b.set.price)) || (s && !isNum(s.set.price)) ? 1 : 0;
      const limitedCount = (b?.set?.limit ? 1 : 0) + (s?.set?.limit ? 1 : 0);
      const badToneCount = (b && setTone(b.set, b) === 'bad' ? 1 : 0) + (s && setTone(s.set, s) === 'bad' ? 1 : 0);
      pairs.push({ b, s, kcal, protein, fat, price, count, unknownPrice, limitedCount, badToneCount });
    }
  }
  if (pairs.length <= MAX_BS_PAIRS) return pairs;
  const kept = new Set();
  addTop(kept, pairs, 15, (x, y) => y.protein - x.protein || x.kcal - y.kcal);
  addTop(kept, pairs, 12, (x, y) => x.kcal - y.kcal || y.protein - x.protein);
  addTop(kept, pairs, 10, (x, y) => x.unknownPrice - y.unknownPrice || x.price - y.price || y.protein - x.protein);
  addTop(kept, pairs, 8, (x, y) => x.badToneCount - y.badToneCount || y.protein - x.protein);
  return [...kept];
}

function isBetter(a, b, preferCheapest) {
  if (!b) return true;
  if (a.mealsCount !== b.mealsCount) return a.mealsCount > b.mealsCount;
  if (a.fitsKcal !== b.fitsKcal) return a.fitsKcal > b.fitsKcal;
  if (!a.fitsKcal && a.kcal !== b.kcal) return a.kcal < b.kcal;
  if (a.fitsProtein !== b.fitsProtein) return a.fitsProtein > b.fitsProtein;
  if (!a.fitsProtein && a.protein !== b.protein) return a.protein > b.protein;
  if (a.noUnknownMainPrice !== b.noUnknownMainPrice) return a.noUnknownMainPrice > b.noUnknownMainPrice;
  if (a.fitsMoney !== b.fitsMoney) return a.fitsMoney > b.fitsMoney;
  if (a.distinctMain !== b.distinctMain) return a.distinctMain > b.distinctMain;
  if (a.limitedCount !== b.limitedCount) return a.limitedCount < b.limitedCount;
  if ((preferCheapest || !a.fitsMoney) && a.ldPrice !== b.ldPrice) return a.ldPrice < b.ldPrice;
  if (a.badToneCount !== b.badToneCount) return a.badToneCount < b.badToneCount;
  if (a.kcalDiff !== b.kcalDiff) return a.kcalDiff < b.kcalDiff;
  if (a.underLimit !== b.underLimit) return a.underLimit > b.underLimit;
  if (a.ldPrice !== b.ldPrice) return a.ldPrice < b.ldPrice;
  if (a.totalPrice !== b.totalPrice) return a.totalPrice < b.totalPrice;
  if (a.protein !== b.protein) return a.protein > b.protein;
  return a.fat < b.fat;
}

function chooseBestDay({ state, sets, excluded, key, remainingLimits, dayMoneyTarget, avoidIds, preferCheapest }) {
  const rec = dayRecord(state, key);
  const maxKcal = round1(rec.limit * 1.1);
  const minProtein = round1(rec.proteinTarget * 0.9);

  const byMeal = {};
  let hadUnavoidableRepeat = false;
  for (const meal of MEALS) {
    const res = candidatesForMeal({ state, sets, excluded, key, meal, remainingLimits, avoidIds });
    byMeal[meal] = res.pool;
    if (res.unavoidableRepeat) hadUnavoidableRepeat = true;
  }

  const bsPairs = pairBS(byMeal.breakfast, byMeal.snack, remainingLimits);
  let best = null;

  for (const l of byMeal.lunch) {
    for (const d of byMeal.dinner) {
      if (!respectsLimits([l, d], remainingLimits)) continue;
      const distinctMain = !(l && d && l.set.id && d.set.id && l.set.id === d.set.id) ? 1 : 0;
      const unknownMainPrice = (l && !isNum(l.set.price)) || (d && !isNum(d.set.price));
      const noUnknownMainPrice = unknownMainPrice ? 0 : 1;
      const ldPrice = round2((isNum(l?.set?.price) ? l.set.price : 0) + (isNum(d?.set?.price) ? d.set.price : 0));
      const fitsMoney = !unknownMainPrice && ldPrice <= dayMoneyTarget ? 1 : 0;
      const ldKcal = (l?.kcal ?? 0) + (d?.kcal ?? 0);
      const ldProtein = (l?.protein ?? 0) + (d?.protein ?? 0);
      const ldFat = (l?.fat ?? 0) + (d?.fat ?? 0);
      const ldCount = (l ? 1 : 0) + (d ? 1 : 0);
      const ldLimited = (l?.set?.limit ? 1 : 0) + (d?.set?.limit ? 1 : 0);
      const ldBad = (l && setTone(l.set, l) === 'bad' ? 1 : 0) + (d && setTone(d.set, d) === 'bad' ? 1 : 0);

      for (const bs of bsPairs) {
        if (!respectsLimits([bs.b, bs.s, l, d], remainingLimits)) continue;
        const kcal = Math.round(bs.kcal + ldKcal);
        const protein = round1(bs.protein + ldProtein);
        const fat = round1(bs.fat + ldFat);
        const totalPrice = round2(bs.price + ldPrice);
        const cand = {
          b: bs.b,
          s: bs.s,
          l,
          d,
          kcal,
          protein,
          fat,
          ldPrice,
          totalPrice,
          mealsCount: bs.count + ldCount,
          fitsKcal: kcal <= maxKcal ? 1 : 0,
          fitsProtein: protein >= minProtein ? 1 : 0,
          noUnknownMainPrice,
          fitsMoney,
          distinctMain,
          limitedCount: bs.limitedCount + ldLimited,
          badToneCount: bs.badToneCount + ldBad,
          kcalDiff: Math.abs(kcal - rec.limit),
          underLimit: kcal <= rec.limit ? 1 : 0,
        };
        if (isBetter(cand, best, preferCheapest)) best = cand;
      }
    }
  }

  const meals = {
    breakfast: enrichMeal(best?.b ?? null),
    lunch: enrichMeal(best?.l ?? null),
    dinner: enrichMeal(best?.d ?? null),
    snack: enrichMeal(best?.s ?? null),
  };
  const chosenList = MEALS.map((m) => meals[m]).filter(Boolean);
  const kcal = best?.kcal ?? 0;
  const protein = best?.protein ?? 0;
  const price = best?.totalPrice ?? 0;
  const ldPrice = best?.ldPrice ?? 0;

  const warnings = [];
  if (chosenList.length < 4) warnings.push(WARN_MISSING_MEAL);
  if (kcal > maxKcal) warnings.push(WARN_KCAL);
  if (sets.length > 0 && protein < minProtein) warnings.push(WARN_PROTEIN);
  if (chosenList.some((m) => !isNum(m.price))) warnings.push(WARN_UNKNOWN_PRICE);
  if (hadUnavoidableRepeat) warnings.push(WARN_REPEAT);

  return {
    day: { meals, kcal, protein, price, warnings },
    ldPrice,
    fitsKcal: kcal <= maxKcal,
    fitsProtein: sets.length === 0 || protein >= minProtein,
  };
}

function addWarning(day, text) {
  if (!day.warnings.includes(text)) day.warnings.push(text);
}

export function planDay(ctx) {
  const { state, sets, excluded, key, weekBudget, limitCatalog } = normalizeCtx(ctx);
  const used = limitUsageOf(state, limitCatalog, key);
  const remainingLimits = remainingFromUsed(used);
  const priorSpend = weekSpend(state, key);
  const dayMoneyTarget = Math.max(0, round2((weekBudget - priorSpend) / 7));

  const { day, ldPrice } = chooseBestDay({
    state,
    sets,
    excluded,
    key,
    remainingLimits,
    dayMoneyTarget,
    avoidIds: null,
    preferCheapest: false,
  });

  if (round2(priorSpend + ldPrice) > weekBudget) addWarning(day, WARN_BUDGET);
  return day;
}

function appendDayEntries(state, key, meals) {
  const at = new Date(`${key}T12:00:00`);
  let next = state;
  for (const meal of MEALS) {
    const m = meals[meal];
    if (!m) continue;
    next = addEntry(
      next,
      {
        itemId: m.id ?? null,
        name: m.name,
        kcal: m.kcal,
        protein: m.protein,
        factor: 1,
        meal,
        ...(m.limit && { limit: m.limit }),
        ...(isNum(m.price) && { price: m.price }),
      },
      at,
    );
  }
  return next;
}

function runWeekPass({ state, sets, excluded, start, weekBudget, limitCatalog, initialLimitUsed, preferCheapest }) {
  let simState = state;
  let prevDayIds = new Set();
  const plannedLimitUsed = {};
  for (const lim of Object.keys(LIMITS)) plannedLimitUsed[lim] = 0;

  let spentSoFar = 0;
  let allFitKcal = true;
  let allFitProtein = true;
  const days = [];

  for (let i = 0; i < 7; i++) {
    const dayKey = shiftKey(start, i);
    const rollingUsed = limitUsageOf(simState, limitCatalog, dayKey);
    const effectiveUsed = {};
    for (const lim of Object.keys(LIMITS)) {
      effectiveUsed[lim] = Math.max(rollingUsed[lim], initialLimitUsed[lim] + plannedLimitUsed[lim]);
    }
    const remainingLimits = remainingFromUsed(effectiveUsed);
    const daysLeft = 7 - i;
    const dayMoneyTarget = Math.max(0, round2((weekBudget - spentSoFar) / daysLeft));

    const { day, ldPrice, fitsKcal, fitsProtein } = chooseBestDay({
      state: simState,
      sets,
      excluded,
      key: dayKey,
      remainingLimits,
      dayMoneyTarget,
      avoidIds: prevDayIds,
      preferCheapest,
    });

    if (!fitsKcal) allFitKcal = false;
    if (!fitsProtein) allFitProtein = false;

    simState = appendDayEntries(simState, dayKey, day.meals);
    spentSoFar = round2(spentSoFar + ldPrice);

    const nextIds = new Set();
    for (const meal of MEALS) {
      const m = day.meals[meal];
      if (!m) continue;
      if (m.id) nextIds.add(m.id);
      if (m.limit && Object.hasOwn(plannedLimitUsed, m.limit)) plannedLimitUsed[m.limit] += 1;
    }
    prevDayIds = nextIds;

    if (spentSoFar > weekBudget || weekSpend(simState, dayKey) > weekBudget) {
      addWarning(day, WARN_BUDGET);
    }

    days.push(day);
  }

  return {
    days,
    totalLdSpend: spentSoFar,
    hasBudgetWarning: days.some((d) => d.warnings.includes(WARN_BUDGET)),
    allFitKcal,
    allFitProtein,
  };
}

export function planWeek(ctx, startKey) {
  const { state, sets, excluded, key: start, weekBudget, limitCatalog } = normalizeCtx(ctx, startKey);
  const initialLimitUsed = limitUsageOf(state, limitCatalog, start);
  const shared = { state, sets, excluded, start, weekBudget, limitCatalog, initialLimitUsed };

  const pass1 = runWeekPass({ ...shared, preferCheapest: false });
  if (pass1.totalLdSpend <= weekBudget && !pass1.hasBudgetWarning) return pass1.days;

  const pass2 = runWeekPass({ ...shared, preferCheapest: true });
  const keepsGoals = (!pass1.allFitKcal || pass2.allFitKcal) && (!pass1.allFitProtein || pass2.allFitProtein);
  const improvesSpend = (pass2.totalLdSpend <= weekBudget && pass1.totalLdSpend > weekBudget)
    || pass2.totalLdSpend < pass1.totalLdSpend;
  return keepsGoals && improvesSpend ? pass2.days : pass1.days;
}
