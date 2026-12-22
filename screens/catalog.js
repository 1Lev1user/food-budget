import { isExcluded, setTone, MEALS, parseNumber, allFoods } from '../logic.js';
import { CATALOG } from '../catalog.js';
import { SETS, PLACES, DEFAULT_EXCLUDED } from '../sets.js';
import { BREAKFAST } from '../data/breakfast.js';
import { DINNER_READY } from '../data/dinner-ready.js';
import { DINNER_DELIVERY } from '../data/dinner-delivery.js';
import { RECIPES } from '../data/recipes.js';
import { createTile } from '../tile.js';

export const PAGE_SIZE = 60;

export const MEAL_FILTERS = [
  ['', 'Все'],
  ['breakfast', 'Завтрак'],
  ['lunch', 'Обед'],
  ['dinner', 'Ужин'],
  ['snack', 'Перекус'],
];

export const STORE_FILTERS = [
  ['', 'Все'],
  ['rimi', 'Rimi'],
  ['maxima', 'Maxima'],
  ['lido', 'Lido'],
  ['origo', 'Origo'],
  ['delivery', 'Доставка'],
  ['home', 'Дома'],
];

export const COLOR_FILTERS = [
  ['', 'Все'],
  ['green', 'Зелёные'],
  ['white', 'Обычные'],
  ['yellow', 'Жёлтые'],
];

const COLOR_MAP = {
  green: 'good',
  good: 'good',
  white: '',
  neutral: '',
  yellow: 'bad',
  bad: 'bad',
  warn: 'bad',
};

const TONE_RANK = { good: 0, '': 1, bad: 2 };
const PLACE_KEYS = new Set(['lido', 'cili', 'ganbei', 'bistro', 'cafe']);
const PACK_SUFFIX_RE = /(?:[,\s]+(?:(?:\d+(?:[.,]\d+)?\s*[xх×]\s*)?\d+(?:[.,]\d+)?\s*(?:g|г|kg|кг|ml|мл|l|л|gab\.?|шт\.?)(?:\s*\/\s*\d+(?:[.,]\d+)?\s*(?:g|г|kg|кг|ml|мл|l|л))?|(?:kg|кг|gab\.?)))+$/i;
const controllers = new WeakMap();

const round1 = (n) => Math.round(n * 10) / 10;
const sumField = (list, field) => list.reduce((total, x) => total + (Number(x?.[field]) || 0), 0);
const euro = (price) => `${price.toFixed(2).replace('.', ',').replace(',00', '')} €`;
const hasPrice = (item) => typeof item?.price === 'number' && Number.isFinite(item.price);

function normalizeProductName(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(PACK_SUFFIX_RE, '')
    .replace(/[,\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function dedupeCatalogItems(items) {
  if (!Array.isArray(items) || !items.length) return [];
  const result = [];
  const indexByKey = new Map();
  for (const item of items) {
    if (!item) continue;
    const placeKey = String(item.place ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
    const key = `${normalizeProductName(item.name)}\0${placeKey}`;
    const existingIdx = indexByKey.get(key);
    if (existingIdx === undefined) {
      indexByKey.set(key, result.length);
      result.push(item);
    } else if (!hasPrice(result[existingIdx]) && hasPrice(item)) {
      result[existingIdx] = item;
    }
  }
  return result;
}

export function defaultFilters() {
  return {
    query: '',
    meal: '',
    store: '',
    proteinMin: null,
    fatMax: null,
    priceMax: null,
    color: '',
  };
}

function metricsOf(item) {
  if (typeof item?.kcal === 'number' && typeof item?.protein === 'number' && typeof item?.fat === 'number') {
    return { kcal: item.kcal, protein: item.protein, fat: item.fat };
  }
  if (Array.isArray(item?.items) && item.items.length) {
    return {
      kcal: Math.round(sumField(item.items, 'kcal')),
      protein: round1(sumField(item.items, 'protein')),
      fat: round1(sumField(item.items, 'fat')),
    };
  }
  return {
    kcal: Number(item?.kcal) || 0,
    protein: Number(item?.protein) || 0,
    fat: Number(item?.fat) || 0,
  };
}

export function itemTone(item) {
  const metrics = metricsOf(item);
  if (metrics.kcal > 0) return setTone(item ?? {}, metrics);
  return item?.limit ? 'bad' : '';
}

function mealsOf(item) {
  if (Array.isArray(item?.meals)) return [...item.meals];
  const tags = Array.isArray(item?.tags) ? item.tags : [];
  const hasMainTag = MEALS.some((m) => tags.includes(m));
  const { kcal } = metricsOf(item);
  const cooked = tags.includes('cook');
  const result = [];
  for (const m of MEALS) {
    if (m === 'snack') {
      if (tags.includes('snack') || (kcal <= 220 && !item?.limit && !cooked)) result.push(m);
    } else if (tags.includes(m) || !hasMainTag) {
      result.push(m);
    }
  }
  return result;
}

function storesOf(item) {
  if (Array.isArray(item?.stores) && item.stores.length) return item.stores.map((s) => String(s).toLowerCase());
  const stores = new Set();
  const place = String(item?.place ?? '').toLowerCase();
  const places = Array.isArray(item?.places) ? item.places.map((p) => String(p).toLowerCase()) : [];
  const tags = Array.isArray(item?.tags) ? item.tags : [];

  if (place === 'rimi' || places.includes('rimi')) stores.add('rimi');
  if (place === 'maxima' || places.includes('maxima')) stores.add('maxima');
  if (place.includes('lido') || places.includes('lido')) stores.add('lido');
  if (places.includes('delivery') || tags.includes('delivery')) stores.add('delivery');
  if (tags.includes('cook') || place === 'готовлю дома' || place === 'дом') stores.add('home');
  if (tags.includes('origo') || places.some((p) => PLACE_KEYS.has(p))) stores.add('origo');
  for (const pk of item?.packs ?? []) {
    if (pk?.store) stores.add(String(pk.store).toLowerCase());
  }
  return [...stores];
}

function normalizeItem(raw, { readOnly = true, recipe = raw.recipe, place, portion, grams } = {}) {
  const metrics = metricsOf(raw);
  const item = {
    id: raw.id,
    name: raw.name,
    place: place ?? raw.place ?? '',
    portion: portion ?? raw.portion ?? '1 порция',
    grams: grams !== undefined ? grams : (raw.grams ?? null),
    kcal: metrics.kcal,
    protein: metrics.protein,
    fat: metrics.fat,
    price: typeof raw.price === 'number' ? raw.price : null,
    ...(raw.limit && { limit: raw.limit }),
    ...(raw.has && { has: raw.has }),
    ...(raw.removable && { removable: raw.removable }),
    source: raw.source ?? { kind: 'estimate', url: null },
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    places: Array.isArray(raw.places) ? raw.places : [],
    ...(raw.items && { items: raw.items }),
    ...(raw.ingredients && { ingredients: raw.ingredients }),
    ...(raw.packs && { packs: raw.packs }),
    ...(recipe && { recipe }),
    meals: mealsOf(raw),
    stores: storesOf(raw),
    readOnly,
  };
  item.tone = itemTone(item);
  return item;
}

export function allCatalogItems(state) {
  const safeState = state ?? {};
  const foods = allFoods(CATALOG, safeState).map((item) => normalizeItem(item, { readOnly: false }));
  const sets = SETS.map((s) => normalizeItem(s, {
    readOnly: true,
    place: s.places.map((p) => PLACES[p] ?? p).join(', '),
    portion: s.items.length === 1 ? `${s.items[0].grams} г` : 'набор',
    grams: s.items.length === 1 ? s.items[0].grams : null,
    recipe: {
      ingredients: s.items.map((x) => `${x.name}, ${x.grams} г`),
      steps: [],
    },
  }));
  const breakfasts = BREAKFAST.map((item) => normalizeItem(item, { readOnly: true }));
  const readyDinners = DINNER_READY.map((item) => normalizeItem(item, { readOnly: true }));
  const deliveryDinners = DINNER_DELIVERY.map((item) => normalizeItem(item, { readOnly: true }));
  const recipes = RECIPES.map((r) => normalizeItem(r, {
    readOnly: true,
    recipe: {
      ingredients: r.ingredients.map((ing) => `${ing.name}: ${ing.grams} г`),
      steps: [...r.steps],
    },
  }));

  return dedupeCatalogItems([...foods, ...sets, ...breakfasts, ...readyDinners, ...deliveryDinners, ...recipes]).sort((a, b) => {
    const rankDiff = (TONE_RANK[a.tone] ?? 1) - (TONE_RANK[b.tone] ?? 1);
    if (rankDiff !== 0) return rankDiff;
    return b.protein / (b.kcal || 1) - a.protein / (a.kcal || 1);
  });
}

function searchMatch(item, needle) {
  const parts = [
    item?.name,
    item?.place,
    ...(Array.isArray(item?.places) ? item.places.flatMap((p) => [p, PLACES[p]]) : []),
    ...(Array.isArray(item?.items) ? item.items.map((x) => x?.name) : []),
    ...(Array.isArray(item?.ingredients) ? item.ingredients.map((x) => (typeof x === 'string' ? x : x?.name)) : []),
  ];
  return parts.some((part) => typeof part === 'string' && part.toLowerCase().includes(needle));
}

function storeMatch(item, wanted) {
  const target = wanted.toLowerCase();
  const stores = storesOf(item);
  if (stores.includes(target)) return true;
  if (typeof item?.place === 'string' && item.place.toLowerCase() === target) return true;
  if (Array.isArray(item?.places) && item.places.some((p) => String(p).toLowerCase() === target)) return true;
  return false;
}

export function filterItems(items, filters = {}) {
  if (!Array.isArray(items) || !items.length) return [];
  const opts = filters ?? {};
  const excluded = Array.isArray(opts.excluded) ? opts.excluded : [];
  const rawQuery = opts.query ?? opts.search ?? '';
  const needle = String(rawQuery).trim().toLowerCase();
  const meal = opts.meal ? String(opts.meal).trim().toLowerCase() : '';
  const store = opts.store ? String(opts.store).trim().toLowerCase() : '';
  const proteinMin = parseNumber(opts.proteinMin);
  const fatMax = parseNumber(opts.fatMax);
  const priceMax = parseNumber(opts.priceMax);
  const rawColor = opts.color ?? opts.colour ?? '';
  const colorKey = String(rawColor).trim().toLowerCase();
  const filterByColor = colorKey !== '' && Object.hasOwn(COLOR_MAP, colorKey);
  const targetTone = filterByColor ? COLOR_MAP[colorKey] : null;

  return items.filter((item) => {
    if (!item) return false;
    if (excluded.length && isExcluded(item, excluded)) return false;
    if (needle && !searchMatch(item, needle)) return false;
    if (meal && !mealsOf(item).includes(meal)) return false;
    if (store && !storeMatch(item, store)) return false;
    const metrics = metricsOf(item);
    if (proteinMin !== null && metrics.protein < proteinMin) return false;
    if (fatMax !== null && metrics.fat > fatMax) return false;
    if (priceMax !== null && (typeof item.price !== 'number' || item.price > priceMax)) return false;
    if (filterByColor && itemTone(item) !== targetTone) return false;
    return true;
  });
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function activeFilterCount(filters = {}) {
  const opts = filters ?? {};
  let count = 0;
  if (opts.store) count += 1;
  if (parseNumber(opts.proteinMin) !== null) count += 1;
  if (parseNumber(opts.fatMax) !== null) count += 1;
  if (parseNumber(opts.priceMax) !== null) count += 1;
  if (opts.color) count += 1;
  return count;
}

function hasActiveFilters(filters) {
  return Boolean(
    String(filters.query ?? '').trim()
    || filters.meal
    || activeFilterCount(filters) > 0,
  );
}

function placeLabel(item) {
  if (item.packs?.length) {
    const packStores = [...new Set(item.packs.map((p) => p.store).filter(Boolean))];
    if (packStores.length) return `${item.place} (${packStores.join(', ')})`;
  }
  return item.place;
}

function buildChipGroup(label, entries, onPick, withSwatch = false) {
  const group = el('div', 'cat-chips');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  const buttons = entries.map(([value, text]) => {
    const btn = el('button', 'chip cat-chip');
    btn.type = 'button';
    btn.dataset.value = value;
    if (withSwatch && value) {
      btn.append(el('i', `cat-dot ${value}`), text);
    } else {
      btn.textContent = text;
    }
    btn.addEventListener('click', () => onPick(value));
    return btn;
  });
  group.append(...buttons);
  return { group, buttons };
}

function buildNumericField(id, labelText, onInput) {
  const wrap = el('label', 'cat-field');
  wrap.append(el('span', '', labelText));
  const input = document.createElement('input');
  input.id = id;
  input.type = 'text';
  input.inputMode = 'decimal';
  input.autocomplete = 'off';
  input.placeholder = '—';
  input.addEventListener('input', () => onInput(input.value));
  wrap.append(input);
  return { wrap, input };
}

function createController(root) {
  const state = {
    filters: defaultFilters(),
    filtersOpen: false,
    shownLimit: PAGE_SIZE,
    lastProps: null,
    lazyEnter: null,
    lazyLoading: false,
  };

  const resetAll = () => {
    state.filters = defaultFilters();
    state.shownLimit = PAGE_SIZE;
    syncInputs();
    draw(false);
  };

  const applyFilterChange = (patch) => {
    state.filters = { ...state.filters, ...patch };
    state.shownLimit = PAGE_SIZE;
    syncChips();
    syncFilterToggle();
    syncReset();
    draw(false);
  };

  const head = el('div', 'cat-head');
  const title = el('h1', '', 'Каталог');
  const count = el('span', 'cat-count');
  count.id = 'cat-count';
  const resetTop = el('button', 'cat-reset-top', 'Сбросить');
  resetTop.type = 'button';
  resetTop.id = 'cat-reset-top';
  resetTop.addEventListener('click', resetAll);
  head.append(title, count, resetTop);

  const searchRow = el('div', 'cat-search-row');
  const search = document.createElement('input');
  search.id = 'cat-search';
  search.type = 'search';
  search.placeholder = 'Поиск блюд, продуктов, мест';
  search.setAttribute('aria-label', 'Поиск по каталогу');
  search.addEventListener('input', () => applyFilterChange({ query: search.value }));

  const filterToggle = el('button', 'chip cat-filter-toggle');
  filterToggle.type = 'button';
  filterToggle.id = 'cat-filters-toggle';
  filterToggle.setAttribute('aria-expanded', 'false');
  filterToggle.setAttribute('aria-controls', 'cat-filters-panel');
  const filterBadge = el('span', 'cat-filter-badge');
  filterBadge.id = 'cat-filters-count';
  filterBadge.hidden = true;
  filterToggle.append(el('span', '', 'Фильтры'), filterBadge);
  searchRow.append(search, filterToggle);

  const mealGroup = buildChipGroup('Приём пищи', MEAL_FILTERS, (meal) => applyFilterChange({ meal }));
  mealGroup.group.classList.add('cat-meal-chips');

  const filterCard = el('section', 'card cat-filters');
  filterCard.id = 'cat-filters-panel';
  filterCard.hidden = true;
  const storeGroup = buildChipGroup('Место', STORE_FILTERS, (store) => applyFilterChange({ store }));
  const colorGroup = buildChipGroup('Цвет', COLOR_FILTERS, (color) => applyFilterChange({ color }), true);

  const numGrid = el('div', 'cat-nums');
  const proteinField = buildNumericField('cat-protein', 'Белок от, г', (value) => applyFilterChange({ proteinMin: value }));
  const fatField = buildNumericField('cat-fat', 'Жир до, г', (value) => applyFilterChange({ fatMax: value }));
  const priceField = buildNumericField('cat-price', 'Цена до, €', (value) => applyFilterChange({ priceMax: value }));
  numGrid.append(proteinField.wrap, fatField.wrap, priceField.wrap);

  filterCard.append(
    el('div', 'cat-label', 'Место'),
    storeGroup.group,
    numGrid,
    el('div', 'cat-label', 'Цвет'),
    colorGroup.group,
  );

  const syncFilterToggle = () => {
    const n = activeFilterCount(state.filters);
    filterBadge.textContent = String(n);
    filterBadge.hidden = n === 0;
    filterToggle.classList.toggle('has-active', n > 0);
    filterToggle.classList.toggle('is-open', state.filtersOpen);
    filterToggle.setAttribute('aria-expanded', String(state.filtersOpen));
    filterToggle.setAttribute('aria-label', n > 0 ? `Фильтры, выбрано: ${n}` : 'Фильтры');
    filterCard.hidden = !state.filtersOpen;
  };

  filterToggle.addEventListener('click', () => {
    state.filtersOpen = !state.filtersOpen;
    syncFilterToggle();
  });

  const list = el('ul', 'card cat-list');
  list.id = 'cat-list';

  const empty = el('div', 'card empty cat-empty');
  empty.id = 'cat-empty';
  const emptyText = el('p', '', 'Ничего не найдено');
  const resetEmpty = el('button', 'cat-reset-btn', 'Сбросить фильтры');
  resetEmpty.type = 'button';
  resetEmpty.id = 'cat-reset';
  resetEmpty.addEventListener('click', resetAll);
  empty.append(emptyText, resetEmpty);

  const more = el('button', 'cat-more');
  more.type = 'button';
  more.id = 'cat-more';
  more.addEventListener('click', () => {
    state.shownLimit += PAGE_SIZE;
    draw(false);
  });

  const addFoodBtn = el('button', 'primary', 'Добавить блюдо');
  addFoodBtn.type = 'button';
  addFoodBtn.id = 'cat-add-food';
  addFoodBtn.addEventListener('click', () => state.lastProps?.onAddFood?.());

  root.replaceChildren(head, searchRow, mealGroup.group, filterCard, list, empty, more, addFoodBtn);

  const syncChips = () => {
    for (const btn of mealGroup.buttons) btn.setAttribute('aria-pressed', String(btn.dataset.value === state.filters.meal));
    for (const btn of storeGroup.buttons) btn.setAttribute('aria-pressed', String(btn.dataset.value === state.filters.store));
    for (const btn of colorGroup.buttons) btn.setAttribute('aria-pressed', String(btn.dataset.value === state.filters.color));
  };

  const syncReset = () => {
    resetTop.hidden = !hasActiveFilters(state.filters);
  };

  const syncInputs = () => {
    search.value = state.filters.query ?? '';
    proteinField.input.value = state.filters.proteinMin ?? '';
    fatField.input.value = state.filters.fatMax ?? '';
    priceField.input.value = state.filters.priceMax ?? '';
    syncChips();
    syncFilterToggle();
    syncReset();
  };

  const renderRow = (item, props) => {
    const row = el('li', `row cat-row${item.tone ? ` ${item.tone}` : ''}`);
    const btn = el('button', 'cat-item');
    btn.type = 'button';
    btn.addEventListener('click', () => props.onSelect?.(item));

    const body = el('span', 'cat-body');
    const nameRow = el('span', 'cat-name-row');
    nameRow.append(el('i', `cat-dot ${item.tone === 'good' ? 'green' : item.tone === 'bad' ? 'yellow' : 'white'}`));
    nameRow.append(el('b', '', item.name));

    const facts = [
      placeLabel(item),
      `${item.kcal} ккал`,
      `Б ${item.protein}`,
      `Ж ${item.fat}`,
      item.price !== null ? euro(item.price) : null,
    ].filter(Boolean).join(' · ');

    body.append(nameRow, el('small', '', facts));

    const excludedList = props.excluded ?? DEFAULT_EXCLUDED;
    const removableNotes = Object.entries(item.removable ?? {})
      .filter(([key]) => excludedList.includes(key))
      .map(([, note]) => note[0].toUpperCase() + note.slice(1));
    for (const note of removableNotes) body.append(el('small', 'cat-note', note));

    const limit = props.limitFor?.(item);
    if (limit) {
      const limitText = limit.nextKey && props.formatDate
        ? `Снова можно с ${props.formatDate(limit.nextKey, { day: 'numeric', month: 'long' })}`
        : `За 7 дней: ${limit.used} из ${limit.max}`;
      body.append(el('small', 'limit', limitText));
    }

    btn.append(createTile(item), body);
    row.append(btn);
    return row;
  };

  const animateOpening = (rows, props) => {
    const sample = rows.slice(0, 8);
    if (!sample.length) return;
    const enterFn = props.motion?.enter ?? state.lazyEnter;
    if (enterFn) {
      enterFn(sample);
      return;
    }
    if (typeof window !== 'undefined' && !state.lazyLoading) {
      state.lazyLoading = true;
      import('../motion.js').then((mod) => {
        state.lazyEnter = mod.enter;
      }).catch(() => {});
    }
  };

  const draw = (isOpening) => {
    const props = state.lastProps ?? {};
    const items = allCatalogItems(props.state);
    const filtered = filterItems(items, {
      ...state.filters,
      excluded: props.excluded ?? DEFAULT_EXCLUDED,
    });
    const visible = filtered.slice(0, state.shownLimit);
    const remaining = filtered.length - visible.length;

    count.textContent = String(filtered.length);
    list.hidden = visible.length === 0;
    empty.hidden = filtered.length > 0;
    addFoodBtn.hidden = filtered.length === 0;
    more.hidden = remaining <= 0;
    if (remaining > 0) more.textContent = `Показать ещё (ещё ${remaining})`;

    const rows = visible.map((item) => renderRow(item, props));
    list.replaceChildren(...rows);
    if (isOpening) animateOpening(rows, props);
  };

  syncInputs();
  return { state, draw };
}

export function renderCatalog(root, options = {}) {
  let controller = controllers.get(root);
  if (!controller) {
    controller = createController(root);
    controllers.set(root, controller);
  }
  controller.state.lastProps = options;
  controller.draw(Boolean(options.opening));
  return controller;
}
