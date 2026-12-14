// Ready meal sets. Dishes and prices were seen on the source page on 2026-12-14.
// kcal, protein and fat are estimates unless the source is marked "label".
const i = (name, grams, kcal, protein, fat) => ({ name, grams, kcal, protein, fat });

const LIDO_URL = 'https://wolt.com/lv/lva/riga/restaurant/lido-origo-bistro';
const RIMI_URL = 'https://www.rimi.lv/e-veikals/';
const STOCK_URL = 'https://wolt.com/lv/lva/riga/venue/stockmann-riga/items/kulinarija-12';
const OTHER_URL = 'https://wolt.com/lv/lva/riga';

export const PLACES = { lido: 'Lido', rimi: 'Rimi', stockmann: 'Stockmann', cafe: 'Кафе', delivery: 'Доставка' };

export const EXCLUSIONS = {
  offal: 'Печень и субпродукты', zucchini: 'Кабачки', eggplant: 'Баклажаны', tomato: 'Свежие помидоры',
  pork: 'Свинина', fish: 'Рыба', mushroom: 'Грибы', dairy: 'Творог и йогурт',
};
export const DEFAULT_EXCLUDED = ['offal', 'zucchini', 'eggplant', 'tomato'];

// Single LIDO dishes, used for "what to add".
export const LIDO = {
  mains: [
    { id: 'lm-fillet', name: 'Куриное филе гриль', price: 4.5, item: i('Cāļa fileja grilēta', 150, 230, 42, 6) },
    { id: 'lm-shashlik', name: 'Куриный шашлык', price: 5, item: i('Cāļa gaļas šašliks', 160, 260, 36, 12) },
    { id: 'lm-cheese', name: 'Филе с сыром и ананасом', price: 4.4, item: i('Cāļa fileja ar sieru un ananāsiem', 180, 380, 34, 22) },
    { id: 'lm-turkey', name: 'Котлета из индейки', price: 3.35, item: i('Tītara gaļas kotlete', 170, 270, 22, 14) },
    { id: 'lm-plov', name: 'Плов с курицей', price: 4.25, item: i('Cāļa gaļas plovs', 300, 450, 24, 15) },
    { id: 'lm-pollack', name: 'Минтай с сыром', price: 4.4, has: ['fish'], item: i('Mintaja fileja ar tomātiem un sieru', 200, 250, 28, 12) },
  ],
  sides: [
    { price: 1.2, item: i('Гречка (Griķi)', 150, 165, 6, 3) },
    { price: 2.35, item: i('Запечённый картофель', 200, 190, 5, 3) },
    { price: 2.5, item: i('Картофельное пюре', 200, 200, 4, 7) },
    { price: 2.25, item: i('Картофель дольками', 180, 270, 5, 11) },
    { price: 2.6, has: ['mushroom'], item: i('Рис с овощами и грибами', 200, 260, 5, 8) },
  ],
  salads: [
    { price: 1.2, item: i('Салат из свежей капусты', 100, 70, 1.5, 4) },
    { price: 1.2, item: i('Свекольный салат', 100, 90, 2, 4) },
    { price: 1.2, item: i('Морковный салат с семечками', 100, 130, 3, 8) },
  ],
};

const main = (id) => LIDO.mains.find((m) => m.id === id).item;
const side = (n) => LIDO.sides[n].item;
const salad = (n) => LIDO.salads[n].item;
const mash = side(2);
const wedges = side(3);

const lido = (id, name, price, items, extra = {}) => ({
  id, name, price, items, places: ['lido', 'delivery'], meals: ['lunch', 'dinner'], side: 1,
  source: { kind: 'estimate', url: LIDO_URL }, ...extra,
});
const shop = (place, id, meals, name, price, items, extra = {}) => ({
  id, name, price, items, places: [place], meals,
  source: { kind: 'estimate', url: place === 'rimi' ? RIMI_URL : place === 'stockmann' ? STOCK_URL : OTHER_URL }, ...extra,
});
const MAIN = ['lunch', 'dinner'];
const B = ['breakfast'];
const S = ['snack'];

export const SETS = [
  lido('s-l-fillet-buckwheat', 'Филе гриль + гречка + капуста', 6.9, [main('lm-fillet'), side(0), salad(0)]),
  lido('s-l-shashlik-potato', 'Шашлык куриный + картофель + свёкла', 8.55, [main('lm-shashlik'), side(1), salad(1)]),
  lido('s-l-satigais', 'Комплект SĀTĪGAIS: филе гриль', 8.75, [main('lm-fillet'), wedges, salad(2)], { remove: ['не берите чесночный соус'] }),
  lido('s-l-popularais', 'Комплект POPULĀRAIS: куриный шашлык', 9.35, [main('lm-shashlik'), wedges, salad(2)], { remove: ['не берите чесночный соус'] }),
  lido('s-l-gimenes', 'Комплект ĢIMENES HĪTS: котлета из индейки', 7, [main('lm-turkey'), mash, salad(0)]),
  lido('s-l-tradicionalais', 'Комплект TRADICIONĀLAIS: куриная котлета', 7.35, [i('Cāļa gaļas kotlete', 100, 220, 16, 14), mash, salad(0)], { remove: ['не берите грибной соус'] }),
  lido('s-l-brangais', 'Комплект BRANGAIS CĀLĒNS: курица с сыром', 8.75, [main('lm-cheese'), wedges, salad(0)], { remove: ['не берите укропный соус'] }),
  lido('s-l-plov', 'Плов с курицей + капуста', 5.45, [main('lm-plov'), salad(0)], { side: undefined }),
  lido('s-l-elegantais', 'Комплект ELEGANTAIS: минтай', 9.1, [main('lm-pollack'), side(4), salad(1)],
    { has: ['fish', 'mushroom'], removable: { tomato: 'снимите помидоры сверху рыбы' }, remove: ['не берите укропный соус'] }),

  shop('rimi', 's-r-fillet-pasta', MAIN, 'Филе De Lukss + макаронный салат + капуста', 5.94,
    [i('Vistas fileja De Lukss', 250, 338, 46, 11), i('Makaronu salāti ar vistu (полпачки)', 150, 267, 8, 17), i('Kāpostu burkānu salāti (полпачки)', 150, 90, 2, 5)], { side: 1 }),
  shop('rimi', 's-r-soup-fillet', MAIN, 'Суп с фрикадельками + филе De Lukss', 6.88,
    [i('Frikadeļu zupa', 400, 235, 13, 10), i('Vistas fileja De Lukss', 250, 338, 46, 11)]),
  shop('rimi', 's-r-fillet-syrniki', MAIN, 'Филе + сырники + свекольный салат', 6.09,
    [i('Vistas fileja De Lukss', 250, 338, 46, 11), i('Biezpiena plācenīši (полпачки)', 125, 279, 17, 11), i('Biešu salāti (полпачки)', 100, 75, 2, 4)], { has: ['dairy'], side: 1 }),
  shop('rimi', 's-r-tuna-greek', MAIN, 'Тунец (2 банки) + греческий салат', null,
    [i('Tunzivs Rimi Smart, 2 банки', 260, 260, 57, 3), i('Grieķu salāti', 300, 295, 11, 23)], { has: ['fish'], removable: { tomato: 'вынуть помидоры из салата' } }),
  shop('rimi', 's-r-sushi', MAIN, 'Суши с лососем + творог 0,5%', 6.88,
    [i('Suši izlase ar lasi', 300, 450, 20, 9), i('Biezpiens 0,5%', 275, 231, 49, 1.4)], { has: ['fish', 'dairy'], limit: 'sushi' }),

  shop('stockmann', 's-s-turkey-sandwich', MAIN, 'Индейка варёная + сэндвич с курицей', 9.6,
    [i('Vārīta tītara fileja', 200, 240, 44, 4), i('Trīsstūra polārmaize ar vistu', 201, 442, 19, 15)], { removable: { tomato: 'вынуть помидоры из сэндвича' } }),
  shop('stockmann', 's-s-caesar-gyros', MAIN, 'Салат Цезарь с курицей + куриный гирос', 8.87,
    [i('Cēzara salāti ar vistu (на вес)', 250, 400, 28, 25), i('Vistas giross (на вес)', 150, 210, 33, 6)], { removable: { tomato: 'вынуть помидоры черри' } }),
  shop('stockmann', 's-s-schnitzel', MAIN, 'Шницель из индейки + куриный гирос (разогреть)', 7.39,
    [i('Tītara šnicele Pomodorinas mērcē', 350, 455, 42, 18), i('Vistas giross (на вес)', 100, 140, 22, 4)]),

  shop('delivery', 's-d-yakisoba', MAIN, 'Wok to Walk: лапша якисоба с курицей', 9.7,
    [i('Yakisoba, протеин: vista', 400, 640, 38, 18)]),
  shop('delivery', 's-d-wrap', MAIN, 'Gan Bei: ролл с запечённым лососем', 7.5,
    [i('Gan bei Wrap ar ceptu lasi', 300, 580, 28, 24)], { has: ['fish'], removable: { tomato: 'вынуть помидоры из ролла' } }),

  shop('cafe', 's-c-hesburger', MAIN, 'Hesburger: салат с курицей + мини-салат', null,
    [i('Vistas salāti', 300, 270, 32, 11.5), i('Mini salāti', 100, 25, 1, 0.5)], { removable: { tomato: 'вынуть помидоры' } }),

  shop('rimi', 's-b-cottage-skyr', B, 'Творог 0,5% + клубничный skyr', 2.74,
    [i('Vājpiena biezpiens 0,5%', 275, 231, 49, 1.4), i('Skyr zemeņu (полбанки)', 150, 120, 13, 0.3)], { has: ['dairy'] }),
  shop('rimi', 's-b-syrniki', B, 'Сырники + skyr без добавок', 2.43,
    [i('Biezpiena plācenīši (полпачки)', 125, 279, 17, 11), i('Skyr bez piedevām (полбанки)', 200, 126, 22, 0.4)], { has: ['dairy'] }),
  shop('rimi', 's-b-protein', B, 'Белковый творог + протеиновый пудинг', 3.14,
    [i('Biezpiens protein 0,9%', 200, 170, 32, 1.8), i('Pudiņš Fit!', 150, 152, 15, 2.5)], { has: ['dairy'] }),
  shop('cafe', 's-b-caffeine', B, 'Caffeine: панини с курицей + чёрный кофе', null,
    [i('Panini ar vistas girosu (3/4)', 180, 390, 22, 14), i('Amerikāno', 350, 7, 0, 0)], { removable: { tomato: 'вынуть помидоры из панини' } }),
  shop('cafe', 's-b-hesburger', B, 'Hesburger: омлет с беконом + мини-салат (до 12:00)', null,
    [i('Brokastu omlete ar bekonu', 200, 396, 17, 23.5), i('Mini salāti', 100, 25, 1, 0.5)], { has: ['pork'], removable: { tomato: 'вынуть помидоры' } }),
  shop('delivery', 's-b-stockmann', B, 'Stockmann с доставкой: полсэндвича с курицей + гирос', 6.39,
    [i('Polārmaize ar vistu (половина)', 100, 220, 10, 7), i('Vistas giross', 100, 140, 22, 4)], { removable: { tomato: 'вынуть помидоры из сэндвича' } }),

  shop('rimi', 's-k-skyr', S, 'Skyr без добавок, 300 г', 1.85, [i('Skyr bez piedevām', 300, 189, 33, 0.6)], { has: ['dairy'] }),
  shop('rimi', 's-k-grain', S, 'Зернёный творог, 160 г', 0.79, [i('Graudainais biezpiens', 160, 157, 20, 6.4)], { has: ['dairy'] }),
  shop('rimi', 's-k-pudding', S, 'Протеиновый пудинг', 1.59, [i('Pudiņš Fit!', 150, 152, 15, 2.5)], { has: ['dairy'] }),
  shop('rimi', 's-k-bar', S, 'Протеиновый батончик Go On', 1.89, [i('Go On Double Chocolate', 45, 185, 15, 6.5)]),
  shop('stockmann', 's-k-gyros', S, 'Куриный гирос, 120 г', 1.79, [i('Vistas giross (на вес)', 120, 168, 26, 4.8)]),
];
