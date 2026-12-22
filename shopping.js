import { BREAKFAST } from './data/breakfast.js';
import { SETS } from './sets.js';

// Morning shopping list: tomorrow's planned breakfast, grouped per store.
// planned[dateKey] = { breakfast: [itemId] }. A repeated id means more packs.

const products = () => new Map([
  ...BREAKFAST.map((b) => [b.id, { name: b.name, store: b.place.toLowerCase(), price: b.price }]),
  ...SETS.filter((s) => s.meals.includes('breakfast')).flatMap((s) =>
    s.places.map((p) => [s.id, { name: s.name, store: p, price: s.price }])),
]);

export function setPlanned(state, key, ids) {
  const planned = { ...state.planned, [key]: { breakfast: [...ids] } };
  return { ...state, planned };
}

// price null stays null: the item is listed, not counted, and missingPrice is true.
export function morningList(state, key, stores = ['rimi', 'maxima']) {
  const ids = state.planned?.[key]?.breakfast ?? [];
  const known = products();
  const packs = new Map();
  for (const id of ids) {
    if (known.has(id)) packs.set(id, (packs.get(id) ?? 0) + 1);
  }
  const groups = [];
  for (const store of stores) {
    const items = [];
    let total = 0;
    let missingPrice = false;
    for (const [id, n] of packs) {
      const p = known.get(id);
      if (p.store !== store) continue;
      items.push({ name: p.name, packs: n, price: p.price ?? null });
      if (typeof p.price === 'number') total += p.price * n;
      else missingPrice = true;
    }
    if (items.length) groups.push({ store, items, total: Math.round(total * 100) / 100, missingPrice });
  }
  return groups;
}
