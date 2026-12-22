// Ready dinner items near Origo, Riga (Wolt Origo venues and Rimi e-veikals).
// Sources: docs/research/shop-prices-dinner-2026-12-22.md List A (checked 2026-12-21 / 2026-12-22)
// and docs/research/shop-prices-extra-2026-12-22.md List A (pork, fish, seafood, mushrooms; checked 2026-12-22).
// Wolt rows have no published nutrition: portion grams, kcal, protein and fat are estimates (source.kind: "estimate").
// Rimi rows publish per-100 g values converted to full pack grams (source.kind: "label").
// Skipped all 10 rows marked "may contain tomato or other excluded item - check" and 6 of 8 rows marked
// "mushroom / sauce content not fully shown - check" (keeping only 2 chicken soups needed to reach 60 items).
const round1 = (n) => Math.round(n * 10) / 10;

const ready = (id, place, name, portion, grams, kcal, protein, fat, price, url, checked, kind = 'estimate', has) => ({
  id: `r-${id}`,
  name,
  place,
  portion,
  grams,
  kcal,
  protein,
  fat,
  tags: ['origo', 'ready', 'dinner'],
  ...(has?.length ? { has } : {}),
  source: { kind, url },
  price,
  checked,
});

const wolt = (venueSlug, place) => {
  const url = `https://wolt.com/lv/lva/riga/restaurant/${venueSlug}`;
  return (id, name, portion, grams, kcal, protein, fat, price, extra = {}) =>
    ready(id, place, name, portion, grams, kcal, protein, fat, price, url, extra.checked ?? '2026-12-21', 'estimate', extra.has);
};

const rimi = (id, name, portion, grams, kcal100, protein100, fat100, price, slug, has) =>
  ready(
    `rimi-${id}`,
    'Rimi',
    name,
    portion,
    grams,
    Math.round((kcal100 * grams) / 100),
    round1((protein100 * grams) / 100),
    round1((fat100 * grams) / 100),
    price,
    `https://www.rimi.lv/e-veikals/lv/produkti/${slug}`,
    '2026-12-22',
    'label',
    has,
  );

const lido = wolt('lido-origo-bistro', 'LIDO Origo Bistro');
const lage = wolt('lage-origo', 'Lage (Origo)');
const ganbei = wolt('gan-bei-origo-riga', 'Gan Bei (Origo)');
const kamakura = wolt('kama-kura-origo', 'Kama Kura');
const hacapuri = wolt('hacapuri-bistro-origo', 'Hačapuri Bistro (Origo)');
const kfc = wolt('kfc-origo', 'KFC (Origo)');
const mysushi = wolt('mysushi-origo', 'MySushi Origo');
const bao = wolt('bao-origo', 'Bao (Origo)');

export const DINNER_READY = [
  // --- LIDO Origo Bistro (6 items) ---
  lido('lido-cheese-pancake', 'Pankūka ar siera pildījumu (1 gab)', '1 шт. (120 г)', 120, 290, 11, 14, 1.9),
  lido('lido-syrnik', 'Biezpiena plācenītis (1gab)', '1 шт. (100 г)', 100, 220, 13, 9, 1.9),
  lido('lido-chicken-shashlik', 'Cāļa gaļas šašliks (1gab)', '1 шт. (160 г)', 160, 260, 36, 12, 5.0),
  lido('lido-curd-pancake', 'Pankūka ar biezpienu (1gab)', '1 шт. (120 г)', 120, 230, 11, 7, 1.9),
  lido('lido-chicken-thigh', 'Cāļa šķiņķītis krējuma un sīpolu marinādē grilēts (1gab)', '1 шт. (170 г)', 170, 320, 31, 21, 4.25),
  lido('lido-beefsteak', 'Bifšteks dabīgais ar vīna mērci', '1 порция (200 г)', 200, 380, 36, 22, 7.7),

  // --- Lage (Origo) (16 items) ---
  lage('lage-lula-kebab', 'Ļuļa-kebab ar kartupeļu biezeni 2 gab', '1 порция (380 г)', 380, 640, 32, 34, 6.8),
  lage('lage-chicken-soup', 'Vistas zupa ar mājas nūdelēm 290 g', '290 г', 290, 150, 9, 5, 3.4),
  lage('lage-beef-grains', 'Liellops ar graudaugiem, grilētiem dārzeņiem un Demiglass mērci', '1 порция (350 г)', 350, 520, 32, 20, 7.8),
  lage('lage-chicken-cutlets', 'Vistas gaļas kotletes 4 gab. x 110g', '4 шт. (440 г)', 440, 860, 58, 46, 7.3),
  lage('lage-lamb-dumplings', 'Pelmeņi ar jēra gaļu 400g', '400 г', 400, 920, 40, 36, 9.5),
  lage('lage-beef-lasagna', 'Lazanja ar liellopu gaļu', '1 порция (350 г)', 350, 560, 28, 26, 6.8),
  lage('lage-chicken-gratin', 'Vistas krūtiņa ar kartupeļu sacepumu un dārzeņiem', '1 порция (350 г)', 350, 450, 32, 18, 6.5),
  lage('lage-sweet-sour-chicken', 'Vista saldskābā mērcē ar rīsiem Basmati', '1 порция (380 г)', 380, 590, 30, 14, 6.8),
  lage('lage-garlic-chicken', 'Vistas filejas gabaliņi ķiploku mērcē ar rīsiem Basmati🌶️', '1 порция (380 г)', 380, 560, 32, 15, 6.8),
  lage('lage-thai-chili-chicken', 'Vistas gaļa saldā Taizemes čili mērcē ar rīsiem un dārzeņiem 🌶️', '1 порция (380 г)', 380, 580, 30, 14, 6.8),
  lage('lage-chicken-plov', 'Vistas plovs 400 g', '400 г', 400, 560, 26, 16, 5.4),
  lage('lage-chicken-dumplings', 'Vistas filejas pelmeņi 400g', '400 г', 400, 820, 44, 24, 7.4),
  lage('lage-chicken-pancakes', 'Pankūkas ar vistu 4 gab.x 90g', '4 шт. (360 г)', 360, 760, 34, 28, 5.6),
  lage('lage-masala-chicken', 'Vistas gaļa Masala mērcē ar rīsiem Basmati 🌶️', '1 порция (380 г)', 380, 620, 30, 22, 8.3),
  lage('lage-lamb-plov', 'Jēra gaļas plovs uzbeku gaumē 350g', '350 г', 350, 630, 24, 28, 7.1),
  lage('lage-syrniki', 'Biezpiena plācenīši 8 gab.x 50g.', '8 шт. (400 г)', 400, 860, 52, 32, 7.0),

  // --- Gan Bei (Origo) (11 items) ---
  ganbei('ganbei-thai-chili-chicken', 'Vistas gaļa Taizemes čili gaumē 🌶️', '1 порция (280 г)', 280, 460, 34, 18, 13.2),
  ganbei('ganbei-corn-egg-soup', 'Vistas zupa ar saldo kukurūzu un olu', '1 порция (320 г)', 320, 210, 14, 6, 6.0),
  ganbei('ganbei-ginger-chicken', 'Vistas gaļa ingvera gaumē 🌶️', '1 порция (280 г)', 280, 430, 34, 16, 12.7),
  ganbei('ganbei-avocado-tartare', 'Avocado Tartare Mamenori', '1 порция (220 г)', 220, 360, 9, 20, 11.3),
  ganbei('ganbei-mixed-rice', 'Jauktie rīsi ar vistas gaļu, garnelēm, dārzeņiem un olu', '1 порция (350 г)', 350, 540, 28, 16, 10.6),
  ganbei('ganbei-sesame-chicken', 'Vistas gaļa ar sezamu 🌶️', '1 порция (280 г)', 280, 510, 32, 22, 12.2),
  ganbei('ganbei-cashew-chicken', 'Vistas gaļa ar Indijas riekstiem', '1 порция (280 г)', 280, 540, 34, 28, 13.6),
  ganbei('ganbei-sweet-sour-chicken', 'Vistas gaļa saldskābā mērcē', '1 порция (280 г)', 280, 470, 30, 16, 13.2),
  ganbei('ganbei-kung-pao', 'Vistas fileja Kung Pao 🌶️', '1 порция (280 г)', 280, 510, 34, 26, 12.9),
  ganbei('ganbei-honey-chicken', 'Kraukšķīgs medus cālis', '1 порция (280 г)', 280, 560, 28, 22, 13.2),
  ganbei('ganbei-vietnamese-skewers', 'Vistas gaļas iesmiņi Vjetnamiešu gaumē 🌶️', '1 порция (220 г)', 220, 370, 36, 16, 10.9),

  // --- Kama Kura (2 items) ---
  kamakura('kamakura-crispy-prawns', 'Kraukšķīgās tīģergarneles japāņu gaumē', '1 порция (200 г)', 200, 420, 24, 20, 8.4),
  kamakura('kamakura-crispy-chicken', 'Japāņu kraukšķīgā vista', '1 порция (220 г)', 220, 480, 32, 24, 7.7),

  // --- Hačapuri Bistro (Origo) (4 items) ---
  hacapuri('hacapuri-lamb-kebab', 'Jēra gaļas kebabs.', '1 порция (260 г)', 260, 560, 38, 34, 14.9),
  hacapuri('hacapuri-megruli', 'Megruli', '1 порция (380 г)', 380, 980, 38, 44, 11.9),
  hacapuri('hacapuri-tsxvrit', 'Tsxvrit', '1 порция (380 г)', 380, 920, 36, 40, 11.9),
  hacapuri('hacapuri-chikhirtma', 'Čihirtma', '1 порция (350 г)', 350, 290, 22, 14, 7.9),

  // --- KFC (Origo) (1 item) ---
  kfc('kfc-5-fillets', '5 vistas filejas', '5 шт. (250 г)', 250, 580, 42, 26, 7.5),

  // --- MySushi Origo (2 items) ---
  mysushi('mysushi-chicken-tempura', '202. Vistas tempura', '1 порция (260 г)', 260, 540, 22, 22, 9.3),
  mysushi('mysushi-tanosimi', '94. Tanošimi', '1 порция (240 г)', 240, 460, 18, 18, 9.3),

  // --- Bao (Origo) (3 items) ---
  bao('bao-mango-chili-prawns', 'Mango čili garneles', '1 порция (300 г)', 300, 520, 24, 18, 14.2),
  bao('bao-crispy-chicken', 'Kraukšķīgā vista', '1 порция (320 г)', 320, 640, 32, 26, 13.2),
  bao('bao-og-tofu', 'OG Tofu (vegan)', '1 порция (320 г)', 320, 560, 20, 22, 13.8),

  // --- Rimi (15 items, label values per 100 g converted to pack grams) ---
  rimi('syrniki-250', 'Biezpiena plācenīši 250g', '250 г', 250, 223, 13.4, 9.1, 2.99,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pankukas/biezpiena-placenisi-250g/p/2000880'),
  rimi('curd-pancakes-300', 'Pankūkas ar biezpiena pildījumu 300g', '300 г', 300, 169, 8.4, 5.2, 2.99,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pankukas/pankukas-ar-biezpiena-pildijumu-300g/p/2000118'),
  rimi('chicken-balls-mash-400', 'Cāļa gaļas bumbiņas ar kart.biezeni 400g', '400 г', 400, 185, 8.3, 13.1, 3.99,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/gatavas-maltites/cala-galas-bumbinas-ar-kart-biezeni-400g/p/2000520'),
  rimi('baked-chicken-fillet-150', 'Cepta cāļa krūtiņas mazā fileja 150g', '150 г', 150, 151, 29.4, 3.2, 2.99,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/gatavas-maltites/cepta-cala-krutinas-maza-fileja-150g/p/2000325'),
  rimi('chickpeas-veg-400', 'Turku zirņi ar dārzeņiem 400g', '400 г', 400, 214, 4.5, 15.8, 2.89,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/gatavas-maltites/turku-zirni-ar-darzeniem-400g/p/2000294'),
  rimi('pasta-hollandaise-400', 'Pasta ar Holandes mērci 400g', '400 г', 400, 213, 1.5, 10.8, 2.79,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/gatavas-maltites/pasta-ar-holandes-merci-400g/p/2000482'),
  rimi('turkey-crepes-270', 'Plānās pankūkas ar tītara gaļ. pild.270g', '270 г', 270, 181, 5.3, 4.5, 3.79,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pankukas/planas-pankukas-ar-titara-gal-pild-270g/p/970383'),
  rimi('beef-pancakes-360', 'Pankūkas Rimi ar liellopu gaļu 4x90g, 360g', '4 шт. (360 г)', 360, 255, 12.7, 12.7, 3.69,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pankukas/pankukas-rimi-ar-liellopu-galu-4x90g-360g/p/813954'),
  rimi('syrniki-baltais-200', 'Biezpiena plācenīši Baltais 200g', '200 г', 200, 226, 15.2, 6.7, 2.99,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pankukas/biezpiena-placenisi-baltais-200g/p/995856'),
  rimi('majas-curd-pancakes-420', 'Pankūkas Mājas ar biezpienu 420g', '420 г', 420, 164, 11, 1.2, 2.75,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pankukas/pankukas-majas-ar-biezpienu-420g/p/211721'),
  rimi('curd-pancakes-360', 'Pankūkas Rimi ar biezpienu 4x90g, 360g', '4 шт. (360 г)', 360, 192, 11, 5.5, 2.49,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pankukas/pankukas-rimi-ar-biezpienu-4x90g-360g/p/813944'),
  rimi('ravioli-ricotta-250', 'Ravioli Selection by Rimi ar Rikotu 250g', '250 г', 250, 254, 10, 11, 3.69,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/pastas-un-picas/ravioli-selection-by-rimi-ar-rikotu-250g/p/809881'),
  rimi('kekava-crispy-balls-280', 'Cāļa filejas kraukšķu bumbiņas Ķekava 280g', '280 г', 280, 176, 12, 7.6, 2.29,
    'gala-zivis-un-gatava-kulinarija/galas-maltites-un-uzkodas-/galas-bumbinas-nageti/cala-filejas-krauksku-bumbinas-kekava-280g/p/996021'),
  rimi('pozharsky-cutlets-350', 'Kotletes cāļa filejas požarska 350g', '350 г', 350, 243, 14, 15, 3.09,
    'gala-zivis-un-gatava-kulinarija/galas-maltites-un-uzkodas-/galas-bumbinas-nageti/kotletes-cala-filejas-pozarska-350g/p/905363'),
  rimi('kiev-cutlets-300', 'Kotletes Kijevas ar siera pildījumu 300g', '300 г', 300, 203, 20, 9.2, 3.29,
    'gala-zivis-un-gatava-kulinarija/galas-maltites-un-uzkodas-/galas-bumbinas-nageti/kotletes-kijevas-ar-siera-pildijumu-300g/p/969721'),

  // --- Extra research List A: pork, fish, seafood, mushrooms (35 items, checked 2026-12-22) ---
  // LIDO Origo Bistro (9 items)
  lido('lido-grilled-salmon', 'Grilēta laša fileja (1 gab)', '1 шт. (170 г)', 170, 350, 34, 23, 9.35, { checked: '2026-12-22', has: ['fish'] }),
  lido('lido-pork-shashlik', 'Cūkgaļas šašliks (1 gab)', '1 шт. (160 г)', 160, 370, 28, 28, 5.0, { checked: '2026-12-22', has: ['pork'] }),
  lido('lido-pork-french', 'Cūkgaļa franču gaumē', '1 порция (200 г)', 200, 460, 28, 34, 4.4, { checked: '2026-12-22', has: ['pork'] }),
  lido('lido-pork-horseradish', 'Kārtainā cūkgaļas karbonāde ar mārrutkiem', '1 порция (200 г)', 200, 430, 30, 30, 5.1, { checked: '2026-12-22', has: ['pork'] }),
  lido('lido-pork-ribs', 'Cūku ribiņas Klasiskās (1 gab)', '1 шт. (250 г)', 250, 620, 36, 50, 7.7, { checked: '2026-12-22', has: ['pork'] }),
  lido('lido-mushroom-chicken-potato', 'Šampinjonu baraviku mērce ar cāļa gaļu un kartupeļiem', '1 порция (350 г)', 350, 460, 26, 22, 5.45, { checked: '2026-12-22', has: ['mushroom'] }),
  lido('lido-salmon-polarbread', 'Polārmaize ar karsti kūpinātu lasi, spinātiem un olu (185g)', '185 г', 185, 360, 20, 18, 4.5, { checked: '2026-12-22', has: ['fish'] }),
  lido('lido-komplekts-tradicionalais', 'Komplekts TRADICIONĀLAIS', '1 порция (420 г)', 420, 520, 24, 24, 7.35, { checked: '2026-12-22', has: ['mushroom'] }),
  lido('lido-sushi-flambo', 'Suši Flambo Premium maki 8 gab.', '8 шт. (240 г)', 240, 440, 18, 16, 8.95, { checked: '2026-12-22', has: ['fish'] }),

  // Lage (Origo) (9 items)
  lage('lage-salmon-veg-grains', 'Laša fileja ar dārzeņiem un graudaugiem 330g', '330 г', 330, 480, 30, 22, 9.0, { checked: '2026-12-22', has: ['fish'] }),
  lage('lage-salmon-cutlet-rice', 'Laša kotlete ar rīsiem, lēcām un dārzeņiem', '1 порция (350 г)', 350, 510, 26, 18, 5.8, { checked: '2026-12-22', has: ['fish'] }),
  lage('lage-herring-salad', 'Siļķe kažokā 250 g', '250 г', 250, 430, 16, 30, 4.0, { checked: '2026-12-22', has: ['fish'] }),
  lage('lage-salmon-wrap', 'Vraps ar mazsālītu lasi 220g', '220 г', 220, 390, 18, 16, 5.9, { checked: '2026-12-22', has: ['fish'] }),
  lage('lage-pork-schnitzel', 'Cūkgaļas šnicele ar kartupeļiem un čili mērci', '1 порция (360 г)', 360, 620, 30, 30, 5.4, { checked: '2026-12-22', has: ['pork'] }),
  lage('lage-crispy-pork-sichuan', 'Kraukšķīga cūkgaļa Sičuaņas karameles mērcē ar rīsiem un olu', '1 порция (380 г)', 380, 680, 28, 28, 7.1, { checked: '2026-12-22', has: ['pork'] }),
  lage('lage-chicken-cutlet-porcini', 'Vistas kotlete ar baravikām un bulguru', '1 порция (340 г)', 340, 510, 30, 18, 6.2, { checked: '2026-12-22', has: ['mushroom'] }),
  lage('lage-potato-pancakes-mushroom', 'Kartupeļu pankūkas ar šampinjonu mērci', '1 порция (320 г)', 320, 530, 10, 26, 5.0, { checked: '2026-12-22', has: ['mushroom'] }),
  lage('lage-thai-coconut-soup', 'Taizemes kokosu zupa ar tīģergarnelēm un šampinjoniem', '1 порция (350 г)', 350, 340, 18, 20, 5.4, { checked: '2026-12-22', has: ['fish', 'mushroom'] }),

  // Gan Bei (Origo) (5 items)
  ganbei('ganbei-salmon-shrimp-soup', 'Laša zupa ar tīģergarnelēm un laimu', '1 порция (350 г)', 350, 290, 24, 14, 8.6, { checked: '2026-12-22', has: ['fish'] }),
  ganbei('ganbei-thai-coconut-soup', 'Taizemes kokosu zupa ar tīģergarnelēm un šampinjoniem', '1 порция (350 г)', 350, 340, 18, 20, 8.6, { checked: '2026-12-22', has: ['fish', 'mushroom'] }),
  ganbei('ganbei-philadelphia-supreme', 'Philadelphia Classic Supreme', '1 порция (250 г)', 250, 460, 18, 18, 10.9, { checked: '2026-12-22', has: ['fish'] }),
  ganbei('ganbei-sake-hot', 'Sake Hot', '1 порция (260 г)', 260, 530, 20, 22, 11.3, { checked: '2026-12-22', has: ['fish'] }),
  ganbei('ganbei-squid-rings', 'Kalmāru gredzeni', '1 порция (220 г)', 220, 480, 22, 24, 10.4, { checked: '2026-12-22', has: ['fish'] }),

  // Kama Kura (3 items)
  kamakura('kamakura-onigiri-salmon', 'Onigiri ar lasi', '1 шт. (140 г)', 140, 230, 9, 4, 3.8, { checked: '2026-12-22', has: ['fish'] }),
  kamakura('kamakura-donburi', 'Donburi', '1 порция (380 г)', 380, 640, 30, 24, 8.2, { checked: '2026-12-22', has: ['pork'] }),
  kamakura('kamakura-pork-tonkatsu', 'Japāņu kraukšķīgā cūkgaļā Tonkatsu', '1 порция (400 г)', 400, 690, 30, 28, 8.2, { checked: '2026-12-22', has: ['pork'] }),

  // MySushi Origo (3 items)
  mysushi('mysushi-california', 'Kalifornija 8 gab', '8 шт. (230 г)', 230, 410, 14, 14, 5.9, { checked: '2026-12-22', has: ['fish'] }),
  mysushi('mysushi-tuna-maki', '57. Tunča maki', '8 шт. (180 г)', 180, 250, 16, 3, 6.9, { checked: '2026-12-22', has: ['fish'] }),
  mysushi('mysushi-sake-kappa-maki', '65. Sake Kappa maki', '8 шт. (180 г)', 180, 270, 14, 6, 6.3, { checked: '2026-12-22', has: ['fish'] }),

  // Hačapuri Bistro (Origo) (1 item)
  hacapuri('hacapuri-kubdari', 'Kubdari', '1 порция (380 г)', 380, 920, 38, 42, 11.9, { checked: '2026-12-22', has: ['pork'] }),

  // Bao (Origo) (1 item)
  bao('bao-tempura-coconut-shrimp', 'Tempura garneles kokosriekstu panējumā', '1 порция (220 г)', 220, 470, 20, 22, 9.0, { checked: '2026-12-22', has: ['fish'] }),

  // Rimi e-veikals (4 items, label values per 100 g converted to pack grams)
  rimi('salmon-sushi-300', 'Suši izlase ar lasi 300g', '300 г', 300, 174, 6, 6, 4.99,
    'gatavots-rimi/mani-gardumi-gatava-kulinarija/susi-izlase-ar-lasi-300g/p/4006662', ['fish']),
  rimi('salmon-poke-320', 'Pokijs ar lasi un poke mērci 320g', '320 г', 320, 141, 6, 4, 4.79,
    'gatavots-rimi/mani-gardumi-gatava-kulinarija/salati-/pokijs-ar-lasi-un-poke-merci-320g/p/4007691', ['fish']),
  rimi('shrimp-poke-320', 'Pokijs ar garnelēm un teriyaki 320g', '320 г', 320, 93, 4.7, 1.4, 4.79,
    'gatavots-rimi/mani-gardumi-gatava-kulinarija/salati-/pokijs-ar-garnelem-un-teriyaki-320g/p/4007693', ['fish']),
  rimi('pork-cutlets-220', 'Ceptas cūkgaļas kotletes 220g', '220 г', 220, 289, 19, 22.5, 2.49,
    'gala-zivis-un-gatava-kulinarija/gatava-kulinarija/gatavas-maltites/ceptas-cukgalas-kotletes-220g/p/2000915', ['pork']),
];
