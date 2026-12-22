// Deterministic colour letter tile for stores and brands (no retailer photos).

const PLACE_NAMES = {
  rimi: 'Rimi',
  maxima: 'Maxima',
  lido: 'Lido',
  ganbei: 'Gan Bei',
  cili: 'Cili',
  bistro: 'Bistro',
  cafe: 'Cafe',
  delivery: 'Доставка',
  home: 'Дом',
  origo: 'Origo',
};

const FIXED_TONES = {
  rimi: 0,
  home: 0,
  maxima: 1,
  lido: 2,
  origo: 3,
  bistro: 3,
  cafe: 3,
  ganbei: 4,
  cili: 5,
};

function resolveLabel(item) {
  const candidates = [
    item?.brand,
    item?.placeLabel,
    item?.place,
    item?.store,
    item?.places?.[0],
    item?.stores?.[0],
    item?.name,
  ];
  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const firstPart = trimmed.split(',')[0].trim();
    const mapped = PLACE_NAMES[firstPart.toLowerCase()];
    return mapped ?? firstPart;
  }
  return '';
}

function resolveTone(label) {
  const lower = label.toLowerCase();
  if (Object.hasOwn(FIXED_TONES, lower)) return FIXED_TONES[lower];
  for (const [prefix, tone] of Object.entries(FIXED_TONES)) {
    if (lower.includes(prefix)) return tone;
  }
  let hash = 0;
  for (const ch of lower) {
    hash = (hash * 31 + ch.codePointAt(0)) % 6;
  }
  return hash;
}

export function itemTileInfo(item) {
  const label = resolveLabel(item);
  const match = label.match(/\p{L}/u);
  const letter = match ? match[0].toUpperCase() : '•';
  const tone = resolveTone(label);
  return { letter, tone, label };
}

export function createTile(item) {
  const { letter, tone } = itemTileInfo(item);
  const node = document.createElement('span');
  node.className = `tile tile-${tone}`;
  node.setAttribute('aria-hidden', 'true');
  node.textContent = letter;
  return node;
}
