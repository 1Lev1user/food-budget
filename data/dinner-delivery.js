// Central Riga dinner delivery items (Wolt, open after 18:00, up to 12 EUR).
// Sources: docs/research/shop-prices-dinner-2026-12-22.md List B (checked 2026-12-21)
// and docs/research/shop-prices-extra-2026-12-22.md List B (pork, fish, seafood, mushrooms; checked 2026-12-22).
// Nutrition is estimated per portion (source.kind: "estimate") except Protein Intake,
// which publishes per-portion kcal/protein/fat (source.kind: "label"; grams estimated).
// Skipped all 8 rows marked "may contain tomato or other excluded item - check" and 10 of 20 rows marked
// "mushroom / sauce content not fully shown - check" (keeping 10 plain noodle bases and soups to reach 60 items).
const D = '2026-12-21';

const delivery = (venueSlug, place) => {
  const url = `https://wolt.com/lv/lva/riga/restaurant/${venueSlug}`;
  return (id, name, portion, grams, kcal, protein, fat, price, opts = 'estimate') => {
    const extra = typeof opts === 'string' ? { kind: opts } : opts;
    return {
      id: `w-${id}`,
      name,
      place,
      portion,
      grams,
      kcal,
      protein,
      fat,
      tags: ['delivery', 'ready', 'dinner'],
      ...(extra.has?.length ? { has: extra.has } : {}),
      source: { kind: extra.kind ?? 'estimate', url },
      price,
      checked: extra.checked ?? D,
    };
  };
};

const himalaya = delivery('himalaya-jekaba', 'Himalaya (Jēkaba)');
const harvest = delivery('harvest-house', 'Harvest House');
const raja = delivery('indian-raja', 'Indian Raja');
const dragon = delivery('gingerriga', 'Urban Dragon');
const kobe = delivery('kobe', 'Kobe (Vecrīga)');
const captain = delivery('captain-sushi', 'Captain Sushi (Vecrīga)');
const sakura = delivery('sakura-sushi-grill-riga', 'SAKURA SUSHI & GRILL');
const wok = delivery('wok-to-walk-riga', 'Wok to Walk');
const sfp = delivery('street-food-points', 'Street Food Points');
const rasa = delivery('mrchef-merkela', 'RASA Indian');
const taj = delivery('taj-mahal-grill-bar', 'Taj Mahal Grill & Bar');
const yakuza = delivery('yakuza-elizabetes', 'Yakuza (Elizabetes)');
const intake = delivery('protein-intake', 'Protein Intake');
const singhs = delivery('singhs-pulkveza-brieza', "Singh's Pulkveža Brieža");
const vs = delivery('vairak-saules-dzirnavu', 'Vairāk saules Dzirnavu');
const hk = delivery('old-hong-kong', 'Hong Kong');
const sapa = delivery('sapa-vjetnamiesu-azijas-restorans', 'SAPA vjetnamiešu Āzijas restorāns');
const balts = delivery('balts', 'BALTS');
const rolli = delivery('rolli-asian-bistro', 'Rolli Sushi Centrs');
const wnk = delivery('wok-n-kurry-restorans', 'Wok n Kurry Restorāns');
const silkites = delivery('sites-un-dilltes-vecrga', 'Siļķītes un dillītes (Vecrīga)');
const zivjulete = delivery('zivju-lete-restorns', 'Zivju lete');
const fishcorner = delivery('fish-corner', 'Fish Corner');
const sushiking = delivery('sushi-king-dzirnavu', 'Sushi King (Dzirnavu)');
const unagiinu = delivery('unagi-inu', 'Unagi Inu');
const ichiban = delivery('ichiban-sushi-centrs', 'Ichiban Sushi (Centrs)');
const madamemei = delivery('madame-mei', 'Madame Mei');
const mrpo = delivery('mrpo', 'MrPo');

export const DINNER_DELIVERY = [
  // --- Himalaya (Jēkaba) (3 items) ---
  himalaya('himalaya-palak-paneer', 'Palak paneer', '1 порция (320 г)', 320, 520, 22, 36, 11.99),
  himalaya('himalaya-spinach-chicken', 'Vista ar spinātiem', '1 порция (320 г)', 320, 460, 36, 24, 11.99),
  himalaya('himalaya-rice-assorti', 'Rīsu asorti', '1 порция (350 г)', 350, 540, 20, 14, 8.25),

  // --- Harvest House (4 items) ---
  harvest('harvest-spicy-chicken', 'Asās vistiņas ar garneļu čipsiem', '1 порция (300 г)', 300, 560, 30, 24, 10.5),
  harvest('harvest-honey-chicken', 'Medus vistiņas ar garneļu čipsiem', '1 порция (300 г)', 300, 600, 28, 24, 11.3),
  harvest('harvest-sweet-spicy-chicken', 'Saldi asās vistiņas ar garneļu čipsiem', '1 порция (300 г)', 300, 580, 28, 24, 10.7),
  harvest('harvest-sweet-sour-chicken', 'Saldskābās vistiņas ar garneļu čipsiem', '1 порция (300 г)', 300, 560, 28, 22, 10.4),

  // --- Indian Raja (4 items) ---
  raja('raja-crispy-veg', 'Kraukšķīgie dārzeņi 🌶 🌶', '1 порция (260 г)', 260, 440, 8, 24, 7.5),
  raja('raja-veg-jhalfraize', 'Dārzeņu Jhalfraize 🌶🌶🌶', '1 порция (320 г)', 320, 390, 10, 20, 11.9),
  raja('raja-veg-biryani', 'Dārzeņu Biryani 🌶', '1 порция (360 г)', 360, 520, 12, 14, 8.9),
  raja('raja-garlic-chicken-rice', 'Rīsi ar ķiplokos ceptu vistu 🌶', '1 порция (350 г)', 350, 540, 28, 14, 6.5),

  // --- Urban Dragon (4 items) ---
  dragon('dragon-pad-thai', 'Pad-Thai', '1 порция (350 г)', 350, 580, 22, 20, 10.8),
  dragon('dragon-chicken-spring-rolls', 'Spring Rolls ar vistu', '1 порция (220 г)', 220, 450, 16, 22, 9.0),
  dragon('dragon-sweet-sour-veg', 'Saldskābie dārzeņi', '1 порция (320 г)', 320, 360, 8, 14, 9.0),
  dragon('dragon-chili-chicken-rice', 'Čili vistas rīsi', '1 порция (360 г)', 360, 560, 28, 16, 8.5),

  // --- Kobe (Vecrīga) (3 items) ---
  kobe('kobe-chang-spicy', '11.Chang Spicy 1+1', '1 порция (260 г)', 260, 480, 20, 18, 6.9),
  kobe('kobe-korsika-maki', '80.Korsika Maki', '1 порция (240 г)', 240, 440, 18, 16, 9.9),
  kobe('kobe-ebido-cheese-maki', '51.Ebido Cheese Maki', '1 порция (250 г)', 250, 490, 18, 20, 9.5),

  // --- Captain Sushi (Vecrīga) (2 items) ---
  captain('captain-chicken-noodle-soup', 'Vistas zūpa ar nūdelem', '1 порция (350 г)', 350, 260, 16, 7, 6.9),
  captain('captain-chicken-hosomaki', '87.Chicken Spicy Hosomaki', '1 порция (220 г)', 220, 390, 18, 12, 7.9),

  // --- SAKURA SUSHI & GRILL (1 item) ---
  sakura('sakura-chicken-maki', 'Vistas maki', '1 порция (240 г)', 240, 430, 20, 14, 8.87),

  // --- Wok to Walk (4 items) ---
  wok('wok-egg-noodles', 'Olu nūdeles', '1 порция (320 г)', 320, 490, 16, 12, 5.5),
  wok('wok-rice-noodles', 'Rīsu nūdeles', '1 порция (320 г)', 320, 450, 9, 10, 5.5),
  wok('wok-udon-noodles', 'Udon nūdeles', '1 порция (340 г)', 340, 470, 14, 10, 5.5),
  wok('wok-wholegrain-rice', 'Pilngraudu rīsi', '1 порция (320 г)', 320, 440, 11, 10, 5.5),

  // --- Street Food Points (1 item) ---
  sfp('sfp-tonkatsu-ginger-chicken', 'Tonkatsu vistas ingverā', '1 порция (300 г)', 300, 580, 32, 24, 9.8),

  // --- RASA Indian (4 items) ---
  rasa('rasa-palak-paneer', 'Palak Paneer', '1 порция (320 г)', 320, 520, 22, 36, 11.5),
  rasa('rasa-paneer-tikka-dosa', 'Paneer Tikka Dosa', '1 порция (260 г)', 260, 470, 18, 20, 5.9),
  rasa('rasa-veg-biryani', 'Dārzeņu biryani', '1 порция (360 г)', 360, 520, 12, 14, 8.9),
  rasa('rasa-tandoori-chicken-half', 'Tandoori vista · puse', '1 порция (320 г)', 320, 520, 62, 24, 10.9),

  // --- Taj Mahal Grill & Bar (4 items) ---
  taj('taj-korma-rice', 'Chicken Korma Curry with rice', '1 порция (420 г)', 420, 690, 34, 28, 6.99),
  taj('taj-chicken-biryani', 'Vistas Biryani', '1 порция (380 г)', 380, 620, 30, 18, 6.39),
  taj('taj-chicken-korma', 'Chicken Korma', '1 порция (300 г)', 300, 520, 30, 32, 5.04),
  taj('taj-kerala-dum-biryani', 'Kerala Style Dum biryani', '1 порция (380 г)', 380, 610, 26, 18, 7.49),

  // --- Yakuza (Elizabetes) (1 item) ---
  yakuza('yakuza-ebi-miso', 'EBI MISO 大虾米粟汤', '1 порция (300 г)', 300, 180, 14, 4, 6.49),

  // --- Protein Intake (1 item, published nutrition) ---
  intake('pi-chicken-bagel', 'Beigelis ar vistu', '1 порция (200 г)', 200, 427, 25, 10.6, 7.5, 'label'),

  // --- Singh's Pulkveža Brieža (3 items) ---
  singhs('singhs-chicken-soup', 'Chicken Soup', '1 порция (320 г)', 320, 220, 18, 8, 8.5),
  singhs('singhs-veg-soup', 'Vegetable Soup (V)', '1 порция (320 г)', 320, 170, 5, 6, 9.5),
  singhs('singhs-keema-naan', 'Keema Naan', '1 порция (240 г)', 240, 590, 26, 22, 9.5),

  // --- Vairāk saules Dzirnavu (4 items) ---
  vs('vs-cesar-maki', 'Cesar Maki', '1 порция (240 г)', 240, 460, 20, 18, 10.8),
  vs('vs-chicken-maultaschen-soup', 'Vistas buljonzupa ar Maultaschen', '1 порция (360 г)', 360, 310, 18, 11, 7.8),
  vs('vs-bouillon-de-la-mer', 'Bouillon de la mer', '1 порция (340 г)', 340, 240, 20, 9, 11.4),
  vs('vs-thai', 'Thai', '1 порция (340 г)', 340, 320, 18, 16, 6.88),

  // --- Hong Kong (3 items) ---
  hk('hk-office-lunch-1', 'office pusdienas❶', '1 порция (380 г)', 380, 580, 28, 18, 6.8),
  hk('hk-salt-chili-wings', 'Kraukšķīga vista spārniņi ar sāli un čili pipariem🌶椒盐鸡翅', '1 порция (280 г)', 280, 620, 38, 38, 10.8),
  hk('hk-office-lunch-3', 'office pusdienas❸', '1 порция (400 г)', 400, 620, 30, 20, 8.8),

  // --- SAPA vjetnamiešu Āzijas restorāns (3 items) ---
  sapa('sapa-pho-mix', '(M) 🍜🥩🍗🍤 PHO Liellopa gaļas, vistas gaļas un garneļu Mix (mazā porcija) 🥢', '1 порция (500 г)', 500, 430, 32, 9, 11.74),
  sapa('sapa-shrimp-spring-rolls', '🦐🌯🍃Svaigie pavasara rullīši ar garnelēm (3 gab.) 🥕', '3 шт. (210 г)', 210, 280, 16, 6, 8.39),
  sapa('sapa-pho-shrimp', '(M) 🍜🍤 PHO garneļu tradicionālā nūdeļu zupa (mazā porcija)🥢', '1 порция (500 г)', 500, 370, 24, 6, 11.69),

  // --- BALTS (3 items) ---
  balts('balts-shrimp-avocado-roll', 'Garneļu—avokado rullis', '1 порция (240 г)', 240, 410, 18, 14, 7.8),
  balts('balts-shrimp-sesame-roll', 'Garneļu—sezama rullis', '1 порция (240 г)', 240, 420, 18, 15, 7.9),
  balts('balts-chicken-onigiri', 'Onigiri ar vistu', '1 шт. (140 г)', 140, 240, 10, 4, 5.0),

  // --- Rolli Sushi Centrs (4 items) ---
  rolli('rolli-ebiten', '620 Ebiten', '1 порция (250 г)', 250, 490, 18, 18, 9.9),
  rolli('rolli-cheese-ebi-hot', '725 Cheese Ebi HOT', '1 порция (260 г)', 260, 540, 20, 22, 9.8),
  rolli('rolli-ebi-hot', '715 Ebi Hot', '1 порция (260 г)', 260, 520, 19, 20, 9.9),
  rolli('rolli-tiger-prawn-onigiri', 'Onigiri ar tīģergarnelēm', '1 шт. (140 г)', 140, 230, 10, 3.5, 5.5),

  // --- Wok n Kurry Restorāns (4 items) ---
  wnk('wnk-ginger-garlic-soup', 'Ginger - garlic soup', '1 порция (320 г)', 320, 140, 4, 4, 6.6),
  wnk('wnk-veg-manchurian', 'DĀRZEŅU MANCHURIAN', '1 порция (300 г)', 300, 460, 10, 22, 9.7),
  wnk('wnk-veg-masala', 'DĀRZEŅU MASALA', '1 порция (320 г)', 320, 420, 10, 22, 9.2),
  wnk('wnk-biryani-dum-raita', 'BIRYANI DUM AR RAITA', '1 порция (400 г)', 400, 640, 26, 20, 9.7),

  // --- Extra research List B: pork, fish, seafood, mushrooms (31 items, checked 2026-12-22) ---
  silkites('silkites-fish-solyanka', 'Zivju soļanka', '1 порция (350 г)', 350, 280, 20, 14, 10.0, { checked: '2026-12-22', has: ['fish'] }),
  zivjulete('zivjulete-salmon-tartare', 'Laša tartars', '1 порция (180 г)', 180, 320, 26, 22, 12.0, { checked: '2026-12-22', has: ['fish'] }),
  zivjulete('zivjulete-marinated-herring', 'Marinēta siļķe', '1 порция (200 г)', 200, 340, 22, 24, 10.5, { checked: '2026-12-22', has: ['fish'] }),
  fishcorner('fishcorner-cod-croquettes', 'KROKETES/ MENCA', '1 порция (220 г)', 220, 420, 24, 20, 9.1, { checked: '2026-12-22', has: ['fish'] }),
  fishcorner('fishcorner-herring-carpaccio', 'SIĻĶES KARPAČO', '1 порция (220 г)', 220, 330, 20, 24, 11.0, { checked: '2026-12-22', has: ['fish'] }),
  fishcorner('fishcorner-shrimp-tempura', 'GARNELES TEMPURĀ AR SALDO ČILI MĒRCI', '1 порция (220 г)', 220, 460, 22, 22, 11.5, { checked: '2026-12-22', has: ['fish'] }),
  kobe('kobe-salmon-hotdog', '110. Suši Hot-dog ar lasi', '1 порция (260 г)', 260, 520, 20, 20, 10.9, { checked: '2026-12-22', has: ['fish'] }),
  kobe('kobe-california-scampi', '30.California Scampi', '1 порция (240 г)', 240, 430, 16, 16, 9.9, { checked: '2026-12-22', has: ['fish'] }),
  captain('captain-unagi-maki', '9.Unagi maki', '1 порция (200 г)', 200, 360, 14, 10, 7.9, { checked: '2026-12-22', has: ['fish'] }),
  captain('captain-tekka-maki', '15.Tekka maki', '1 порция (180 г)', 180, 250, 16, 3, 6.5, { checked: '2026-12-22', has: ['fish'] }),
  sakura('sakura-salmon-hotdog', 'Laša hotdogs', '1 порция (260 г)', 260, 510, 20, 20, 10.96, { checked: '2026-12-22', has: ['fish'] }),
  sakura('sakura-ebi-philadelphia', 'Ebi Philadelphia', '8 шт. (250 г)', 250, 470, 18, 18, 10.13, { checked: '2026-12-22', has: ['fish'] }),
  rolli('rolli-sake-mini-tempura', '751 Sake MINI Tempur', '1 порция (220 г)', 220, 430, 16, 16, 7.5, { checked: '2026-12-22', has: ['fish'] }),
  rolli('rolli-ibuki', '503 Ibuki', '1 порция (230 г)', 230, 410, 16, 12, 7.9, { checked: '2026-12-22', has: ['fish'] }),
  sushiking('sushiking-philadelphia-maki', 'Philadelphia maki', '1 порция (240 г)', 240, 450, 18, 16, 10.4, { checked: '2026-12-22', has: ['fish'] }),
  sushiking('sushiking-crab-maki', 'Crab maki', '1 порция (230 г)', 230, 410, 12, 14, 8.8, { checked: '2026-12-22', has: ['fish'] }),
  unagiinu('unagiinu-onigiri-salmon', 'Onigiri ar ceptu lasi', '1 шт. (140 г)', 140, 240, 10, 5, 5.5, { checked: '2026-12-22', has: ['fish'] }),
  unagiinu('unagiinu-mushroom-wontons', 'Cepti - Wontoni ar sēnēm 7gb', '7 шт. (220 г)', 220, 440, 10, 20, 7.5, { checked: '2026-12-22', has: ['mushroom'] }),
  unagiinu('unagiinu-bao-pork', 'Bao - Cūkgaļa', '1 порция (260 г)', 260, 540, 26, 22, 10.5, { checked: '2026-12-22', has: ['pork'] }),
  ichiban('ichiban-sake-poke', '101. Sake poke bļoda', '1 порция (420 г)', 420, 580, 28, 20, 11.49, { checked: '2026-12-22', has: ['fish'] }),
  ichiban('ichiban-sake-nigiri', '71. Sake nigiri', '1 порция (100 г)', 100, 170, 9, 4, 3.5, { checked: '2026-12-22', has: ['fish'] }),
  yakuza('yakuza-alaska-roll', 'ALASKA ROLL', '1 порция (250 г)', 250, 470, 20, 18, 11.99, { checked: '2026-12-22', has: ['fish'] }),
  hk('hk-pork-fried-rice', 'Rīsi ar cūkgaļu un dārzeņiem猪肉炒饭', '1 порция (380 г)', 380, 620, 24, 22, 7.9, { checked: '2026-12-22', has: ['pork'] }),
  hk('hk-shaomai', 'Shaomai烧麦', '1 порция (220 г)', 220, 390, 20, 14, 11.8, { checked: '2026-12-22', has: ['fish'] }),
  madamemei('madamemei-pork-belly-banh-mi', 'W Crispy Pork Belly Banh Mi', '1 порция (300 г)', 300, 680, 28, 34, 12.0, { checked: '2026-12-22', has: ['pork'] }),
  vs('vs-sashimi-sake', 'Sashimi Sake', '1 порция (140 г)', 140, 260, 28, 16, 8.0, { checked: '2026-12-22', has: ['fish'] }),
  sapa('sapa-shrimp-tempura', 'Garneles tempurā (6 gab.)', '6 шт. (220 г)', 220, 460, 22, 22, 11.11, { checked: '2026-12-22', has: ['fish'] }),
  dragon('dragon-sesame-gold-shrimp', 'Sezama zelta garneles', '1 порция (240 г)', 240, 490, 24, 22, 10.8, { checked: '2026-12-22', has: ['fish'] }),
  balts('balts-salmon-teriyaki-roll', 'Laša—terijaki rullis', '1 порция (240 г)', 240, 420, 18, 14, 5.5, { checked: '2026-12-22', has: ['fish'] }),
  mrpo('mrpo-nigiri-smoked-eel', 'Nigiri Kūpināts zutis', '1 порция (120 г)', 120, 240, 10, 8, 7.8, { checked: '2026-12-22', has: ['fish'] }),
  himalaya('himalaya-golden-fried-shrimp', 'Zelta ceptas garneles', '1 порция (240 г)', 240, 480, 22, 22, 10.8, { checked: '2026-12-22', has: ['fish'] }),
];
