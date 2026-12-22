import { planDay, planWeek } from '../plan.js';
import { setPlanned } from '../shopping.js';
import {
  MEALS,
  WEEK_BUDGET,
  allFoods,
  dateKey,
  dayRecord,
  emptyState,
  limitStatus,
  mealBudget,
  setTone,
  setsFor,
  weekSpend,
} from '../logic.js';
import { CATALOG } from '../catalog.js';
import { DEFAULT_EXCLUDED, PLACES, SETS } from '../sets.js';
import { BREAKFAST } from '../data/breakfast.js';
import { DINNER_READY } from '../data/dinner-ready.js';
import { DINNER_DELIVERY } from '../data/dinner-delivery.js';
import { RECIPES } from '../data/recipes.js';
import { createTile } from '../tile.js';

export const MEAL_LABELS = {
  breakfast: 'Завтрак',
  lunch: 'Обед',
  dinner: 'Ужин',
  snack: 'Перекус',
};

const WARN_MISSING_MEAL = 'Не найдено подходящих наборов для всех приёмов пищи';
const WARN_KCAL = 'Калории превышают лимит дня более чем на 10%';
const WARN_PROTEIN = 'Не удалось набрать 90% цели по белку';
const WARN_UNKNOWN_PRICE = 'Цена части блюд не найдена';

const PLACE_LABELS = {
  ...PLACES,
  maxima: 'Maxima',
  home: 'Дома',
  origo: 'Origo',
};

const controllers = new WeakMap();

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
export const formatEuro = (price) => (isNum(price)
  ? `${price.toFixed(2).replace('.', ',').replace(',00', '')}\u00a0€`
  : 'цена\u00a0не\u00a0найдена');

export const SHOP_BREAKFAST_IDS = new Set([
  ...BREAKFAST.map((b) => b.id),
  ...SETS.filter((s) => s.meals.includes('breakfast') && s.places.some((p) => p === 'rimi' || p === 'maxima'))
    .map((s) => s.id),
]);

export function isShopBreakfast(id) {
  return typeof id === 'string' && SHOP_BREAKFAST_IDS.has(id);
}

export function shiftDateKey(dayStr, days) {
  const d = new Date(`${dayStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function normalizePlace(raw) {
  const p = String(raw ?? '').trim().toLowerCase();
  if (!p) return '';
  if (p === 'rimi') return 'rimi';
  if (p === 'maxima') return 'maxima';
  if (p.includes('lido')) return 'lido';
  if (p.includes('gan bei')) return 'ganbei';
  if (p.includes('cili') || p.includes('čili')) return 'cili';
  if (p.includes('bistro') || p.includes('бистро')) return 'bistro';
  if (p.includes('delivery') || p.includes('достав')) return 'delivery';
  if (p.includes('home') || p.includes('дом')) return 'home';
  return 'origo';
}

function toSetEntry(item, meals, places) {
  return {
    id: item.id,
    name: item.name,
    price: isNum(item.price) ? item.price : null,
    places,
    placeLabel: item.place,
    meals,
    items: [{
      name: item.name,
      grams: item.grams ?? 0,
      kcal: Number(item.kcal) || 0,
      protein: Number(item.protein) || 0,
      fat: Number(item.fat) || 0,
    }],
    source: item.source ?? { kind: 'estimate', url: null },
    ...(item.has && { has: item.has }),
    ...(item.removable && { removable: item.removable }),
    ...(item.limit && { limit: item.limit }),
  };
}

export function dataAsSets() {
  return [
    ...BREAKFAST.map((b) => toSetEntry(b, ['breakfast'], [normalizePlace(b.place)])),
    ...DINNER_READY.map((d) => toSetEntry(d, ['dinner'], [normalizePlace(d.place)])),
    ...DINNER_DELIVERY.map((d) => toSetEntry(d, ['dinner'], ['delivery'])),
    ...RECIPES.map((r) => toSetEntry(r, ['dinner'], ['home'])),
  ];
}

export function buildPlanContext({ state, excluded, key, weekBudget } = {}) {
  const safeState = state && typeof state === 'object' ? state : emptyState();
  const safeExcluded = Array.isArray(excluded)
    ? excluded
    : (Array.isArray(safeState.settings?.excluded) ? safeState.settings.excluded : DEFAULT_EXCLUDED);
  const safeBudget = isNum(weekBudget) && weekBudget >= 0
    ? weekBudget
    : (isNum(safeState.settings?.weekBudget) ? safeState.settings.weekBudget : WEEK_BUDGET);

  const planBaseSets = SETS
    .map((s) => (s.meals.includes('breakfast') && !SHOP_BREAKFAST_IDS.has(s.id)
      ? { ...s, meals: s.meals.filter((m) => m !== 'breakfast') }
      : s))
    .filter((s) => s.meals.length > 0);

  return {
    state: safeState,
    sets: [...planBaseSets, ...dataAsSets()],
    foods: [...allFoods(CATALOG, safeState), ...BREAKFAST, ...DINNER_READY, ...DINNER_DELIVERY, ...RECIPES],
    excluded: safeExcluded,
    key: key || dateKey(new Date()),
    weekBudget: safeBudget,
  };
}

export function mealPlaceLabel(meal) {
  if (!meal) return '';
  if (typeof meal.placeLabel === 'string' && meal.placeLabel.trim()) return meal.placeLabel;
  if (Array.isArray(meal.places) && meal.places.length) {
    return meal.places.map((p) => PLACE_LABELS[p] ?? p).join(', ');
  }
  return '';
}

export function mealSwapCandidates(ctx, mealType, currentId, dayStr) {
  const safeCtx = ctx && typeof ctx === 'object' ? ctx : buildPlanContext();
  const safeState = safeCtx.state ?? emptyState();
  const targetDay = dayStr || safeCtx.key || dateKey(new Date());
  const budget = mealBudget({ ...safeState, entries: [] }, mealType, targetDay, 0);
  const sets = Array.isArray(safeCtx.sets) ? safeCtx.sets : [];
  const foods = Array.isArray(safeCtx.foods) ? safeCtx.foods : [];
  const excluded = Array.isArray(safeCtx.excluded) ? safeCtx.excluded : [];
  const limitCatalog = [...foods, ...sets];

  return setsFor(sets, { meal: mealType, budget, excluded, key: targetDay })
    .filter((c) => c.set.id !== currentId)
    .filter((c) => !limitStatus(safeState, limitCatalog, c.set, targetDay)?.nextKey)
    .map((c) => ({
      ...c.set,
      kcal: c.kcal,
      protein: c.protein,
      fat: c.fat,
      notes: c.notes,
      fits: c.fits,
      tone: setTone(c.set, c),
    }))
    .sort((a, b) =>
      Number(b.fits) - Number(a.fits)
      || Number(Boolean(a.limit)) - Number(Boolean(b.limit))
      || Number(b.tone === 'good') - Number(a.tone === 'good')
      || Number(a.tone === 'bad') - Number(b.tone === 'bad')
      || b.protein - a.protein
      || a.fat - b.fat)
    .slice(0, 24);
}

export function replacePlanMeal(dayPlan, mealType, replacement, dayRec) {
  if (!dayPlan || !MEALS.includes(mealType)) return dayPlan;
  const meals = { ...dayPlan.meals, [mealType]: replacement ?? null };
  const chosen = MEALS.map((m) => meals[m]).filter(Boolean);
  const kcal = Math.round(chosen.reduce((sum, m) => sum + (Number(m.kcal) || 0), 0));
  const protein = round1(chosen.reduce((sum, m) => sum + (Number(m.protein) || 0), 0));
  const price = round2(chosen.reduce((sum, m) => sum + (isNum(m.price) ? m.price : 0), 0));
  const warnings = [];
  if (chosen.length < 4) warnings.push(WARN_MISSING_MEAL);
  if (dayRec && isNum(dayRec.limit) && kcal > round1(dayRec.limit * 1.1)) warnings.push(WARN_KCAL);
  if (dayRec && isNum(dayRec.proteinTarget) && protein < round1(dayRec.proteinTarget * 0.9)) warnings.push(WARN_PROTEIN);
  if (chosen.some((m) => !isNum(m.price))) warnings.push(WARN_UNKNOWN_PRICE);
  return { meals, kcal, protein, price, warnings };
}

export function planTomorrowBreakfast(state, todayStr, breakfastMeal) {
  const safeState = state && typeof state === 'object' ? state : emptyState();
  const tomorrow = shiftDateKey(todayStr, 1);
  if (!breakfastMeal?.id || !isShopBreakfast(breakfastMeal.id)) {
    return { ok: false, state: safeState, tomorrow, breakfastId: null };
  }
  return {
    ok: true,
    state: setPlanned(safeState, tomorrow, [breakfastMeal.id]),
    tomorrow,
    breakfastId: breakfastMeal.id,
  };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text, onClick) {
  const node = el('button', className, text);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

function mealTone(meal) {
  if (!meal || !meal.kcal) return meal?.limit ? 'bad' : '';
  return setTone(meal, {
    kcal: Number(meal.kcal) || 0,
    protein: Number(meal.protein) || 0,
    fat: Number(meal.fat) || 0,
  });
}

function weekLunchDinnerTotal(week) {
  let sum = 0;
  let missing = false;
  for (const day of week) {
    for (const m of [day.meals.lunch, day.meals.dinner]) {
      if (!m) continue;
      if (isNum(m.price)) sum += m.price;
      else missing = true;
    }
  }
  return { total: round2(sum), missing };
}

function formatDayDefault(dayStr) {
  return new Date(`${dayStr}T00:00:00`).toLocaleDateString('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function createController(root) {
  const ctrl = {
    mode: 'day',
    dayPlan: null,
    weekPlan: null,
    contextSig: '',
    lastOptions: null,
  };

  const renderMealCard = (mealType, meal, dayStr, onSwapPick, options) => {
    const tone = mealTone(meal);
    const card = el('article', ['card plan-meal', tone].filter(Boolean).join(' '));
    const head = el('div', 'plan-meal-head');
    head.append(el('span', 'plan-meal-label', MEAL_LABELS[mealType]));

    const swapBtn = button('swap', 'Заменить', () => {
      const ctx = buildPlanContext({
        state: options.state,
        excluded: options.excluded,
        key: dayStr,
        weekBudget: options.weekBudget,
      });
      const candidates = mealSwapCandidates(ctx, mealType, meal?.id ?? '', dayStr);
      const choices = candidates.map((cand) => {
        const place = mealPlaceLabel(cand);
        const facts = [
          `${cand.kcal}\u00a0ккал`,
          `Б\u00a0${Math.round(cand.protein)}`,
          `Ж\u00a0${Math.round(cand.fat)}`,
          formatEuro(cand.price),
          place,
        ].filter(Boolean).join(' · ');
        return {
          title: cand.name,
          subtitle: facts,
          onPick: () => onSwapPick(cand, card),
        };
      });
      options.onOpenSwap?.(`Заменить: ${MEAL_LABELS[mealType]}`, choices);
    });
    swapBtn.setAttribute('aria-label', `Заменить: ${MEAL_LABELS[mealType]}`);
    head.append(swapBtn);
    card.append(head);

    if (!meal) {
      card.append(el('p', 'note', 'Подходящее блюдо не найдено'));
      return card;
    }

    const titleRow = el('div', 'plan-meal-title');
    titleRow.append(createTile(meal), el('h3', '', meal.name));
    card.append(titleRow);
    if (Array.isArray(meal.items) && meal.items.length > 1) {
      const parts = el('ul', 'parts');
      parts.append(...meal.items.map((it) => el('li', '', `${it.name}${it.grams ? `, ${it.grams} г` : ''}`)));
      card.append(parts);
    }

    const facts = [
      `≈\u00a0${Math.round(meal.kcal)}\u00a0ккал`,
      `Б\u00a0${Math.round(meal.protein)}\u00a0г`,
      `Ж\u00a0${Math.round(meal.fat ?? 0)}\u00a0г`,
      formatEuro(meal.price),
      mealPlaceLabel(meal),
    ].filter(Boolean).join(' · ');
    card.append(el('p', 'plan-facts', facts));

    for (const note of meal.notes ?? []) {
      card.append(el('p', 'note', note[0].toUpperCase() + note.slice(1)));
    }
    return card;
  };

  const renderTomorrowButton = (breakfastMeal, options) => {
    const todayStr = options.today;
    const tomorrow = shiftDateKey(todayStr, 1);
    const canPlan = Boolean(breakfastMeal?.id && isShopBreakfast(breakfastMeal.id));
    const plannedIds = options.state?.planned?.[tomorrow]?.breakfast ?? [];
    const alreadyPlanned = canPlan && plannedIds.includes(breakfastMeal.id);

    const btn = button(
      alreadyPlanned ? 'plan-tomorrow done' : 'plan-tomorrow',
      alreadyPlanned ? 'Завтрак в списке на завтра ✓' : 'Завтрак в список на завтра',
      () => {
        const res = planTomorrowBreakfast(options.state, todayStr, breakfastMeal);
        if (!res.ok) return;
        options.onCommit?.(res.state);
        options.onToast?.(`На завтра: ${breakfastMeal.name}`);
        options.motion?.pulse?.(btn);
      },
    );
    btn.id = 'plan-tomorrow';
    btn.disabled = !canPlan;
    return btn;
  };

  const renderWarnings = (warnings, container) => {
    for (const warn of warnings ?? []) {
      container.append(el('p', 'plan-warn', warn));
    }
  };

  const draw = (isOpening = false) => {
    const options = ctrl.lastOptions ?? {};
    const state = options.state ?? emptyState();
    const todayStr = options.today || dateKey(new Date());
    const excluded = Array.isArray(options.excluded) ? options.excluded : DEFAULT_EXCLUDED;
    const weekBudget = isNum(options.weekBudget) ? options.weekBudget : (state.settings?.weekBudget ?? WEEK_BUDGET);
    const dayRec = dayRecord(state, todayStr);
    const formatDate = options.formatDate ?? formatDayDefault;

    const nextSig = `${todayStr}|${excluded.join(',')}|${dayRec.limit}|${dayRec.proteinTarget}|${weekBudget}`;
    if (ctrl.contextSig && ctrl.contextSig !== nextSig) {
      ctrl.dayPlan = null;
      ctrl.weekPlan = null;
    }
    ctrl.contextSig = nextSig;

    const title = el('h1', '', 'План');

    const seg = el('div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Период плана');
    const dayTab = button('', 'День', () => {
      if (ctrl.mode === 'day') return;
      ctrl.mode = 'day';
      draw(true);
    });
    const weekTab = button('', 'Неделя', () => {
      if (ctrl.mode === 'week') return;
      ctrl.mode = 'week';
      draw(true);
    });
    dayTab.setAttribute('aria-pressed', String(ctrl.mode === 'day'));
    weekTab.setAttribute('aria-pressed', String(ctrl.mode === 'week'));
    seg.append(dayTab, weekTab);

    const buildLabel = ctrl.mode === 'day' ? 'Собрать день' : 'Собрать неделю';
    const buildBtn = button('primary', buildLabel, () => {
      const ctx = buildPlanContext({ state, excluded, key: todayStr, weekBudget });
      if (ctrl.mode === 'day') {
        ctrl.dayPlan = planDay(ctx);
      } else {
        ctrl.weekPlan = planWeek(ctx, todayStr);
      }
      draw(true);
      options.motion?.pulse?.(buildBtn);
    });
    buildBtn.id = 'plan-build';

    const nodes = [title, seg, buildBtn];
    const animTargets = [];

    if (ctrl.mode === 'day') {
      if (!ctrl.dayPlan) {
        const empty = el('p', 'card empty plan-empty', 'Нажмите «Собрать день», чтобы подобрать 4 приёма пищи.');
        nodes.push(empty);
      } else {
        const dp = ctrl.dayPlan;
        const summary = el('section', 'card plan-summary');
        const typeText = dayRec.type === 'gym' ? 'День зала' : 'Обычный день';
        const topRow = el('div', 'split');
        topRow.append(el('b', '', `${dp.kcal} из ${dayRec.limit} ккал`), el('span', '', typeText));
        const subRow = el('div', 'split');
        subRow.append(
          el('span', '', `Белок ${Math.round(dp.protein)} из ${dayRec.proteinTarget}\u00a0г`),
          el('span', '', formatEuro(dp.price)),
        );
        summary.append(topRow, subRow);
        renderWarnings(dp.warnings, summary);
        nodes.push(summary);
        animTargets.push(summary);

        const tomorrowBtn = renderTomorrowButton(dp.meals.breakfast, options);
        nodes.push(tomorrowBtn);

        for (const mealType of MEALS) {
          const card = renderMealCard(mealType, dp.meals[mealType], todayStr, (cand) => {
            ctrl.dayPlan = replacePlanMeal(ctrl.dayPlan, mealType, cand, dayRec);
            draw(false);
            options.onToast?.(`Заменено: ${cand.name}`);
          }, options);
          nodes.push(card);
          animTargets.push(card);
        }
      }
    } else if (!ctrl.weekPlan) {
      const empty = el('p', 'card empty plan-empty', 'Нажмите «Собрать неделю», чтобы подобрать меню на 7 дней.');
      nodes.push(empty);
    } else {
      const wp = ctrl.weekPlan;
      const ld = weekLunchDinnerTotal(wp);
      const spentAlready = weekSpend(state, todayStr);
      const avgKcal = Math.round(wp.reduce((s, d) => s + d.kcal, 0) / wp.length);
      const avgProt = Math.round(wp.reduce((s, d) => s + d.protein, 0) / wp.length);

      const summary = el('section', 'card plan-summary');
      const topRow = el('div', 'split');
      topRow.append(
        el('b', '', `Обеды и ужины: ${formatEuro(ld.total)} из ${formatEuro(weekBudget)}`),
        el('span', '', `${wp.length}\u00a0дн.`),
      );
      const subRow = el('div', 'split');
      subRow.append(
        el('span', '', `В среднем ${avgKcal}\u00a0ккал · Б\u00a0${avgProt}\u00a0г`),
        el('span', '', `потрачено ${formatEuro(spentAlready)}`),
      );
      summary.append(topRow, subRow);
      if (ld.missing) summary.append(el('p', 'plan-warn', WARN_UNKNOWN_PRICE));
      nodes.push(summary);
      animTargets.push(summary);

      const tomorrowBreakfast = wp[1]?.meals?.breakfast ?? wp[0]?.meals?.breakfast;
      nodes.push(renderTomorrowButton(tomorrowBreakfast, options));

      wp.forEach((day, idx) => {
        const dayStr = shiftDateKey(todayStr, idx);
        const rec = dayRecord(state, dayStr);
        const box = el('details', 'card plan-day');
        box.open = idx < 2;

        const sum = el('summary', 'plan-day-sum');
        const label = formatDate(dayStr, { weekday: 'short', day: 'numeric', month: 'short' });
        sum.append(
          el('b', '', label),
          el('span', '', `${day.kcal}\u00a0ккал · Б\u00a0${Math.round(day.protein)}\u00a0г · ${formatEuro(day.price)}`),
        );
        box.append(sum);
        renderWarnings(day.warnings, box);

        const list = el('div', 'plan-day-meals');
        for (const mealType of MEALS) {
          const card = renderMealCard(mealType, day.meals[mealType], dayStr, (cand) => {
            const nextWeek = [...ctrl.weekPlan];
            nextWeek[idx] = replacePlanMeal(nextWeek[idx], mealType, cand, rec);
            ctrl.weekPlan = nextWeek;
            draw(false);
            options.onToast?.(`Заменено: ${cand.name}`);
          }, options);
          list.append(card);
        }
        box.append(list);
        nodes.push(box);
        animTargets.push(box);
      });
    }

    root.replaceChildren(...nodes);
    if (isOpening && animTargets.length) options.motion?.enter?.(animTargets);
  };

  return { ctrl, draw };
}

export function renderPlan(root, options = {}) {
  let controller = controllers.get(root);
  if (!controller) {
    controller = createController(root);
    controllers.set(root, controller);
  }
  controller.ctrl.lastOptions = options;
  controller.draw(Boolean(options.opening));
  return controller;
}
