import { completeWith, nextMeal } from '../suggest.js';
import { dateKey, emptyState, isCooked, isExcluded, setTone } from '../logic.js';
import { DEFAULT_EXCLUDED, LIDO, SALADS, SETS, SWAPS } from '../sets.js';
import { BREAKFAST } from '../data/breakfast.js';
import { DINNER_READY } from '../data/dinner-ready.js';
import { DINNER_DELIVERY } from '../data/dinner-delivery.js';
import { RECIPES } from '../data/recipes.js';
import { dataAsSets, formatEuro, isShopBreakfast, MEAL_LABELS, mealPlaceLabel, normalizePlace, shiftDateKey } from './plan.js';
import { createTile } from '../tile.js';

const controllers = new WeakMap();
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function followingMeal(currentMeal) {
  if (currentMeal === 'breakfast') return 'lunch';
  if (currentMeal === 'dinner') return 'breakfast';
  return 'dinner';
}

export function buildSuggestContext({ state, foods = [], excluded = DEFAULT_EXCLUDED, key, hour } = {}) {
  const safeState = state && typeof state === 'object' ? state : emptyState();
  const safeExcluded = Array.isArray(excluded) ? excluded : DEFAULT_EXCLUDED;
  return {
    state: safeState,
    foods: [...foods, ...BREAKFAST, ...DINNER_READY, ...DINNER_DELIVERY, ...RECIPES],
    sets: [...SETS, ...dataAsSets()],
    swaps: SWAPS,
    salads: SALADS,
    excluded: safeExcluded,
    key: key || dateKey(new Date()),
    ...(isNum(hour) ? { hour } : {}),
  };
}

export function nextMealSuggestion(state, dayStr, currentMeal, ctx) {
  const safeState = state && typeof state === 'object' ? state : emptyState();
  const safeDay = dayStr || dateKey(new Date());
  const targetMeal = followingMeal(currentMeal);
  const isTomorrow = currentMeal === 'dinner';
  const targetDay = isTomorrow ? shiftDateKey(safeDay, 1) : safeDay;
  const safeCtx = ctx && typeof ctx === 'object' ? ctx : buildSuggestContext({ state: safeState, key: safeDay });
  const nextCtx = isTomorrow ? { ...safeCtx, hour: undefined } : safeCtx;
  const res = nextMeal(safeState, targetDay, targetMeal, nextCtx);
  return { ...res, targetDay, isTomorrow };
}

export function mainChoices(ctx, place = '') {
  const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};
  const excluded = Array.isArray(safeCtx.excluded) ? safeCtx.excluded : [];
  const foods = Array.isArray(safeCtx.foods) ? safeCtx.foods : [];
  const wantedPlace = place ? normalizePlace(place) : '';

  const lidoMains = LIDO.mains.map((m) => ({
    ...m,
    places: ['lido'],
  }));

  const readyMains = foods
    .filter((f) => f && !isCooked(f) && (Number(f.protein) || 0) >= 18 && isNum(f.kcal) && f.kcal > 0)
    .filter((f) => !String(f.id ?? '').startsWith('b-'))
    .map((f) => ({
      ...f,
      places: f.place ? [normalizePlace(f.place)] : [],
    }));

  const seen = new Set();
  const deduped = [];
  for (const cand of [...lidoMains, ...readyMains]) {
    if (isExcluded(cand, excluded)) continue;
    const key = String(cand.name ?? '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(cand);
  }

  if (wantedPlace) {
    const matched = deduped.filter((m) => (m.places ?? []).includes(wantedPlace));
    if (matched.length) return matched.slice(0, 6);
  }
  return deduped.slice(0, 6);
}

export function completeMain(main, ctx) {
  const options = completeWith(main, ctx);
  return {
    options,
    why: options.why ?? '',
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

function dotClass(meal) {
  if (!meal || !meal.kcal) return meal?.limit ? 'yellow' : 'white';
  const tone = setTone(meal, {
    kcal: Number(meal.kcal) || 0,
    protein: Number(meal.protein) || 0,
    fat: Number(meal.fat) || 0,
  });
  return tone === 'good' ? 'green' : tone === 'bad' ? 'yellow' : 'white';
}

function createController(root) {
  const ctrl = {
    completeOpen: false,
    nextOpen: false,
    selectedMainId: '',
    lastOptions: null,
  };

  const draw = (isOpening = false) => {
    const options = ctrl.lastOptions ?? {};
    const state = options.state ?? emptyState();
    const todayStr = options.today || dateKey(new Date());
    const meal = options.meal || 'lunch';
    const place = options.place || '';
    const excluded = Array.isArray(options.excluded) ? options.excluded : DEFAULT_EXCLUDED;
    const hour = isNum(options.hour) ? options.hour : new Date().getHours();

    const ctx = buildSuggestContext({
      state,
      foods: Array.isArray(options.foods) ? options.foods : [],
      excluded,
      key: todayStr,
      hour,
    });

    // Block 1: Чем дополнить
    const completeBox = el('details', 'card addon suggest-block');
    completeBox.dataset.suggest = 'complete';
    completeBox.open = ctrl.completeOpen;
    completeBox.addEventListener('toggle', () => {
      if (completeBox.open === ctrl.completeOpen) return;
      ctrl.completeOpen = completeBox.open;
      ctrl.nextOpen = nextBox.open;
      if (ctrl.completeOpen) draw(false);
    });
    completeBox.append(el('summary', '', 'Чем дополнить'));

    const choices = mainChoices(ctx, place);
    if (!choices.length) {
      completeBox.append(el('p', 'note', 'Нет подходящих основных блюд с учётом ограничений.'));
    } else {
      let chosen = choices.find((c) => c.id === ctrl.selectedMainId);
      if (ctrl.completeOpen && !chosen) {
        chosen = choices[0];
        ctrl.selectedMainId = chosen.id ?? '';
      }

      const chips = el('div', 'chips');
      chips.append(...choices.map((m) => {
        const chip = button('chip', m.name, () => {
          ctrl.selectedMainId = m.id ?? '';
          draw(false);
        });
        chip.setAttribute('aria-pressed', String(Boolean(chosen && chosen.id === m.id)));
        return chip;
      }));
      completeBox.append(chips);

      if (chosen) {
        const { options: found, why } = completeMain(chosen, ctx);
        if (!found.length) {
          completeBox.append(el('p', 'note', why || 'Ничего не подходит под остаток калорий.'));
        } else {
          for (const extra of found) {
            const row = el('div', 'row suggest-row');
            const info = el('div', 'info');
            info.append(
              el('b', '', extra.name),
              el('small', 'suggest-why', extra.why),
              el('small', '', `всего ≈\u00a0${extra.kcal}\u00a0ккал · Б\u00a0${Math.round(extra.protein)} · Ж\u00a0${Math.round(extra.fat)} · ${formatEuro(extra.price)}`),
            );
            const addBtn = button('add', 'Съел', () => options.onRecordComplete?.(chosen, extra));
            addBtn.setAttribute('aria-label', `Съел: ${chosen.name} + ${extra.name}`);
            row.append(info, addBtn);
            completeBox.append(row);
          }
        }
      }
    }

    // Block 2: На следующий приём
    const nextBox = el('details', 'card addon suggest-block');
    nextBox.dataset.suggest = 'next';
    nextBox.open = ctrl.nextOpen;
    nextBox.addEventListener('toggle', () => {
      if (nextBox.open === ctrl.nextOpen) return;
      ctrl.nextOpen = nextBox.open;
    });
    nextBox.append(el('summary', '', 'На следующий приём'));

    const next = nextMealSuggestion(state, todayStr, meal, ctx);
    const subParts = [
      `${MEAL_LABELS[next.meal] ?? next.meal}${next.isTomorrow ? ' (завтра)' : ''}`,
      `ориентир ≈\u00a0${next.budget}\u00a0ккал`,
      !next.isTomorrow && next.proteinGap > 0 ? `белка добрать ${Math.round(next.proteinGap)}\u00a0г` : null,
    ].filter(Boolean);
    nextBox.append(el('p', 'suggest-sub', subParts.join(' · ')));

    if (!next.picks.length) {
      nextBox.append(el('p', 'note', 'Подходящих вариантов сейчас нет.'));
    } else {
      for (const pick of next.picks) {
        const row = el('div', 'row suggest-row');
        const info = el('div', 'info');
        const nameRow = el('span', 'cat-name-row');
        nameRow.append(el('i', `cat-dot ${dotClass(pick)}`), el('b', '', pick.name));
        const facts = [
          `≈\u00a0${Math.round(pick.kcal)}\u00a0ккал`,
          `Б\u00a0${Math.round(pick.protein)}`,
          `Ж\u00a0${Math.round(pick.fat ?? 0)}`,
          formatEuro(pick.price),
          mealPlaceLabel(pick),
        ].filter(Boolean).join(' · ');
        info.append(nameRow, el('small', '', facts));

        const planInstead = next.isTomorrow && isShopBreakfast(pick.id);
        const alreadyPlanned = planInstead && (state.planned?.[next.targetDay]?.breakfast ?? []).includes(pick.id);
        const actionBtn = button(
          alreadyPlanned ? 'add done' : 'add',
          planInstead ? (alreadyPlanned ? 'В списке ✓' : 'На завтра') : 'Съел',
          () => {
            if (planInstead) options.onPlanBreakfast?.(pick, next.targetDay);
            else options.onRecordNext?.(pick, next.meal);
          },
        );
        actionBtn.setAttribute('aria-label', planInstead ? `На завтра: ${pick.name}` : `Съел: ${pick.name}`);
        row.append(createTile(pick), info, actionBtn);
        nextBox.append(row);
      }
    }

    root.replaceChildren(completeBox, nextBox);
    if (isOpening) options.motion?.enter?.([completeBox, nextBox]);
  };

  return { ctrl, draw };
}

export function renderSuggestBlocks(root, options = {}) {
  let controller = controllers.get(root);
  if (!controller) {
    controller = createController(root);
    controllers.set(root, controller);
  }
  controller.ctrl.lastOptions = options;
  controller.draw(Boolean(options.opening));
  return controller;
}
