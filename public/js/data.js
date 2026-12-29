// Spieldaten: Sorten, Fahrzeuge, Preise, Gebäude und die Karte des Tals
export const START_MONEY = 450;
export const HOUR = 30;              // eine Spielstunde dauert 30 echte Sekunden

export const CROPS = [
  { id: 'wheat',  name: 'Weizen',       grow: 150, yield: 2.0, seed: 0.06, color: '#e2b24a' },
  { id: 'corn',   name: 'Mais',         grow: 240, yield: 3.0, seed: 0.13, color: '#f2c22e' },
  { id: 'potato', name: 'Kartoffeln',   grow: 195, yield: 4.0, seed: 0.15, color: '#c69a62' },
  { id: 'sunflower', name: 'Sonnenblumen', grow: 300, yield: 1.1, seed: 0.17, color: '#ffb91f' },
];
export const FERT_COST = 0.05, FERT_YIELD = 1.35, FERT_SPEED = 1.25, RAIN_SPEED = 1.35;

export const GOODS = {
  wheat:     { name: 'Weizen',       unit: 'kg', price: 0.45, color: '#dfae48' },
  corn:      { name: 'Mais',         unit: 'kg', price: 0.42, color: '#f0bf30' },
  potato:    { name: 'Kartoffeln',   unit: 'kg', price: 0.28, color: '#b98d58' },
  sunflower: { name: 'Sonnenblumen', unit: 'kg', price: 1.40, color: '#4a3b33' },
  flour:     { name: 'Mehl',         unit: 'kg', price: 0.95, color: '#f1e9d6' },
  egg:       { name: 'Eier',         unit: 'Stk', price: 1.50, color: '#e9d2b4' },
  milk:      { name: 'Milch',        unit: 'l',  price: 1.10, color: '#f4f4ee' },
  wool:      { name: 'Wolle',        unit: 'kg', price: 4.60, color: '#efe8da' },
  truffle:   { name: 'Trüffel',      unit: 'Stk', price: 14.0, color: '#4a382e' },
};

export const VEHICLES = {
  t1: { type: 'tractor', name: 'Brummel B28', desc: 'Opas alter Traktor. Langsam, laut, treu.', price: 0, mass: 2100, power: 26e3, vmax: 8.5, vrev: 3.6, work: 4.0, L: 2.15, steer: 0.72, tone: 0.8, start: [-6, 33.5, 0] },
  t2: { type: 'tractor', name: 'Kornfried K95', desc: 'Flotter Allrounder mit geschlossener Kabine.', price: 6500, mass: 4300, power: 75e3, vmax: 12, vrev: 4.6, work: 5.2, L: 2.55, steer: 0.68, tone: 1.0, start: [21, 3.5, -Math.PI / 2] },
  t3: { type: 'tractor', name: 'Talwerk Titan 240', desc: 'Der Riese im Tal. Zieht alles, auch bergauf.', price: 18500, mass: 7600, power: 165e3, vmax: 14.5, vrev: 5.2, work: 6.6, L: 2.95, steer: 0.62, tone: 0.68, start: [21, 9.5, -Math.PI / 2] },
  h1: { type: 'combine', name: 'Goldmaul 500', desc: 'Mähdrescher für alle vier Sorten. 3.000 kg Korntank.', price: 9800, mass: 9000, power: 130e3, vmax: 8, vrev: 3.6, work: 4.4, L: 3.3, steer: 0.62, tone: 0.6, tank: 3000, start: [21, 17, -Math.PI / 2] },
};
export const IMPLEMENTS = {
  plow:    { name: 'Pflug',           tool: 'plow',  width: 3.2, wide: 4.8, z: -2.1, mass: 700, drag: 1.0,  start: [-6, 30.2, 0] },
  seeder:  { name: 'Sämaschine',      tool: 'sow',   width: 3.6, wide: 5.2, z: -1.5, mass: 800, drag: 0.45, start: [0.5, 30.2, 0] },
  spreader:{ name: 'Düngerstreuer',   tool: 'fert',  width: 9,   wide: 9,   z: -1.6, mass: 600, drag: 0.12, start: [7, 30.2, 0] },
  trailer: { name: 'Anhänger Hüpfer H8', tool: null, cap: 4000, bigCap: 7000, mass: 1400, start: [20, 57, 0] },
};
export const RENT_PRICE = 140, RENT_TIME = 480;

export const UPGRADES = {
  wide:    { name: 'Breite Geräte', desc: 'Pflug und Sämaschine werden rund 1,5 m breiter. Braucht einen starken Traktor.', price: 4200 },
  boards:  { name: 'Hohe Bordwände', desc: 'Der Anhänger fasst 7.000 statt 4.000 kg.', price: 2600 },
};
export const BUILDINGS = {
  silo:    { name: 'Großes Silo', desc: 'Dein Hoflager wächst von 8.000 auf 40.000 Einheiten.', price: 3800 },
  cowshed: { name: 'Kuhstall mit Weide', desc: 'Zwei Kühe ziehen ein. Sie fressen Mais und geben Milch.', price: 4500 },
  sheepfold: { name: 'Schafstall mit Wiese', desc: 'Zwei Schafe ziehen beim Teich ein. Ihre Wolle wächst sichtbar nach.', price: 3400 },
  pigsty:  { name: 'Schweinestall', desc: 'Zwei Schweine wühlen hinter der Maschinenhalle nach Trüffeln.', price: 3900 },
  helper:  { name: 'Helferhaus', desc: 'Bis zu drei Helfer arbeiten gleichzeitig, und sie kosten 25 % weniger.', price: 5200 },
};
export const ANIMALS = {
  hen: { name: 'Huhn', many: 'Hühner', house: 'Hühnerstall', out: 'eggs', verb: 'Einsammeln', price: 60, max: 10, good: 'egg', every: 38, nest: 60, feedGood: 'wheat', feedMax: 40, eat: 0.022, buyFeed: 20 },
  cow: { name: 'Kuh', many: 'Kühe', house: 'Kuhstall', needs: 'cowshed', out: 'milk', verb: 'Melken', price: 900, max: 6, good: 'milk', every: 5.5, nest: 200, feedGood: 'corn', feedMax: 160, eat: 0.11, buyFeed: 65 },
  sheep: { name: 'Schaf', many: 'Schafe', house: 'Schafstall', needs: 'sheepfold', out: 'wool', verb: 'Scheren', price: 480, max: 8, good: 'wool', every: 30, nest: 60, feedGood: 'sunflower', feedMax: 40, eat: 0.011, buyFeed: 45 },
  pig: { name: 'Schwein', many: 'Schweine', house: 'Schweinestall', needs: 'pigsty', out: 'truffles', verb: 'Einsammeln', price: 650, max: 6, good: 'truffle', every: 75, nest: 24, feedGood: 'potato', feedMax: 200, eat: 0.14, buyFeed: 50 },
};
export const amt = (n, g) => (GOODS[g].unit === 'Stk' ? `${n} ${GOODS[g].name}` : `${n} ${GOODS[g].unit} ${GOODS[g].name}`); // „10 Eier“, „5 kg Mehl“
export const NONE = { wheat: 'keinen Weizen', corn: 'keinen Mais', potato: 'keine Kartoffeln', sunflower: 'keine Sonnenblumen', flour: 'kein Mehl', egg: 'keine Eier', milk: 'keine Milch', wool: 'keine Wolle', truffle: 'keine Trüffel' };
export const PLURAL = ['potato', 'sunflower', 'egg', 'truffle'];
export const inBasket = (g) => ['egg', 'milk', 'wool', 'truffle'].includes(g);

// Jahreszeiten: ein Jahr hat acht Spieltage. fav: Sorten, die jetzt schneller wachsen
export const SEASON_DAYS = 2, YEAR = SEASON_DAYS * 4;
export const SEASONS = [
  { id: 'spring', name: 'Frühling', grow: 1.05, fav: [0], text: 'Weizen wächst jetzt besonders schnell.' },
  { id: 'summer', name: 'Sommer', grow: 1.05, fav: [1, 3], text: 'Mais und Sonnenblumen wachsen jetzt besonders schnell.' },
  { id: 'autumn', name: 'Herbst', grow: 0.95, fav: [2], text: 'Kartoffeln wachsen jetzt besonders schnell.' },
  { id: 'winter', name: 'Winter', grow: 0.5, fav: [], text: 'Alles wächst nur halb so schnell, dafür zahlt das Dorf mehr für Ernte.' },
];
export const FAV_GROW = 1.3, WINTER_PRICE = 1.25;

// Dorffest: immer am zweiten Tag der Jahreszeit
export const FESTS = [
  { name: 'Frühlingsfest', text: 'Am Maibaum wird getanzt.', goods: ['egg', 'wheat', 'flour'] },
  { name: 'Sommerfest', text: 'Abends brennt das große Feuer.', goods: ['potato', 'egg', 'sunflower'] },
  { name: 'Erntedankfest', text: 'Das Dorf feiert unter der Erntekrone.', goods: ['corn', 'potato', 'flour'] },
  { name: 'Wintermarkt', text: 'Rund um den Lichterbaum duftet es nach Gebäck.', goods: ['flour', 'potato', 'egg'] },
];
export const FEST_SPOT = { x: 28.5, z: -122.5, r: 6.5 };
export const FEST_AMOUNT = { wheat: 240, corn: 300, potato: 380, sunflower: 90, flour: 110, egg: 10, milk: 35, wool: 8, truffle: 4 };

// Treckerrennen: Tore vom Dorf bis zum Hof
export const RACE = [[-30, -117.2], [-15, -115], [-2.5, -112.3], [0.5, -101], [0, -85], [1.6, -66], [18, -60], [38, -49], [54, -27], [54.3, -8], [40, 0]];
export const RACE_PRIZE = { gold: 300, silver: 180, bronze: 90 }, MEDALS = { gold: 'Gold', silver: 'Silber', bronze: 'Bronze' };

// Sterne schalten nacheinander frei
export const RANKS = [
  { need: 0, name: 'Grünschnabel' },
  { need: 3, name: 'Feldkenner', gift: 'Lackfarben', text: 'Lackiere deine Traktoren im Hofbuch unter Maschinen.' },
  { need: 8, name: 'Tierfreund', gift: 'Hofhund Krümel', text: 'Krümel wohnt am Haus und läuft dir hinterher.' },
  { need: 16, name: 'Schrauber', gift: 'Motor-Tuning', text: 'Alle deine Fahrzeuge haben 12 % mehr Kraft und Tempo.' },
  { need: 28, name: 'Dorfheld', gift: 'Goldlack', text: 'Ein goldener Lack für besondere Traktoren.' },
  { need: 42, name: 'Tallegende', gift: 'Heißluftballon', text: 'Ein Ballon in deinen Hoffarben schwebt über dem Tal.' },
];
export const PAINTS = [
  { id: '', name: 'Original' }, { id: 'red', name: 'Mohnrot', c: ['#c43a2c', '#7f2720'] }, { id: 'blue', name: 'Kornblume', c: ['#3565b0', '#213f73'] }, { id: 'green', name: 'Tanne', c: ['#3c7a3f', '#255029'] },
  { id: 'plum', name: 'Pflaume', c: ['#7b4a8c', '#4d2d5a'] }, { id: 'cream', name: 'Sahne', c: ['#eadfc4', '#a58d5f'] }, { id: 'gold', name: 'Gold', c: ['#e2ac22', '#8f6510'], rank: 4 },
];

// Felder: Grenzen liegen auf dem 3-m-Raster des Geländes
export const FIELDS = [
  { name: 'Hofacker',     x0: -15, z0: 45,  x1: 15,  z1: 69,  price: 0 },
  { name: 'Lerchenfeld',  x0: 36,  z0: 45,  x1: 78,  z1: 75,  price: 1800 },
  { name: 'Ostbreite',    x0: 63,  z0: -18, x1: 111, z1: 18,  price: 3400 },
  { name: 'Mohnwiese',    x0: -87, z0: 48,  x1: -33, z1: 81,  price: 4600 },
  { name: 'Südhang',      x0: 3,   z0: 96,  x1: 63,  z1: 138, price: 6800 },
  { name: 'Großer Schlag', x0: -81, z0: 99, x1: -9,  z1: 144, price: 9500 },
];

export const ROADS = [
  { w: 2.6, p: [[0, -24], [0, -45], [2, -62], [0, -85], [0, -103]] },                         // Hof → Dorf
  { w: 2.8, p: [[-42, -118], [-20, -116], [0, -112], [22, -112], [44, -117]] },               // Dorfstraße
  { w: 2.4, p: [[0, -103], [0, -112], [0, -135], [4, -150]] },
  { w: 2.2, p: [[2, -62], [-22, -64], [-48, -72], [-72, -78], [-88, -80]] },                  // zur Mühle
  { w: 2.3, p: [[33, 0], [45, 0], [54, -2], [55, -24], [40, -48], [18, -60], [2, -62]] },     // Ostweg
  { w: 2.3, p: [[54, -2], [52, 18], [50, 32], [26, 36], [25, 27], [25, 10]] },
  { w: 2.3, p: [[26, 36], [26, 60], [25, 86], [-5, 90], [-50, 90], [-98, 90]] },              // Südweg
  { w: 2.3, p: [[25, 86], [60, 86], [88, 80], [90, 50], [84, 34], [50, 32]] },
  { w: 2.2, p: [[-31, 3], [-42, -1], [-53, -9], [-100, -5], [-98, 40], [-98, 90]] },                      // Westweg
];

export const SPOTS = {
  yard: { x0: -32, z0: -25, x1: 32, z1: 26 },
  merchant: { x: 24, z: -106, r: 9 },          // Verkaufsstelle
  store: { x: 9, z: -9.5, r: 8 },               // Hoflager (vor der Scheune)
  mill: { x: -84, z: -76, r: 8 },
  house: { x: -17.5, z: -10.5, r: 2.6 },
  coop: { x: -20, z: 9.4, r: 3.2 },
  cows: { x: -47, z: 12, r: 3.4 },
  sheep: { x: -83, z: -10.6, r: 3.6 },
  pig: { x: 40.5, z: 5.4, r: 3.4 },
  fest: { x: 28.5, z: -119.5, r: 6 },
  board: { x: -11, z: -105.5, r: 3 },
  millHill: { x: -96, z: -86 },
  pond: { x: -52, z: -34, r: 13 },
};
export const PASTURE = { x0: -84, z0: 9, x1: -50, z1: 36 };
export const SHEEP_PEN = { x0: -96, z0: -38, x1: -70, z1: -13 };
export const PIG_PEN = { x0: 35, z0: 8, x1: 46, z1: 23 };
export const COOP_PEN = { x0: -31, z0: 11, x1: -14, z1: 24 };

export const VILLAGERS = [
  { name: 'Bäckerin Rosalie', goods: ['flour', 'egg', 'milk'], text: 'Morgen früh stehen alle Schlange. Ich backe, bis der Ofen glüht.' },
  { name: 'Wirt Anselm', goods: ['potato', 'egg', 'milk'], text: 'Meine Gäste wollen Bratkartoffeln und nichts anderes.' },
  { name: 'Müllerin Jette', goods: ['wheat', 'corn'], text: 'Die Mühle steht still. Das geht so nicht!' },
  { name: 'Imker Balduin', goods: ['sunflower'], text: 'Meine Bienen schwärmen für deine Sonnenblumen.' },
  { name: 'Lehrer Quirin', goods: ['egg', 'corn', 'potato'], text: 'Schulküche, 40 hungrige Kinder. Bitte beeilen.' },
  { name: 'Strickerin Almut', goods: ['wool'], text: 'Vor dem Winter braucht das ganze Dorf neue Socken.' },
  { name: 'Köchin Fenja', goods: ['truffle', 'milk'], text: 'Heute gibt es etwas Feines auf den Teller.' },
  { name: 'Ölmacherin Wencke', goods: ['sunflower', 'corn'], text: 'Kaltgepresst schmeckt es am besten.' },
];
