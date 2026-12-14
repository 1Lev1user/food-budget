// Ready meal sets. Dishes and prices were seen on the source page on 2026-12-14.
// kcal, protein and fat are estimates unless the source is marked "label".
const i = (name, grams, kcal, protein, fat) => ({ name, grams, kcal, protein, fat });

const LIDO_URL = 'https://wolt.com/lv/lva/riga/restaurant/lido-origo-bistro';
const RIMI_URL = 'https://www.rimi.lv/e-veikals/';
const STOCK_URL = 'https://wolt.com/lv/lva/riga/venue/stockmann-riga/items/kulinarija-12';
const OTHER_URL = 'https://wolt.com/lv/lva/riga';

export const PLACES = { lido: 'Lido', rimi: 'Rimi', stockmann: 'Stockmann', cili: 'Čili Pizza', ganbei: 'Gan Bei', bistro: 'Бистро 3 эт.', cafe: 'Кафе', delivery: 'Доставка' };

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
  source: { kind: 'estimate', url: place === 'rimi' ? RIMI_URL : place === 'stockmann' ? STOCK_URL : OTHER_URL }, ...extra,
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

// Gan Bei business lunch: weekdays 11–16, not delivered, from 8 EUR per person.
const ganbei = (id, day, name, price, items, extra = {}) => ({
  id, name, price, items, places: ['ganbei'], meals: ['lunch'], days: [day], side: 1,
  from: '2026-12-14', until: '2026-12-18', remove: ['обед по будням 11–16, только на месте'],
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

  ganbei('s-g-mon', 1, 'Понедельник: курица в кисло-сладком соусе + рис + суп', 9.5,
    [i('Vistas gaļa saldskābā mērcē', 220, 380, 30, 14), eggRice, i('Gaišā zupa', 300, 60, 3, 2)], { has: ['mushroom'], limit: FAST }),
  ganbei('s-g-tue', 2, 'Вторник: курица Кунг Пао + рис + суп с курицей', 10,
    [i('Vistas fileja Kung Pao', 220, 420, 34, 24), eggRice, i('Skābi asā zupa ar vistu', 300, 150, 10, 6)], { has: ['mushroom'], limit: FAST }),
  ganbei('s-g-wed', 3, 'Среда: курица с кешью + рис басмати + суп с лапшой', 9.5,
    [i('Vistas gaļa ar Indijas riekstiem', 220, 450, 33, 26), i('Tvaicēti rīsi Basmati', 200, 260, 5, 1), i('Vistas zupa ar olu nūdelēm', 300, 220, 14, 6)], { has: ['mushroom'], limit: FAST }),
  ganbei('s-g-thu', 4, 'Четверг: курица по-сингапурски + рис с овощами + мисо', 9.5,
    [i('Vistas gaļa Singapūras gaumē', 220, 330, 32, 14), i('Rīsi ar dārzeņiem', 200, 290, 6, 6), i('Miso ar tamago un rīsiem', 300, 140, 7, 5)], { has: ['mushroom'] }),
  ganbei('s-g-fri', 5, 'Пятница: роллы с лососем и креветками + мисо', 10,
    [i('Yukka maki', 220, 420, 18, 14), i('Miso ar jūras veltēm', 300, 110, 9, 3)], { has: ['fish'], side: undefined, limit: 'sushi' }),
  // Shown once the dated week above is over.
  { id: 's-g-lunch', name: 'Обед Gan Bei: блюдо из курицы с рисом + суп', price: 9.5, places: ['ganbei'], meals: ['lunch'], days: [1, 2, 3, 4, 5], from: '2026-12-19', side: 1,
    items: [i('Блюдо дня из курицы', 220, 400, 31, 18), i('Рис', 200, 300, 6, 5), i('Суп дня', 300, 130, 8, 4)],
    remove: ['по будням 11–16, только на месте; блюда меняются каждый день'], source: { kind: 'estimate', url: GANBEI_URL } },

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
  gbSalad('s-gs-salmon', 'Татаки из лосося с корнем лотоса', 12.5, i('Salmon tataki salad', 280, 400, 24, 24), { has: ['fish'] }),
  gbSalad('s-gs-tuna', 'Татаки из тунца с корнем лотоса', 13.2, i('Tuna tataki salad', 280, 320, 30, 14), { has: ['fish'] }),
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
  shop('rimi', 's-r-tuna-greek', MAIN, 'Тунец (2 банки) + греческий салат', null,
    [i('Tunzivs Rimi Smart, 2 банки', 260, 260, 57, 3), i('Grieķu salāti', 300, 295, 11, 23)], { has: ['fish'], removable: { tomato: 'вынуть помидоры из салата' } }),
  shop('rimi', 's-r-sushi', MAIN, 'Суши с лососем + творог 0,5%', null,
    [i('Suši izlase ar lasi', 300, 450, 20, 9), R.curd.item], { has: ['fish', 'dairy'], limit: 'sushi' }),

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

  rimi('s-b-cottage-skyr', B, 'Творог 0,5% + skyr', [R.curd, R.sweetSkyr]),
  rimi('s-b-syrniki', B, 'Сырники, вся пачка', [R.syrniki]),
  rimi('s-b-protein', B, 'Зернёный творог + протеиновый пудинг', [R.grain, R.pudding]),
  shop('cafe', 's-b-caffeine', B, 'Caffeine: панини с курицей + чёрный кофе', null,
    [i('Panini ar vistas girosu (3/4)', 180, 390, 22, 14), i('Amerikāno', 350, 7, 0, 0)], { removable: { tomato: 'вынуть помидоры из панини' } }),
  shop('cafe', 's-b-hesburger', B, 'Hesburger: омлет с беконом + мини-салат (до 12:00)', null,
    [i('Brokastu omlete ar bekonu', 200, 396, 17, 23.5), i('Mini salāti', 100, 25, 1, 0.5)], { has: ['pork'], removable: { tomato: 'вынуть помидоры' } }),
  shop('delivery', 's-b-stockmann', B, 'Stockmann с доставкой: сэндвич с курицей', null,
    [i('Trīsstūra polārmaize ar vistu', 201, 442, 19, 15)], { removable: { tomato: 'вынуть помидоры из сэндвича' } }),

  rimi('s-k-skyr', S, 'Skyr, упаковка', [R.sweetSkyr]),
  rimi('s-k-grain', S, 'Зернёный творог', [R.grain]),
  rimi('s-k-pudding', S, 'Протеиновый пудинг', [R.pudding]),
  shop('rimi', 's-k-bar', S, 'Протеиновый батончик Go On', 1.89, [i('Go On Double Chocolate', 45, 185, 15, 6.5)]),
  shop('stockmann', 's-k-gyros', S, 'Куриный гирос, 120 г', 1.79, [i('Vistas giross (на вес)', 120, 168, 26, 4.8)]),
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
  lido: [LIDO.mains, LIDO.sides, LIDO.salads],
  bistro: [
    [bistroDish('Горячее из курицы', 180, 320, 34, 17), bistroDish('Мясное рагу', 250, 350, 26, 21)],
    [bistroDish('Рис', 200, 260, 5, 1), bistroDish('Картофель', 200, 190, 5, 3)],
    [bistroDish('Морковный салат', 100, 130, 3, 8), bistroDish('Свекольный салат', 100, 90, 2, 4), bistroDish('Салат из свежей капусты', 100, 70, 1.5, 4)],
  ],
  rimi: [
    [R.fillet, R.soup],
    [R.cabbage, R.beet, R.pasta, R.greek],
    [R.curd, R.grain, R.skyr, R.sweetSkyr, R.pudding, R.syrniki],
  ],
};
