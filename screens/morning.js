import { morningList, setPlanned } from '../shopping.js';
import { dateKey, emptyState, isExcluded, mealOf } from '../logic.js';
import { BREAKFAST } from '../data/breakfast.js';
import { DEFAULT_EXCLUDED, SETS } from '../sets.js';
import { formatEuro, shiftDateKey } from './plan.js';
import { createTile } from '../tile.js';

export const STORE_NAMES = {
  rimi: 'Rimi',
  maxima: 'Maxima',
};

const controllers = new WeakMap();
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const euro = (price) => (isNum(price) ? `${price.toFixed(2).replace('.', ',')}\u00a0€` : formatEuro(null));

function productMap() {
  const map = new Map();
  for (const b of BREAKFAST) map.set(b.id, b);
  for (const s of SETS) {
    if (s.meals.includes('breakfast') && !map.has(s.id)) map.set(s.id, s);
  }
  return map;
}

export function buildMorningGroups(state, dayStr, excluded = DEFAULT_EXCLUDED, stores = ['rimi', 'maxima']) {
  const safeState = state && typeof state === 'object' ? state : emptyState();
  const ids = safeState.planned?.[dayStr]?.breakfast ?? [];
  if (!ids.length) return [];

  const safeExcluded = Array.isArray(excluded) ? excluded : DEFAULT_EXCLUDED;
  const known = productMap();
  const allowedIds = ids.filter((id) => {
    const product = known.get(id);
    if (!product) return false;
    return !isExcluded(product, safeExcluded);
  });

  if (!allowedIds.length) return [];
  const filteredState = {
    ...safeState,
    planned: {
      ...safeState.planned,
      [dayStr]: { breakfast: allowedIds },
    },
  };
  return morningList(filteredState, dayStr, stores);
}

export function resolveMorningKey(state, todayStr, excluded = DEFAULT_EXCLUDED, hour = 12) {
  const safeState = state && typeof state === 'object' ? state : emptyState();
  const todayGroups = buildMorningGroups(safeState, todayStr, excluded);
  const tomorrow = shiftDateKey(todayStr, 1);
  const tomorrowGroups = buildMorningGroups(safeState, tomorrow, excluded);
  const todayBreakfastEaten = (safeState.entries ?? []).some((e) => e.date === todayStr && mealOf(e) === 'breakfast');

  if (todayGroups.length > 0 && (tomorrowGroups.length === 0 || (hour < 12 && !todayBreakfastEaten))) {
    return { day: todayStr, isToday: true, groups: todayGroups };
  }
  return { day: tomorrow, isToday: false, groups: tomorrowGroups };
}

export function morningSummary(groups) {
  let itemCount = 0;
  let total = 0;
  let missingPrice = false;
  for (const g of groups ?? []) {
    itemCount += g.items.length;
    total += g.total;
    if (g.missingPrice) missingPrice = true;
  }
  return {
    storeCount: (groups ?? []).length,
    itemCount,
    total: Math.round(total * 100) / 100,
    missingPrice,
  };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDayDefault(dayStr) {
  return new Date(`${dayStr}T00:00:00`).toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function createController(root) {
  const ctrl = {
    checked: new Set(),
    activeDay: '',
    lastOptions: null,
  };

  const draw = (isOpening = false) => {
    const options = ctrl.lastOptions ?? {};
    const state = options.state ?? emptyState();
    const todayStr = options.today || dateKey(new Date());
    const excluded = Array.isArray(options.excluded) ? options.excluded : DEFAULT_EXCLUDED;
    const hour = isNum(options.hour) ? options.hour : new Date().getHours();
    const formatDate = options.formatDate ?? formatDayDefault;

    const resolved = resolveMorningKey(state, todayStr, excluded, hour);
    if (ctrl.activeDay !== resolved.day) {
      ctrl.activeDay = resolved.day;
      ctrl.checked = new Set();
    }

    const title = el('h1', '', 'Утро');

    if (!resolved.groups.length) {
      const box = el('section', 'card morning-empty');
      box.append(el('p', '', 'Завтрак на завтра ещё не выбран.'));
      const btn = el('button', 'primary', 'Собрать в плане');
      btn.type = 'button';
      btn.id = 'morning-open-plan';
      btn.addEventListener('click', () => options.onOpenPlan?.());
      box.append(btn);
      root.replaceChildren(title, box);
      if (isOpening) options.motion?.enter?.([box]);
      return;
    }

    const dayPrefix = resolved.isToday ? 'На сегодня' : 'На завтра';
    const sub = el('p', 'morning-sub', `${dayPrefix}, ${formatDate(resolved.day, { weekday: 'long', day: 'numeric', month: 'long' })}`);

    const storeCards = resolved.groups.map((group) => {
      const card = el('section', 'card morning-store');
      const head = el('div', 'morning-head');
      const storeLabel = STORE_NAMES[group.store] ?? group.store;
      const counter = el('span', 'morning-count');

      const updateCounter = () => {
        const done = group.items.filter((_, idx) => ctrl.checked.has(`${group.store}:${group.items[idx].name}:${idx}`)).length;
        counter.textContent = `${done} из ${group.items.length}`;
      };

      const headMain = el('div', 'morning-head-main');
      headMain.append(createTile({ place: storeLabel, store: group.store }), el('h2', '', storeLabel));
      head.append(headMain, counter);
      card.append(head);

      const list = el('ul', 'morning-list');
      group.items.forEach((item, idx) => {
        const checkId = `${group.store}:${item.name}:${idx}`;
        const li = el('li');
        const label = el('label', 'morning-item');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = ctrl.checked.has(checkId);
        label.classList.toggle('is-checked', box.checked);

        const nameText = item.packs > 1 ? `${item.name} × ${item.packs}` : item.name;
        const nameSpan = el('span', 'morning-name', nameText);
        const priceValue = isNum(item.price) ? Math.round(item.price * item.packs * 100) / 100 : null;
        const priceSpan = el('span', 'morning-price', euro(priceValue));

        box.addEventListener('change', () => {
          if (box.checked) ctrl.checked.add(checkId);
          else ctrl.checked.delete(checkId);
          label.classList.toggle('is-checked', box.checked);
          updateCounter();
          options.motion?.pulse?.(label);
        });

        label.append(box, nameSpan, priceSpan);
        li.append(label);
        list.append(li);
      });

      updateCounter();
      card.append(list);

      const foot = el('div', 'morning-foot');
      const totalText = group.missingPrice
        ? `${euro(group.total)} + без цены`
        : euro(group.total);
      foot.append(el('span', '', 'Итого'), el('b', '', totalText));
      card.append(foot);

      return card;
    });

    const nodes = [title, sub, ...storeCards];

    if (resolved.groups.length > 1) {
      const summary = morningSummary(resolved.groups);
      const grand = el('section', 'card morning-total');
      grand.append(
        el('span', '', 'Всего по магазинам'),
        el('b', '', summary.missingPrice ? `${euro(summary.total)} + без цены` : euro(summary.total)),
      );
      nodes.push(grand);
    }

    const changePlanBtn = el('button', 'primary', 'Поменять в плане');
    changePlanBtn.type = 'button';
    changePlanBtn.id = 'morning-change-plan';
    changePlanBtn.addEventListener('click', () => options.onOpenPlan?.());
    nodes.push(changePlanBtn);

    const clearBtn = el('button', 'morning-clear', 'Очистить список');
    clearBtn.type = 'button';
    clearBtn.id = 'morning-clear';
    clearBtn.addEventListener('click', () => {
      ctrl.checked = new Set();
      options.onCommit?.(setPlanned(state, resolved.day, []));
    });
    nodes.push(clearBtn);

    root.replaceChildren(...nodes);
    if (isOpening) options.motion?.enter?.(storeCards);
  };

  return { ctrl, draw };
}

export function renderMorning(root, options = {}) {
  let controller = controllers.get(root);
  if (!controller) {
    controller = createController(root);
    controllers.set(root, controller);
  }
  controller.ctrl.lastOptions = options;
  controller.draw(Boolean(options.opening));
  return controller;
}
