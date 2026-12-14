// Ready meal sets. Dishes and prices were seen on the source page on 2026-12-14.
// kcal, protein and fat are estimates unless the source is marked "label".
const i = (name, grams, kcal, protein, fat) => ({ name, grams, kcal, protein, fat });

const LIDO_URL = 'https://wolt.com/lv/lva/riga/restaurant/lido-origo-bistro';
const RIMI_URL = 'https://www.rimi.lv/e-veikals/';
const OTHER_URL = 'https://wolt.com/lv/lva/riga';

export const PLACES = { lido: 'Lido', rimi: 'Rimi', cili: 'Čili Pizza', ganbei: 'Gan Bei', bistro: 'Бистро 3 эт.', cafe: 'Кафе', delivery: 'Доставка' };

export const EXCLUSIONS = {
  offal: 'Печень и субпродукты', zucchini: 'Кабачки', eggplant: 'Баклажаны', tomato: 'Свежие помидоры',
  pork: 'Свинина', fish: 'Рыба', mushroom: 'Грибы', dairy: 'Творог и йогурт',
};
export const DEFAULT_EXCLUDED = ['offal', 'zucchini', 'eggplant', 'tomato'];

const CILI_URL = 'https://cilipizza.lv/';
const CILI_WOLT_URL = 'https://wolt.com/lv/lva/riga/restaurant/cili-pizza-origo';
const GANBEI_URL = 'https://ganbei.lv/gan-bei-pusdienas-piedavajums.11817.tx?l=en';

// Single LIDO dishes, used for "what to add".
export const LIDO = {
  mains: [
    { id: 'lm-fillet', name: 'Куриное филе гриль', price: 4.5, item: i('Cāļa fileja grilēta', 150, 230, 42, 6) },
    { id: 'lm-shashlik', name: 'Куриный шашлык', price: 5, item: i('Cāļa gaļas šašliks', 160, 260, 36, 12) },
    { id: 'lm-cheese', name: 'Филе с сыром и ананасом', price: 4.4, item: i('Cāļa fileja ar sieru un ananāsiem', 180, 380, 34, 22) },
    { id: 'lm-turkey', name: 'Котлета из индейки', price: 3.35, item: i('Tītara gaļas kotlete', 170, 270, 22, 14) },
    { id: 'lm-plov', name: 'Плов с курицей', price: 4.25, item: i('Cāļa gaļas plovs', 300, 450, 24, 15) },
    { id: 'lm-pollack', name: 'Минтай с сыром', price: 4.4, has: ['fish'], item: i('Mintaja fileja ar tomātiem un sieru', 200, 250, 28, 12) },
    { id: 'lm-cutlet', name: 'Куриная котлета', price: 1.9, item: i('Cāļa gaļas kotlete', 100, 220, 16, 14) },
  ],
  sides: [
    { price: 3.5, item: i('Бататное рагу (Batātes puķkāpostu ragū)', 200, 200, 5, 10) },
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
  source: { kind: 'estimate', url: place === 'rimi' ? RIMI_URL : OTHER_URL }, ...extra,
});
const delivery = (...args) => shop('delivery', ...args);
const wolt = (venue, id, meals, name, price, items, extra = {}) => delivery(id, meals, name, price, items,
  { source: { kind: 'estimate', url: `https://wolt.com/en/lva/riga/restaurant/${venue}` }, ...extra });
// Protein Intake publishes its own numbers; grams are estimates. Closed on Sunday.
const intake = (id, meals, name, price, items, extra = {}) => wolt('protein-intake', id, meals, name, price, items, {
  days: [1, 2, 3, 4, 5, 6], source: { kind: 'label', url: 'https://wolt.com/en/lva/riga/restaurant/protein-intake' }, ...extra,
});
// Rimi packs. A pack is eaten whole.
const pack = (price, name, grams, kcal, protein, fat, has) => ({ price, item: i(name, grams, kcal, protein, fat), ...(has && { has }) });
const R = {
  fillet: pack(2.99, 'Vistas fileja De Lukss', 250, 338, 46, 11),
  soup: pack(2.89, 'Frikadeļu zupa', 400, 235, 13, 10),
  cabbage: pack(1.99, 'Kāpostu burkānu salāti', 300, 180, 4, 10),
  beet: pack(1.19, 'Biešu salāti', 200, 150, 4, 8),
  pasta: pack(1.89, 'Makaronu salāti ar vistu', 300, 534, 16, 34),
  greek: pack(null, 'Grieķu salāti', 300, 295, 11, 23),
  curd: pack(0.69, 'Vājpiena biezpiens 0,5%', 180, 151, 32, 1, ['dairy']),
  grain: pack(0.79, 'Graudainais biezpiens (зернёный творог)', 160, 157, 20, 6, ['dairy']),
  skyr: pack(1.45, 'Skyr без добавок', 400, 252, 44, 1, ['dairy']),
  sweetSkyr: pack(1.39, 'Skyr, любой вкус', 300, 240, 26, 1, ['dairy']),
  pudding: pack(1.59, 'Протеиновый пудинг Fit!, любой вкус', 150, 152, 15, 3, ['dairy']),
  syrniki: pack(2.99, 'Biezpiena plācenīši (сырники)', 250, 558, 34, 22, ['dairy']),
  smoothie: pack(2.39, 'Proteīna smūtijs Smiltene', 460, 345, 41, 2, ['dairy']),
};
const rimi = (id, meals, name, packs, extra = {}) => shop('rimi', id, meals, name,
  Math.round(packs.reduce((sum, p) => sum + p.price, 0) * 100) / 100, packs.map((p) => p.item),
  { ...(packs.some((p) => p.has) && { has: ['dairy'] }), ...extra });
const MAIN = ['lunch', 'dinner'];
const B = ['breakfast'];
const S = ['snack'];

// Cili business lunch and breakfast: weekdays, on the spot. The lunch menu rotates by week.
const cili = (id, meals, name, price, items, extra = {}) => ({
  id, name, price, items, places: ['cili'], meals, days: [1, 2, 3, 4, 5],
  source: { kind: 'estimate', url: CILI_URL }, ...extra,
});
const ciliNote = 'по будням 12–16, меню меняется по неделям';

// Gan Bei business lunch: weekdays 11–16, not delivered, from 8 EUR per person. Dishes change daily,
// so they are not bound to a day. Soups and rolls seen on the lunch images, 2026-12-14.
const dish = (price, name, grams, kcal, protein, fat, has) => ({ price, item: i(name, grams, kcal, protein, fat), ...(has && { has }) });
const SOUPS = [
  dish(3, 'Miso ar nūdelēm', 300, 140, 6, 2),
  dish(3, 'Gaišā zupa', 300, 60, 3, 2, ['mushroom']),
  dish(3, 'Vistas zupa ar olu nūdelēm', 300, 220, 14, 6, ['mushroom']),
  dish(3, 'Miso ar tamago un rīsiem', 300, 140, 7, 5),
  dish(3, 'Tomātu zupa ar vistu', 300, 160, 11, 6),
  dish(3.5, 'Skābi asā zupa ar vistu', 300, 150, 10, 6, ['mushroom']),
  dish(3.5, 'Miso ar garnelēm un nūdelēm', 300, 180, 10, 3, ['fish']),
  dish(3.5, 'Miso ar lasi un rīsiem', 300, 170, 10, 5, ['fish']),
  dish(3.5, 'Pīles zupa', 300, 180, 12, 8, ['mushroom']),
  dish(3.5, 'Miso ar jūras veltēm', 300, 110, 9, 3, ['fish']),
];
const ROLLS = [
  dish(6.5, 'Meiro maki', 220, 420, 16, 18, ['fish']),
  dish(6.5, 'Salmon grill maki', 220, 440, 18, 16, ['fish']),
  dish(6.5, 'Kitami maki', 220, 430, 15, 18, ['fish']),
  dish(6.5, 'Izumo maki', 220, 400, 14, 16, ['fish']),
  dish(6.5, 'Yukka maki', 220, 420, 18, 14, ['fish']),
];
const ganbei = (id, name, parts, extra = {}) => ({
  id, name, price: 6.5 + SOUPS[0].price, items: [...parts, SOUPS[0].item], places: ['ganbei'], meals: ['lunch'],
  days: [1, 2, 3, 4, 5], side: 1, remove: ['обед по будням 11–16, только на месте; блюдо дня может отсутствовать'],
  source: { kind: 'estimate', url: GANBEI_URL }, ...extra,
});
// limit 'fastfood' (2 in 7 days), chosen by hand: Cili fried strips and sweet-sour noodles,
// Gan Bei sweet-sour, Kung Pao and cashew chicken. Ready LIDO sets are not limited.
const FAST = 'fastfood';
const BISTRO_URL = 'https://origo.lv/';
const bistro = (id, name, items) => ({
  id, name, price: 6, items, places: ['bistro'], meals: ['lunch'], side: 1,
  remove: ['горячее, гарнир и салат выбираете на месте'], source: { kind: 'estimate', url: BISTRO_URL },
});
const gbSalad = (id, name, price, item, extra = {}) => ({
  id, name, price, items: [item], places: ['ganbei'], meals: ['lunch', 'dinner'],
  source: { kind: 'estimate', url: 'https://ganbei.lv/salads.84.pg?l=en' }, ...extra,
});
const eggRice = i('Рис с яйцом и горошком', 200, 320, 8, 8);
const vegRice = i('Рис с овощами', 200, 290, 6, 6);
export const SETS = [
  cili('s-c-karbonade', ['lunch'], 'Обед: куриное филе с ананасом и сыром + рис + салат', 5.99,
    [i('Vistas filejas karbonāde ar ananasiem un sieru', 160, 380, 34, 22), i('Balto un savvaļas rīsu maisījums', 150, 200, 4, 2), i('Svaigu dārzeņu salāti', 120, 90, 1.5, 7)],
    { side: 1, remove: [ciliNote, 'цена с картой TIAMO'], removable: { tomato: 'вынуть помидоры из салата' } }),
  cili('s-c-cod', ['lunch'], 'Обед: треска с йогуртовым соусом + картофель + салаты', 5.99,
    [i('Cepta mencas fileja ar pesto-jogurta mērci', 170, 260, 30, 13), i('Vārīti un apcepti kartupeļi', 200, 210, 4, 6), i('Kāpostu un biešu salāti', 150, 150, 2, 10)],
    { side: 1, has: ['fish'], remove: [ciliNote, 'цена с картой TIAMO'] }),
  cili('s-c-strips', ['lunch'], 'Обед: курица в кисло-сладком соусе с лапшой', 5.49,
    [i('Vistas filejas strēmeles ar olu nūdelēm', 350, 560, 32, 15)],
    { limit: FAST, remove: [ciliNote, 'цена с картой TIAMO'], removable: { zucchini: 'вынуть кабачки' } }),
  { id: 's-c-strips-salad', name: 'Салат с хрустящими куриными палочками', price: 5.99, places: ['cili', 'delivery'], meals: ['lunch', 'dinner'], limit: FAST,
    items: [i('Salāti ar kraukšķīgajiem vistas stienīšiem', 300, 520, 28, 33)], removable: { tomato: 'вынуть помидоры черри' }, source: { kind: 'estimate', url: CILI_WOLT_URL } },
  { id: 's-c-caesar', name: 'Салат Цезарь с курицей', price: 6.59, places: ['cili', 'delivery'], meals: ['lunch', 'dinner'],
    items: [i('Cēzara salāti ar vistas gaļu', 280, 480, 33, 30)], source: { kind: 'estimate', url: CILI_WOLT_URL } },
  cili('s-c-omelet', ['breakfast'], 'Завтрак: омлет + тосты + салат', 7,
    [i('Omlete, 2 olas', 130, 220, 14, 17), i('Grauzdēti tosti', 50, 130, 4, 2), i('Svaigu dārzeņu salāti', 100, 80, 1, 6)],
    { days: undefined, remove: ['не берите майонезный соус', 'по будням до 12:00, в выходные до 14:00'], removable: { tomato: 'вынуть помидоры из салата' } }),
  cili('s-c-oats', ['breakfast'], 'Завтрак: овсянка с вишнёвым соусом', 4,
    [i('Auzu pārslu biezputra ar ķiršu mērci', 300, 330, 10, 8)], { days: undefined, remove: ['по будням до 12:00, в выходные до 14:00'] }),

  ganbei('s-g-sweet', 'Курица в кисло-сладком соусе + рис + суп',
    [i('Vistas gaļa saldskābā mērcē', 220, 380, 30, 14), eggRice], { limit: FAST }),
  ganbei('s-g-kungpao', 'Курица Кунг Пао + рис + суп',
    [i('Vistas fileja Kung Pao', 220, 420, 34, 24), eggRice], { limit: FAST }),
  ganbei('s-g-cashew', 'Курица с кешью + рис басмати + суп',
    [i('Vistas gaļa ar Indijas riekstiem', 220, 450, 33, 26), i('Tvaicēti rīsi Basmati', 200, 260, 5, 1)], { limit: FAST }),
  ganbei('s-g-singapore', 'Курица по-сингапурски + рис с овощами + суп',
    [i('Vistas gaļa Singapūras gaumē', 220, 330, 32, 14), vegRice], { has: ['mushroom'] }),
  ganbei('s-g-eggplant', 'Курица с баклажанами + рис + суп',
    [i('Vistas gaļa ar baklažāniem', 220, 320, 28, 16), eggRice], { removable: { eggplant: 'попросить без баклажанов' } }),
  ganbei('s-g-pork', 'Свиное филе в устричном соусе + рис + суп',
    [i('Cūkgaļas fileja čili austeru mērcē', 220, 330, 32, 14), eggRice], { has: ['pork', 'mushroom'] }),
  ganbei('s-g-prawn', 'Тигровые креветки с помидорами и базиликом + рис + суп',
    [i('Tīģergarneles tomātu-bazilika mērcē', 220, 260, 22, 10), vegRice], { has: ['fish'], removable: { tomato: 'попросить без помидоров' } }),
  ganbei('s-g-sushi', 'Обеденные роллы + суп', [ROLLS[0].item], { has: ['fish'], side: undefined, limit: 'sushi' }),

  bistro('s-bi-chicken', 'Курица + рис + морковный салат',
    [i('Горячее из курицы', 180, 320, 34, 17), i('Рис', 200, 260, 5, 1), i('Морковный салат', 100, 130, 3, 8)]),
  bistro('s-bi-stew', 'Мясное рагу + картофель + свёкла или капуста',
    [i('Мясное рагу', 250, 350, 26, 21), i('Картофель', 200, 190, 5, 3), i('Свекольный салат', 100, 90, 2, 4)]),

  { id: 's-l-caesar', name: 'Салат Цезарь с курицей (готовый)', price: 6.15, places: ['lido', 'delivery'], meals: ['lunch', 'dinner'],
    items: [i('Cēzara salāti ar cāļa krūtiņu', 240, 380, 27, 25)], removable: { tomato: 'вынуть помидоры черри' }, source: { kind: 'estimate', url: LIDO_URL } },

  gbSalad('s-gs-chicken-caesar', 'Салат Цезарь с курицей (Gan Bei)', 10.8, i('Caesar with chicken', 300, 500, 32, 32)),
  gbSalad('s-gs-thai', 'Тайский салат с курицей и ананасом', 11.2, i('Thai chicken salad', 300, 450, 28, 22)),
  gbSalad('s-gs-prawn', 'Салат с тигровыми креветками', 12.4, i('Tiger prawn salad', 280, 300, 22, 16), { has: ['fish'] }),
  gbSalad('s-gs-prawn-caesar', 'Цезарь с тигровыми креветками', 12.1, i('Caesar with tiger prawns', 300, 450, 24, 30), { has: ['fish'] }),
  gbSalad('s-gs-duck', 'Салат с уткой унаги, яблоком и клубникой', 13.8, i('Unagi duck salad', 300, 520, 24, 30)),

  lido('s-l-fillet-ragu', 'Филе гриль + бататное рагу + капуста', 9.2, [main('lm-fillet'), side(0), salad(0)]),
  lido('s-l-shashlik-potato', 'Шашлык куриный + картофель + свёкла', 8.55, [main('lm-shashlik'), side(1), salad(1)]),
  lido('s-l-satigais', 'Комплект SĀTĪGAIS: филе гриль', 8.75, [main('lm-fillet'), wedges, salad(2)], { remove: ['не берите чесночный соус'] }),
  lido('s-l-popularais', 'Комплект POPULĀRAIS: куриный шашлык', 9.35, [main('lm-shashlik'), wedges, salad(2)], { remove: ['не берите чесночный соус'] }),
  lido('s-l-gimenes', 'Комплект ĢIMENES HĪTS: котлета из индейки', 7, [main('lm-turkey'), mash, salad(0)]),
  lido('s-l-tradicionalais', 'Комплект TRADICIONĀLAIS: куриная котлета', 7.35, [i('Cāļa gaļas kotlete', 100, 220, 16, 14), mash, salad(0)], { remove: ['не берите грибной соус'] }),
  lido('s-l-brangais', 'Комплект BRANGAIS CĀLĒNS: курица с сыром', 8.75, [main('lm-cheese'), wedges, salad(0)], { remove: ['не берите укропный соус'] }),
  lido('s-l-plov', 'Плов с курицей + капуста', 5.45, [main('lm-plov'), salad(0)], { side: undefined }),
  lido('s-l-elegantais', 'Комплект ELEGANTAIS: минтай', 9.1, [main('lm-pollack'), side(4), salad(1)],
    { has: ['fish', 'mushroom'], remove: ['не берите укропный соус'] }),

  rimi('s-r-fillet-pasta', MAIN, 'Филе De Lukss + капустный салат', [R.fillet, R.cabbage]),
  rimi('s-r-soup-fillet', MAIN, 'Суп с фрикадельками + филе De Lukss', [R.soup, R.fillet]),
  rimi('s-r-fillet-syrniki', MAIN, 'Филе De Lukss + свекольный салат', [R.fillet, R.beet]),
  shop('rimi', 's-r-sushi', MAIN, 'Суши с лососем + творог 0,5%', null,
    [i('Suši izlase ar lasi', 300, 450, 20, 9), R.curd.item], { has: ['fish', 'dairy'], limit: 'sushi' }),

  delivery('s-d-balts-salmon', MAIN, 'BALTS: лосось с лаймом и кокосом', 10.5,
    [i('BALTS лосось лайм-кокос', 350, 550, 30, 30)], { has: ['fish'] }),
  delivery('s-d-balts-roll', MAIN, 'BALTS: ролл с лососем и икрой', 9,
    [i('BALTS ролл лосось-икра', 250, 430, 20, 15)], { has: ['fish'] }),
  delivery('s-d-balts-soup', MAIN, 'BALTS: куриный суп + ролл-тортилья', 10.2,
    [i('BALTS куриный суп', 300, 200, 16, 8), i('BALTS тортилья с курицей', 220, 420, 24, 16)]),
  delivery('s-d-sapa-pho', MAIN, 'SAPA: куриный фо, малый', 11.74, [i('SAPA фо с курицей', 500, 400, 28, 8)]),
  delivery('s-d-hesburger-mini', ['breakfast', ...MAIN], 'Hesburger: салат с курицей + мини-салат (доставка)', 9.3,
    [i('Vistas salāti', 300, 270, 32, 11.5), i('Mini salāti', 100, 25, 1, 0.5)], { removable: { tomato: 'вынуть помидоры' } }),
  delivery('s-d-hesburger-burger', MAIN, 'Hesburger: салат с курицей + мини-бургер набор', 9.85,
    [i('Vistas salāti', 300, 270, 32, 11.5), i('Мини куриный бургер набор', 110, 260, 13, 9)], { limit: 'burger', removable: { tomato: 'вынуть помидоры' } }),
  delivery('s-d-cili-pancakes', B, 'Čili: блинчики с лососем и с ветчиной', 9.58,
    [i('Pankūkas ar lasi', 200, 420, 18, 22), i('Pankūkas ar šķiņķi', 200, 430, 17, 18)], { has: ['fish', 'pork'] }),
  // Wolt prices seen on the venue pages, 2026-12-14.
  wolt('lage-origo', 's-d-lage-salmon', MAIN, 'Lage: лосось с овощами и крупой', 9,
    [i('Laša fileja ar dārzeņiem un graudaugiem', 330, 480, 30, 22)], { has: ['fish'] }),
  wolt('lage-origo', 's-d-lage-breast', MAIN, 'Lage: куриная грудка с картофельной запеканкой + куриный суп', 9.9,
    [i('Vistas krūtiņa ar kartupeļu sacepumu', 350, 450, 32, 18), i('Vistas zupa ar mājas nūdelēm', 290, 150, 9, 5)]),
  wolt('lage-origo', 's-d-lage-plov', MAIN, 'Lage: куриный плов + рыба в маринаде', 10.3,
    [i('Vistas plovs', 400, 560, 26, 16), i('Zivs marinādē', 200, 260, 30, 14)], { has: ['fish'] }),
  wolt('lage-origo', 's-d-lage-caesar', MAIN, 'Lage: салат Цезарь + врап с копчёной курицей', 11,
    [i('Cēzara salāti ar vistu un olu', 175, 245, 18, 16), i('Vraps ar kūpinātu vistu', 200, 380, 20, 14)]),
  wolt('big-bad-bagels', 's-d-bbb-salads', MAIN, 'Big Bad Bagels: куриный салат + салат с тунцом', 10,
    [i('Vistas salāti (с майонезом)', 180, 310, 25, 23), i('Tunča salāti (с майонезом)', 180, 300, 24, 22)], { has: ['fish'] }),
  intake('s-d-pi-tuna-salad', MAIN, 'Protein Intake: салат с тунцом', 12, [i('Tunča salāti', 300, 301, 36.8, 5.2)], { has: ['fish'] }),
  intake('s-d-pi-tuna-tortilla', MAIN, 'Protein Intake: тортилья с тунцом', 12, [i('Tunča tortilla', 250, 291, 35, 1.3)], { has: ['fish'] }),
  intake('s-d-pi-chicken-tortilla', MAIN, 'Protein Intake: куриная тортилья', 12, [i('Vistas tortilla', 300, 651, 39.3, 10.7)]),
  intake('s-d-pi-bagel', ['breakfast', ...MAIN], 'Protein Intake: бейгл с тунцом + арахисовый шарик', 10.5,
    [i('Bagel ar tunci', 200, 462, 36.8, 5.2), i('Zemesriekstu proteīna bumbiņa', 50, 255, 9.2, 13.4)], { has: ['fish'] }),
  wolt('kama-kura-origo', 's-d-kama-ramen', MAIN, 'Kama Kura: рамен мисо с курицей', 9.4,
    [i('Ramen Miso Tare ar vistu', 500, 600, 30, 20)]),
  wolt('mysushi-origo', 's-d-mysushi-poke', MAIN, 'MySushi: поке с курицей', 10.9,
    [i('Poke bowl ar vistu', 450, 550, 28, 18)], { has: ['mushroom'] }),

  shop('cafe', 's-c-hesburger', MAIN, 'Hesburger: салат с курицей + мини-салат', null,
    [i('Vistas salāti', 300, 270, 32, 11.5), i('Mini salāti', 100, 25, 1, 0.5)], { removable: { tomato: 'вынуть помидоры' } }),

  rimi('s-b-cottage-skyr', B, 'Творог 0,5% + skyr', [R.curd, R.sweetSkyr]),
  rimi('s-b-syrniki', B, 'Сырники, вся пачка', [R.syrniki]),
  rimi('s-b-protein', B, 'Зернёный творог + протеиновый пудинг', [R.grain, R.pudding]),
  rimi('s-b-smoothie', B, 'Протеиновый смузи Smiltene', [R.smoothie]),
  shop('cafe', 's-b-caffeine', B, 'Caffeine: панини с курицей + чёрный кофе', null,
    [i('Panini ar vistas girosu (3/4)', 180, 390, 22, 14), i('Amerikāno', 350, 7, 0, 0)], { removable: { tomato: 'вынуть помидоры из панини' } }),
  shop('cafe', 's-b-hesburger', B, 'Hesburger: омлет с беконом + мини-салат (до 12:00)', null,
    [i('Brokastu omlete ar bekonu', 200, 396, 17, 23.5), i('Mini salāti', 100, 25, 1, 0.5)], { has: ['pork'], removable: { tomato: 'вынуть помидоры' } }),
  rimi('s-k-skyr', S, 'Skyr, упаковка', [R.sweetSkyr]),
  rimi('s-k-grain', S, 'Зернёный творог', [R.grain]),
  rimi('s-k-pudding', S, 'Протеиновый пудинг', [R.pudding]),
  shop('rimi', 's-k-bar', S, 'Протеиновый батончик Go On', 1.89, [i('Go On Double Chocolate', 45, 185, 15, 6.5)]),
];

// Ready salads to add to a lunch or dinner.
const lidoSalad = (id, name, price, item, extra = {}) => ({ id, name, price, item, places: ['lido', 'delivery'], ...extra });
export const SALADS = [
  lidoSalad('x-cabbage', 'Салат из свежей капусты', 1.2, i('Svaigu kāpostu salāti', 100, 70, 1.5, 4)),
  lidoSalad('x-beet', 'Свекольный с огурцами', 1.2, i('Biešu salāti', 100, 90, 2, 4)),
  lidoSalad('x-carrot', 'Морковный с семечками', 1.2, i('Burkānu salāti', 100, 130, 3, 8)),
  lidoSalad('x-carrot-asia', 'Морковь по-азиатски', 1.2, i('Burkānu salāti Āzijas gaumē', 100, 100, 1.5, 6)),
  lidoSalad('x-radish', 'Салат из редьки со сметаной', 1.55, i('Rutku salāti', 100, 80, 2, 5), { has: ['dairy'] }),
  lidoSalad('x-bulgur', 'Булгур с фетой и манго', 4.4, i('Bulgura salāti', 250, 390, 11, 18), { has: ['dairy'] }),
  lidoSalad('x-batat', 'Салат с бататом и свёклой', 5.35, i('Salāti ar batāti', 270, 400, 7, 25), { removable: { tomato: 'вынуть помидоры' } }),
];

// Lists of dishes that can replace each other inside a set of that place.
const bistroDish = (name, grams, kcal, protein, fat) => ({ price: 0, item: i(name, grams, kcal, protein, fat) });
export const SWAPS = {
  ganbei: [SOUPS, ROLLS],
  lido: [LIDO.mains, LIDO.sides, LIDO.salads],
  bistro: [
    [bistroDish('Горячее из курицы', 180, 320, 34, 17), bistroDish('Мясное рагу', 250, 350, 26, 21)],
    [bistroDish('Рис', 200, 260, 5, 1), bistroDish('Картофель', 200, 190, 5, 3)],
    [bistroDish('Морковный салат', 100, 130, 3, 8), bistroDish('Свекольный салат', 100, 90, 2, 4), bistroDish('Салат из свежей капусты', 100, 70, 1.5, 4)],
  ],
  rimi: [
    [R.fillet, R.soup],
    [R.cabbage, R.beet, R.pasta, R.greek],
    [R.curd, R.grain, R.skyr, R.sweetSkyr, R.pudding, R.syrniki, R.smoothie],
  ],
};
