// Hisobot: har bosqichga qancha material ketadi, necha pul va necha kun. Narxlar taxminiy, odam o'zinikini yozadi.
import { ITEMS, FLOORS, FINISHES, FACADES, ROOF_KINDS, isPlumbing, RADIATORS } from './catalog.js';
import { WALLS } from './blocks.js';
import { heating, isWarm } from './heating.js';
import { WALL_H, STOREY, SIDES, openingsOn, footprint } from './geometry.js';
import { WORKS, PLANTS, wiring, piping, far } from './works.js';
import { autoFurnish } from './design.js';
import { yardPaths } from './garden.js';

export const PRICE_DATE = '2026-yil dekabr';
const T = 1000;
const M = 1e6;

// [nomi, o'lchov birligi, eng pasti, eng balandi, 1 - e'lonlarda topilgan narx. Bo'lmasa bizning taxminimiz]
export const PRICES = {
  loyiha: ["Uy loyihasi (arxitektor, konstruktor)", 'ta', 6 * M, 18 * M, 1],
  geologiya: ["Yer tekshiruvi (geologiya)", 'ta', 2 * M, 3 * M, 1],

  beton: ['Beton M200-M250', 'm³', 400 * T, 700 * T],
  armatura: ['Armatura', 'kg', 8.8 * T, 10.5 * T, 1],
  qum: ["Qum va shag'al", 'm³', 110 * T, 190 * T],
  sement: ['Sement M400', 'qop (50 kg)', 35 * T, 48 * T, 1],
  qazish: ['Yer qazish', 'm³', 50 * T, 100 * T],
  betonIsh: ["Qolip, armatura va beton ishi", 'm³', 200 * T, 350 * T],

  pishiq: [WALLS.pishiq.name, 'dona', 1250, 1500, 1],
  yarimtalik: [WALLS.yarimtalik.name, 'dona', 1700, 2300],
  silikat: [WALLS.silikat.name, 'dona', 1500, 2100],
  xom: [WALLS.xom.name, 'dona', 500, 700, 1],
  shlakoblok: [WALLS.shlakoblok.name, 'dona', 1500, 3000, 1],
  keramzitoblok: [WALLS.keramzitoblok.name, 'dona', 4500, 7500],
  penoblok: [WALLS.penoblok.name, 'dona', 14 * T, 21.5 * T, 1],
  gazoblok: [WALLS.gazoblok.name, 'dona', 16.5 * T, 21.5 * T, 1],
  blokYelim: ['Blok yelimi', 'qop (25 kg)', 38 * T, 60 * T],
  loy: ['Loy va somon', 'm³', 60 * T, 120 * T],
  terishGisht: ["G'isht terish ishi", 'm³', 400 * T, 600 * T, 1],
  terishBlok: ['Blok terish ishi', 'm³', 180 * T, 320 * T],
  plita: ["Qavat plitasi, kran bilan", 'm²', 200 * T, 350 * T],

  yogoch: ["Stropila yog'ochi", 'm³', 3.5 * M, 5.5 * M],
  tomProfnastil: ['Profnastil', 'm²', 46.5 * T, 80 * T, 1],
  tomMetcher: ['Metallocherepitsa', 'm²', 60 * T, 96 * T, 1],
  tomShifer: ['Shifer, 8 to\'lqinli', 'm²', 25 * T, 42 * T, 1], // varag'i 40-67 ming, bittasi 1,6 m² yopadi
  tomBitum: ['Yumshoq (bitum) cherepitsa', 'm²', 90 * T, 150 * T, 1],
  tomSopol: ['Sopol cherepitsa', 'm²', 320 * T, 500 * T, 1],
  tekisTom: ["Tekis tom qatlami (styajka, ruberoid)", 'm²', 70 * T, 130 * T],
  plyonka: ["Suv o'tkazmaydigan plyonka", 'm²', 5 * T, 10 * T],
  tomIsh: ['Tom yopish ishi', 'm²', 70 * T, 130 * T],

  rom: ["Rom, o'rnatishi bilan", 'm²', 605 * T, 900 * T, 1],

  kabel25: ['Kabel 3x2,5 mm², mis', 'm', 9 * T, 15 * T],
  kabel15: ['Kabel 3x1,5 mm², mis', 'm', 6 * T, 10 * T],
  rozetka: ["Rozetka yoki o'chirgich", 'dona', 25 * T, 70 * T],
  shchit: ['Shchit, avtomatlar va UZO', "to'plam", 1 * M, 2.5 * M],
  elNuqta: ['Nuqta ishi', 'nuqta', 45 * T, 55 * T, 1],
  elIsh: ['Devorni kesib, kabel tortish', 'm', 13 * T, 23 * T, 1],

  ppr: ['Suv quvuri PPR 20-25 mm', 'm', 6.4 * T, 18 * T, 1],
  oqova50: ['Oqova quvuri 50 mm', 'm', 15 * T, 28 * T],
  oqova110: ['Oqova quvuri 110 mm', 'm', 35 * T, 50 * T, 1],
  fiting: ["Burchak, uchlik va jo'mraklar", 'jihoz', 100 * T, 200 * T],
  santNuqta: ['Suv va oqova tortish ishi', 'jihoz', 200 * T, 400 * T],
  santQoyish: ["Jihozni o'rnatish ishi", 'dona', 150 * T, 600 * T, 1],

  pex: ['Tyopliy pol quvuri PEX 16 mm', 'm', 3.4 * T, 12 * T, 1],
  penopleks: ['Penopleks 3 sm, folga va klipslar', 'm²', 35 * T, 65 * T],
  kollektor: ['Kollektor, har bir kontur uchun', 'kontur', 250 * T, 450 * T],
  uzel: ["Kollektor shkafi, nasos va aralashtirgich", "to'plam", 2 * M, 4.5 * M],
  suvliIsh: ["Tyopliy pol yotqizish ishi", 'm²', 30 * T, 40 * T, 1],
  elektrPol: ["Isitish mati (elektr)", 'm²', 180 * T, 350 * T],
  termostat: ['Termostat va datchik', 'dona', 250 * T, 700 * T],
  elektrPolIsh: ["Mat yotqizish ishi", 'm²', 35 * T, 70 * T],
  seksiya: ['Radiator seksiyasi', 'seksiya', 90 * T, 150 * T],
  radiatorIsh: ["Radiator o'rnatish ishi", 'dona', 250 * T, 450 * T],

  gipsSuvoq: ['Gipsli suvoq', 'qop (30 kg)', 30 * T, 35 * T, 1],
  mayoq: ['Mayoq', 'm', 2.5 * T, 4 * T],
  grunt: ['Gruntovka', 'litr', 8 * T, 15 * T],
  suvoqIsh: ['Suvoq ishi', 'm²', 50 * T, 97 * T, 1],
  styajkaIsh: ['Pol styajkasi ishi', 'm²', 25 * T, 45 * T, 1],

  kafel: ['Kafel', 'm²', 110 * T, 273 * T, 1],
  kafelYelim: ['Kafel yelimi', 'qop (25 kg)', 38.5 * T, 49.5 * T, 1],
  zatirka: ['Chok (zatirka)', 'kg', 15 * T, 30 * T],
  gidro: ["Suv o'tkazmaydigan qatlam", 'kg', 25 * T, 45 * T],
  kafelIsh: ['Kafel terish ishi', 'm²', 60 * T, 200 * T, 1],

  shpaklyovka: ['Shpaklyovka', 'kg', 2.5 * T, 4.5 * T],
  boyoq: ["Suvli bo'yoq", 'litr', 25 * T, 60 * T],
  dekor: ['Dekorativ suvoq', 'm²', 50 * T, 120 * T],
  mikrobeton: ['Mikrobeton', 'm²', 90 * T, 180 * T],
  gulqogoz: ["Gulqog'oz va yelimi", 'm²', 40 * T, 120 * T],
  gisht: ["Ichki bezak g'isht (plitka)", 'm²', 90 * T, 200 * T],
  malyarIsh: ['Malyar ishi', 'm²', 35 * T, 75 * T],

  laminat: ['Laminat, 33 sinf', 'm²', 100 * T, 300 * T, 1],
  parket: ['Parket', 'm²', 350 * T, 800 * T],
  kovrolin: ['Kovrolin', 'm²', 70 * T, 180 * T],
  podlojka: ['Tag qatlami (podlojka)', 'm²', 8 * T, 18 * T],
  plintus: ['Plintus', 'm', 18 * T, 45 * T],
  polIsh: ['Pol terish ishi', 'm²', 35 * T, 69 * T, 1],

  eshikKirish: ['Kirish eshigi', 'dona', 3 * M, 8 * M],
  eshikIchki: ['Ichki eshik, qutisi bilan', 'dona', 1.2 * M, 3.5 * M],
  e_tekisEshik: ["Tekis zamonaviy eshik, qutisi bilan", 'dona', 1.5 * M, 4 * M],
  e_klassikEshik: ['Klassik naqshli eshik, qutisi bilan', 'dona', 2 * M, 6 * M],
  e_shishaEshik: ['Shishali eshik, qutisi bilan', 'dona', 1.6 * M, 4.5 * M],
  e_loftEshik: ['Loft eshik, temir va shisha', 'dona', 4 * M, 10 * M],
  e_surmaEshik: ['Surma eshik, relsi bilan', 'dona', 2.5 * M, 6 * M],
  e_ikkiEshik: ['Ikki tavaqali eshik, qutisi bilan', 'dona', 2.5 * M, 7 * M],
  e_temirEshik: ['Temir eshik', 'dona', 3 * M, 10 * M],
  e_balkonEshik: ['Akfa shisha eshik', 'dona', 2 * M, 5 * M],
  e_arka: ["O'tish joyi bezagi", 'dona', 0.4 * M, 1.5 * M],
  eshikIsh: ["Eshik o'rnatish ishi", 'dona', 200 * T, 450 * T],
  zinapoya: ['Zinapoya qoplamasi, ishi bilan', 'dona', 350 * T, 900 * T],
  panjara: ["Zina panjarasi, ishi bilan", 'm', 600 * T, 1.8 * M],

  issiqlagich: ["Issiq saqlagich 5 sm, setka va yelim", 'm²', 60 * T, 100 * T],
  fSuvoq: ['Fasad suvog\'i', 'm²', 20 * T, 45 * T],
  fGisht: ["Bezak g'isht (plitka)", 'm²', 120 * T, 250 * T],
  fTosh: ['Travertin', 'm²', 250 * T, 450 * T],
  fasadIsh: ['Fasad ishi, havoza bilan', 'm²', 80 * T, 160 * T],

  gazonRulon: ['Rulon gazon', 'm²', 25 * T, 45 * T, 1],
  gazonUrug: ["Gazon urug'i", 'kg', 60 * T, 140 * T],
  tuproq: ['Unumdor tuproq', 'm³', 90 * T, 180 * T],
  sugorish: ["Avtomatik sug'orish, ishi bilan", 'm²', 30 * T, 70 * T],
  bogIsh: ["Yer tekislash va ekish ishi", 'm²', 12 * T, 30 * T],
  yolakTosh: ['Tabiiy tosh', 'm²', 120 * T, 280 * T],
  yolakBruschatka: ['Bruschatka', 'm²', 40 * T, 100 * T, 1],
  yolakGisht: ["Klinker g'isht", 'm²', 150 * T, 320 * T],
  yolakPlitka: ['Keramogranit, 2 sm', 'm²', 180 * T, 350 * T],
  bordyur: ['Bordyur', 'm', 25 * T, 55 * T],
  yolakIsh: ["Yo'lak terish ishi, asosi bilan", 'm²', 70 * T, 130 * T],
  tosiq: ["Atrof devori (blok va suvoq), ishi bilan", 'm', 450 * T, 1.1 * M],
  darvoza: ['Temir darvoza', 'm²', 900 * T, 2.2 * M],
  garajDarvoza: ["Garajning ko'tariluvchi darvozasi, motori bilan", 'm²', 1 * M, 2.4 * M],
  hovuzUskuna: ["Nasos, filtr, skimmer va chiroqlar", "to'plam", 12 * M, 35 * M],
  mozaika: ['Basseyn mozaikasi, yelimi va choki', 'm²', 180 * T, 400 * T],
  hovuzIsh: ['Basseyn terish va sinash ishi', 'm²', 150 * T, 350 * T],
  hovliKabel: ["Hovli chiroqlari simi, ishi bilan", 'm', 18 * T, 35 * T],

  buyurtma: ["Buyurtma mebel, o'rnatishi bilan", 'm', 2.5 * M, 6 * M],
};

// Tayyor buyumlar, million so'm. Hammasi taxminiy: do'kon va modelga qarab o'zgaradi.
const GOODS = {
  unitaz: [0.8, 1.8], osmaUnitaz: [2.2, 4.5], bide: [0.9, 2], gigienikDush: [0.2, 0.6], tulipRakovina: [0.4, 0.9], rakovina: [1, 2.5], osmaRakovina: [1.8, 4],
  ikkiRakovina: [3, 7], vanna: [1.8, 4], erkinVanna: [5, 12], dush: [2.5, 5.5], shishaDush: [2.5, 6], boyler: [1.3, 2.8], kotyol: [5, 11], radiator: [0.7, 1.4], chugunBatareya: [1, 2.5], panelBatareya: [0.6, 1.6], tikBatareya: [2, 6], quvurBatareya: [2, 5.5], elektrBatareya: [0.5, 1.8],
  sochiqQuritgich: [0.4, 1.2], kirMashina: [3, 6.5], kirKolonna: [7, 15], penal: [0.8, 2], hammomTokcha: [0.1, 0.4], sorgich: [0.15, 0.5],
  divan: [3, 8], charmDivan: [8, 20], burchakDivan: [5, 13], kreslo: [1, 3], zamonaviyKreslo: [1.5, 4], jurnalStoli: [0.6, 2], tvTumba: [4, 11], kitobJavon: [1, 3], tortma: [1.2, 3.5],
  ovqatStoli: [3, 8], xontaxta: [1, 3], velyurDivan: [5, 12], velyurKreslo: [1.5, 4], bukleDivan: [6, 15], modulDivan: [9, 22], chesterfild: [6, 15], klassikKreslo: [2, 6],
  loungeKreslo: [3, 9], puf: [0.4, 1.2], marmarStol: [1.5, 5], dizaynStol: [1.2, 4], katakJavon: [1, 2.8],
  kravat: [3, 8], birKravat: [1.5, 4], tumba: [0.4, 1.2], tryumo: [1.2, 3.5], ishStoli: [1, 3], karetkaKravat: [5, 13], bukleKravat: [6, 14], neoKomod: [1.8, 5], ledTryumo: [1.8, 5], beshik: [0.9, 3],
  muzlatgich: [4, 9], orolcha: [5, 13], kichikStol: [1.5, 4], davraStol: [2, 6], plita: [2.5, 6], marmarOrol: [9, 22], marmarOvqat: [7, 18], ikkiMuzlatgich: [10, 22],
  gilam: [0.8, 4], kichikGilam: [0.2, 0.9], gul: [0.2, 0.8], bargliGul: [0.2, 0.8], torsher: [0.3, 1.2], lyustra: [0.6, 2.5], osmaChiroq: [0.2, 0.9], ventilyator: [0.6, 1.8], poyabzal: [0.5, 1.5],
  halqaLyustra: [0.7, 2.5], klassikLyustra: [1, 5], liniyaChiroq: [0.4, 1.5], yoyTorsher: [0.8, 2.5], oqGilam: [0.8, 3],
  oyna: [0.6, 2], yumaloqOyna: [0.3, 1], rasm: [0.1, 0.6], soat: [0.1, 0.4], parda: [0.8, 3], devorTv: [4, 13], javon: [0.2, 0.7], konditsioner: [3.5, 8], bra: [0.15, 0.6], ledOyna: [0.6, 1.8],
  kirTumba: [2.5, 6.5], polKotyol: [9, 22], bak: [6, 14], nasosStansiya: [1.2, 3], kollektor: [2.5, 7], kengaytmaBak: [0.3, 0.8], suvFilter: [0.6, 1.8], gazDatchik: [0.2, 0.6],
  ikkiQavat: [3, 8], bolaStoli: [0.6, 1.8], oyinJavon: [0.8, 2.5], chodir: [0.4, 1.2], yugurish: [4, 14], trenajyor: [2.5, 7], shved: [1.2, 3], joynamoz: [0.1, 0.5], dazmol: [0.2, 0.7],
  daraxt: [0.1, 0.6], keksaDaraxt: [0.3, 1.5], archa: [0.4, 2], buta: [0.05, 0.25], gulzor: [0.3, 1], yashilDevor: [0.6, 2], toshBog: [1, 3.5], gulVaza: [0.3, 1.2], toshYolak: [0.2, 0.7],
  sori: [2, 6], ishkom: [3, 8], pergola: [8, 25], rotang: [4, 12], bogStoli: [1.5, 4], skameyka: [0.8, 2.5], belanchak: [1.8, 5], mangal: [3, 12], tandir: [0.8, 2.5], favvora: [3, 12],
  hovliChiroq: [0.4, 1.5], yerChiroq: [0.12, 0.5], maydoncha: [5, 16], batut: [2.5, 6], issiqxona: [5, 14], tomorqa: [0.3, 1], navis: [9, 22], spa: [25, 70], shezlong: [1.5, 5],
  reykaPanel: [0.6, 1.6], abstraktRasm: [0.2, 0.9],
};
const CUSTOM = /garnitur|shkaf|stenka|tvReyka|vitrina/i;

/** Narx: odam yozgani bo'lsa o'sha, bo'lmasa [past, baland]. */
export function priceOf(key, own = {}) {
  if (Number.isFinite(own[key])) return { low: own[key], high: own[key], own: true };
  if (key.startsWith('i_')) {
    const [low, high] = GOODS[key.slice(2)];
    return { low: low * M, high: high * M };
  }
  const [, , low, high, found] = PRICES[key];
  return { low, high, found: Boolean(found) };
}
export const isPriceKey = (key) => Object.hasOwn(PRICES, key) || (key.startsWith('i_') && Object.hasOwn(GOODS, key.slice(2)));

// ---------- Yozuv ----------

export const number = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
export const tidy = (v) => (v < 10 ? String(Math.round(v * 10) / 10).replace('.', ',') : number(v));
export const amount = (row) => `${tidy(row.qty)} ${row.unit}`;
/** Oraliq: "12-18 mln so'm". Aniq bo'lsa bitta son. */
export function money([a, b], suffix = " so'm") {
  const [div, name] = b >= 1e9 ? [1e9, ' mlrd'] : b >= 1e6 ? [1e6, ' mln'] : [1, ''];
  const say = (v) => (div === 1 ? number(v >= 10000 ? Math.round(v / 1000) * 1000 : v) : div === 1e9 ? String(Math.round(v / 1e7) / 100).replace('.', ',') : tidy(v / div));
  const [p, q] = [say(a), say(b)];
  return `${p === q ? p : `${p}-${q}`}${name}${suffix}`;
}

// ---------- Miqdorlar ----------

const up = (v, step = 1) => Math.ceil(v / step - 1e-9) * step;
const add = (list, f) => list.reduce((s, v) => s + f(v), 0);

export const roomWalls = (plan, design, floor, room) => {
  const holes = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, room, side));
  return Math.max(0, 2 * (room.w + room.d) * WALL_H - add(holes, (o) => o.width * o.height));
};

/** Devor hajmi, m³. */
export const wallVolume = (plan, design) => add(plan.floors, (f) => {
  const k = plan.floors.indexOf(f);
  const { w, d } = plan.house;
  const h = k === plan.floors.length - 1 ? WALL_H + 0.25 : STOREY;
  return (w * d - add(f.rooms, (r) => r.w * r.d)) * h - add(design.openings.filter((o) => o.floor === k), (o) => o.width * o.height * o.thick);
});

/** Tanlangan ashyodan devor: dona, bog'lovchi va ish. */
export function wallRows(kind, volume) {
  const { perM3, bond, share, size } = WALLS[kind];
  const block = size[2] > 0.1;
  const rows = [material(kind, up(volume * perM3 * 1.05, block ? 10 : 100))];
  if (bond === 'yelim') rows.push(material('blokYelim', up(volume)));
  else if (bond === 'loy') rows.push(material('loy', up(volume * share)));
  else rows.push(material('sement', up(volume * share * 7.5)), material('qum', up(volume * share * 1.1)));
  rows.push(work(block ? 'terishBlok' : 'terishGisht', volume));
  return rows;
}

const label = (key) => (key.startsWith('i_') ? [ITEMS[key.slice(2)].name, 'dona'] : PRICES[key]);
const row = (key, qty, labour, name) => ({ key, qty, unit: label(key)[1], name: name ?? label(key)[0], labour });
const material = (key, qty, name) => row(key, qty, false, name);
const work = (key, qty, name) => row(key, qty, true, name);
const info = (name, qty, unit) => ({ name, qty, unit });
const goods = (items) => {
  const count = new Map();
  for (const i of items) count.set(i.type, (count.get(i.type) ?? 0) + 1);
  return [...count].map(([type, n]) => material(`i_${type}`, n));
};

/**
 * Bosqich hisobi: [{name, qty, unit, key?, labour?}]. key yo'q bo'lsa, bu faqat ma'lumot.
 * labour - ish haqi, aks holda material.
 */
export function bill(plan, design, id, input = null) {
  const { w, d } = plan.house;
  const h = design.house;
  const rooms = plan.floors.flatMap((f, floor) => f.rooms.map((room) => ({ floor, room, style: design.rooms[room.id], area: room.w * room.d })));
  const live = rooms.filter((r) => r.room.type !== 'stairs' || r.floor === 0);
  const flat = rooms.filter((r) => r.room.type !== 'stairs');
  const walls = (r) => roomWalls(plan, design, r.floor, r.room);
  const wallPlan = (k) => w * d - add(plan.floors[k].rooms, (r) => r.w * r.d);
  const tiled = (r) => Boolean(FLOORS[r.style.floor].wet);
  const windows = design.openings.filter((o) => o.kind === 'window');
  const doors = design.openings.filter((o) => o.kind === 'door' && plan.floors[o.floor].rooms.find((r) => r.id === o.b)?.type !== 'stairs');
  const inside = design.items.filter((i) => i.floor >= 0);
  const some = (rows) => rows.filter((r) => r.qty > 0);

  if (id === 'hujjat') return [material('loyiha', 1), material('geologiya', 1)];
  if (id === 'poydevor') {
    const v = up(wallPlan(0) * 1.25);
    return [
      info('Poydevor egallagan joy', w * d, 'm²'), material('beton', v, "Beton, chuqurligi 1 m bo'lsa"), material('armatura', up(v * 80, 10)),
      material('qum', up(wallPlan(0) * 0.25), "Tagiga qum va shag'al"), work('qazish', up(v * 1.1)), work('betonIsh', v),
    ];
  }
  if (id === 'gisht') {
    const volume = wallVolume(plan, design);
    // Har qavat tepasida 25 sm beton belbog', tashqi devorda taxminan har 4 metrda ustun
    const frame = add(plan.floors.map((_, k) => k), (k) => wallPlan(k) * 0.25 + Math.ceil((2 * (w + d)) / 4) * 0.3 * 0.3 * WALL_H);
    return [
      info('Devor hajmi', volume, 'm³'), ...wallRows(h.wallKind, volume),
      material('beton', up(frame), "Belbog' va ustunlar betoni"), material('armatura', up(frame * 110, 10), "Belbog' va ustunlar armaturasi"), work('betonIsh', up(frame), "Belbog' va ustun quyish ishi"),
      material('plita', w * d * plan.floors.length),
    ];
  }
  if (id === 'tom') {
    if (h.roof === 'tekis') {
      const area = (w + 0.3) * (d + 0.3);
      return [info('Tom yuzasi', area, 'm²'), material('tekisTom', up(area * 1.1)), work('tomIsh', area)];
    }
    const [L, S] = [Math.max(w, d) + 1.1, Math.min(w, d) + 1.1];
    const area = 2 * L * Math.hypot(S / 2, Math.min(3.4, S * 0.25));
    return [info('Tom yuzasi', area, 'm²'), material('yogoch', up(area * 0.045, 0.5)), material(ROOF_KINDS[h.roofKind].cost, up(area * 1.1)), material('plyonka', up(area * 1.15)), work('tomIsh', area)];
  }
  if (id === 'akfa') return [info('Romlar soni', windows.length, 'ta'), material('rom', add(windows, (o) => o.width * o.height))];
  if (id === 'elektrik') {
    const net = wiring(plan, design);
    const run = (kind) => up(add(net, (n) => add(n.lines.filter((l) => l.kind === kind), (l) => far(l.points))) * 1.15, 10);
    const [sockets, switches, lamps] = ['sockets', 'switches', 'lamps'].map((k) => add(net, (n) => n[k].length));
    return [
      info('Chiroq nuqtasi', lamps, 'ta'), material('rozetka', sockets, 'Rozetka'), material('rozetka', switches, "O'chirgich"),
      material('kabel25', run('kuch'), 'Rozetka kabeli, 3x2,5 mm²'), material('kabel15', run('chiroq'), 'Chiroq kabeli, 3x1,5 mm²'), material('shchit', plan.floors.length),
      work('elNuqta', sockets + switches + lamps), work('elIsh', run('kuch') + run('chiroq')),
    ];
  }
  if (id === 'santexnik') {
    const net = piping(plan, design);
    const run = (test) => up(add(net, (n) => add(n.lines.filter(test), (l) => far(l.points))) * 1.15);
    const taps = add(net, (n) => n.taps.length);
    const bath = inside.filter((i) => isPlumbing(i.type));
    return some([
      info('Suv ulanadigan jihoz', taps, 'ta'),
      material('ppr', run((l) => l.kind === 'sovuq'), 'Sovuq suv quvuri'), material('ppr', run((l) => l.kind === 'issiq'), 'Issiq suv quvuri'),
      material('oqova50', run((l) => l.kind === 'oqova' && l.thick < 0.05)), material('oqova110', run((l) => l.kind === 'oqova' && l.thick > 0.05) + (taps ? up(STOREY * plan.floors.length + 6) : 0)),
      material('fiting', taps), work('santNuqta', taps), ...heatRows(plan, design, flat), ...goods(bath), work('santQoyish', bath.length),
    ]);
  }
  if (id === 'suvoq') {
    const area = add(live, walls);
    const ceiling = add(live, (r) => r.area);
    const floor = add(flat, (r) => r.area);
    const mortar = floor * 0.06;
    return [
      info('Devor yuzasi', area, 'm²'), info('Shift yuzasi', ceiling, 'm²'),
      material('gipsSuvoq', up(((area + ceiling) * 9) / 30), 'Gipsli suvoq, 1 sm qalinlikda'), material('mayoq', up((area / 1.2) * 1.05)), material('grunt', up((area + ceiling) * 0.2)), work('suvoqIsh', area + ceiling),
      info('Pol styajkasi, 6 sm', floor, 'm²'), material('sement', up(mortar * 7), 'Styajka uchun sement'), material('qum', up(mortar * 1.15), 'Styajka uchun qum'), work('styajkaIsh', floor),
    ];
  }
  if (id === 'kafel') {
    const bath = rooms.filter((r) => r.room.type === 'bathroom');
    const wall = add(bath, walls);
    const floor = add(rooms.filter(tiled), (r) => r.area);
    const all = wall + floor;
    return some([
      info('Hammom devori', wall, 'm²'), info('Kafel pol', floor, 'm²'), material('kafel', up(all * 1.1), 'Kafel, 10% zaxira bilan'),
      material('kafelYelim', up((all * 5) / 25)), material('zatirka', up(all * 0.4)), material('gidro', up(add(bath, (r) => r.area * 3 + 2 * (r.room.w + r.room.d) * 0.3 * 3))), work('kafelIsh', all),
    ]);
  }
  if (id === 'malyar') {
    const dry = live.filter((r) => r.room.type !== 'bathroom');
    const by = (finish) => add(dry.filter((r) => r.style.finish === finish), walls);
    const wall = add(dry, walls);
    const ceiling = add(live, (r) => r.area);
    return some([
      info('Devor', wall, 'm²'), info('Shift', ceiling, 'm²'), material('shpaklyovka', up((wall + ceiling) * 1.2, 5)), material('grunt', up((wall + ceiling) * 0.15)),
      material('boyoq', up(by('boyoq') * 0.3), "Devor bo'yog'i, ikki qavat"), ...Object.keys(FINISHES).filter((f) => f !== 'boyoq').map((f) => material(f, up(by(f) * 1.07))),
      material('boyoq', up(ceiling * 0.3), "Shift bo'yog'i, ikki qavat"), work('malyarIsh', wall + ceiling),
    ]);
  }
  if (id === 'pol') {
    const dry = flat.filter((r) => !tiled(r));
    const area = add(dry, (r) => r.area);
    const kindOf = (r) => ({ parket: 'parket', archa: 'parket', kovrolin: 'kovrolin' }[r.style.floor] ?? 'laminat');
    const skirt = add(flat.filter((r) => r.room.type !== 'bathroom'), (r) => 2 * (r.room.w + r.room.d)
      - add(Object.keys(SIDES), (side) => add(openingsOn(design.openings, r.floor, plan.house, r.room, side).filter((o) => o.sill < 0.08), (o) => o.width)));
    return some([
      info('Quruq pol yuzasi', area, 'm²'), ...['laminat', 'parket', 'kovrolin'].map((k) => material(k, up(add(dry.filter((r) => kindOf(r) === k), (r) => r.area) * 1.07))),
      material('podlojka', up(area * 1.05)), material('plintus', up(skirt * 1.05)), work('polIsh', area),
    ]);
  }
  if (id === 'eshik') {
    const main = doors.filter((o) => o.a === 'outside' && o.type === 'eshik').length;
    const plain = doors.filter((o) => o.a !== 'outside' && o.type === 'eshik').length;
    const special = [...new Set(doors.map((o) => o.type))].filter((t) => t !== 'eshik');
    return some([
      material('eshikKirish', main), material('eshikIchki', plain), ...special.map((t) => material(`e_${t}`, doors.filter((o) => o.type === t).length)), work('eshikIsh', doors.length),
      ...(plan.floors.length > 1 ? [material('zinapoya', 18), material('panjara', 8)] : []),
    ]);
  }
  if (id === 'fasad') {
    const height = 0.3 + STOREY * (plan.floors.length - 1) + WALL_H + 0.25;
    const area = 2 * (w + d) * height - add(design.openings.filter((o) => o.kind === 'window' || o.a === 'outside'), (o) => o.width * o.height);
    return some([
      info('Tashqi devor yuzasi', area, 'm²'), material('issiqlagich', WALLS[h.wallKind].lambda > 0.3 ? up(area * 1.05) : 0),
      material({ suvoq: 'fSuvoq', gisht: 'fGisht', tosh: 'fTosh' }[h.facade], up(area * 1.05), `Qoplama: ${FACADES[h.facade].name}`), work('fasadIsh', area),
    ]);
  }
  if (id === 'hovli') return input ? yardRows(plan, design, input) : [];
  const made = inside.filter((i) => CUSTOM.test(i.type));
  const runs = add(made, (i) => Math.max(footprint(i).w, footprint(i).d));
  return some([material('buyurtma', runs, "Oshxona, shkaf va stenka, o'rnatishi bilan"), ...goods(inside.filter((i) => !CUSTOM.test(i.type) && !isPlumbing(i.type)))]);
}

const BUILT = ['garaj', 'ikkiGaraj', 'hovuz', 'kattaHovuz']; // joyida quriladi, tayyor sotilmaydi
/** Hovli: garaj, basseyn, yo'lak, gazon, devor va darvoza. Mashinaning o'zi hisobga kirmaydi. */
function yardRows(plan, design, input) {
  const { lotW, lotD } = input;
  const { house } = plan;
  const h = design.house;
  const items = design.items.filter((i) => i.floor < 0);
  const { paths, gates } = yardPaths(plan, input);
  const rows = [];
  for (const i of items.filter((v) => BUILT.includes(v.type))) {
    const { w, d, name } = ITEMS[i.type];
    if (i.type.toLowerCase().includes('garaj')) {
      const volume = (2 * d + w) * 2.7 * 0.2 + w * 0.5 * 0.2;
      rows.push(
        info(name, w * d, 'm²'), material('beton', up(w * d * 0.15 + 2 * (w + d) * 0.3 * 0.6), 'Garaj poli va poydevori betoni'), ...wallRows(h.wallKind, volume).map((v) => ({ ...v, name: `Garaj: ${v.name}` })),
        material('tekisTom', up(w * d * 1.1), 'Garaj tomi'), work('tomIsh', w * d, 'Garaj tomi ishi'), work('betonIsh', up(w * d * 0.15 + 2 * (w + d) * 0.18), 'Garaj betoni ishi'),
        material('garajDarvoza', (w > 5 ? 2 : 1) * 2.6 * 2.3), work('suvoqIsh', up((2 * d + 2 * w) * 2.7 * 2), 'Garaj suvog\'i, ichi va tashi'),
      );
    } else {
      const [a, b, deep] = [w - 0.9, d - 0.9, 1.5];
      const shell = a * b + 2 * (a + b) * deep;
      rows.push(
        info(`${name}, suvi`, a * b * 1.35, 'm³'), work('qazish', up((a + 0.6) * (b + 0.6) * (deep + 0.3)), 'Basseyn chuqurini qazish'), material('beton', up(shell * 0.2), 'Basseyn betoni'), material('armatura', up(shell * 0.2 * 110, 10), 'Basseyn armaturasi'),
        work('betonIsh', up(shell * 0.2), 'Basseyn quyish ishi'), material('gidro', up(shell * 4), 'Basseyn gidroizolyatsiyasi'), material('mozaika', up(shell * 1.1)), work('hovuzIsh', up(shell)), material('hovuzUskuna', 1),
      );
    }
  }
  const road = add(paths, (p) => p.w * p.d) + 2 * (house.w + house.d) * 0.5;
  const taken = add(items.filter((i) => !PLANTS.includes(i.type)), (i) => footprint(i).w * footprint(i).d);
  const green = Math.max(0, lotW * lotD - house.w * house.d - road - taken);
  const gate = add(gates, ([a, b]) => b - a);
  const kind = { tosh: 'yolakTosh', bruschatka: 'yolakBruschatka', gisht: 'yolakGisht', plitka: 'yolakPlitka' }[h.path];
  const lamps = items.filter((i) => /chiroq/i.test(i.type)).length;
  rows.push(
    info("Yo'lak va mashina yo'li", road, 'm²'), kind ? material(kind, up(road * 1.07)) : material('beton', up(road * 0.12), "Yo'lak betoni"), material('bordyur', up(add(paths, (p) => 2 * p.d))), material('qum', up(road * 0.2), "Yo'lak tagiga qum va shag'al"), work('yolakIsh', up(road)),
    info("Ko'kalam joy", green, 'm²'),
    ...(h.lawn === 'rulon' ? [material('gazonRulon', up(green * 1.05))] : h.lawn === 'urug' ? [material('gazonUrug', up(green * 0.04))] : []),
    ...(h.lawn === 'oddiy' ? [] : [material('tuproq', up(green * 0.1)), material('sugorish', up(green))]), work('bogIsh', up(green)),
    material('hovliKabel', lamps ? up(lamps * 3 + 10) : 0), material('tosiq', up(2 * (lotW + lotD) - gate)), material('darvoza', gate * 1.5),
    ...goods(items.filter((i) => !BUILT.includes(i.type) && i.type !== 'mashina')),
  );
  return rows.filter((v) => v.qty > 0);
}

function heatRows(plan, design, flat) {
  const { heat } = design.house;
  if (heat === 'yoq') return [];
  const boiler = design.items.some((i) => ['kotyol', 'polKotyol'].includes(i.type)) || heat === 'elektr' ? 0 : 1;
  const area = add(flat, (r) => r.area);
  if (heat === 'radiator') {
    const placed = design.items.filter((i) => i.floor >= 0 && RADIATORS.includes(i.type)).length;
    const units = Math.max(0, flat.filter((r) => r.room.type !== 'closet').length - placed);
    return [
      info('Isitiladigan joy', area, 'm²'), material('seksiya', units ? up((area * 100) / 180) : 0, 'Radiator seksiyasi, 180 W dan'), material('ppr', up(add(flat, (r) => 2 * (r.room.w + r.room.d)) * 1.1), 'Isitish quvuri'),
      work('radiatorIsh', units), material('i_kotyol', boiler),
    ];
  }
  const net = heating(plan, design);
  const warm = add(flat.filter((r) => isWarm(design, r.room)), (r) => r.area);
  if (heat === 'elektr') {
    const mats = net.flatMap((n) => n.mats);
    return [material('elektrPol', up(add(mats, (m) => m.area))), material('termostat', mats.length), work('elektrPolIsh', up(add(mats, (m) => m.area)))];
  }
  const loops = net.flatMap((n) => n.loops);
  return [
    info('Tyopliy pol qatorlari', add(loops, (l) => l.rows), 'qator'), material('pex', up(add(loops, (l) => l.length) * 1.05, 10)), material('penopleks', up(warm * 1.05)),
    material('kollektor', loops.length), material('uzel', net.filter((n) => n.collector).length), work('suvliIsh', warm), material('i_kotyol', boiler),
  ];
}

// ---------- Pul ----------

const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const rowCost = (r, own) => {
  if (!r.key) return null;
  const { low, high } = priceOf(r.key, own);
  return [low * r.qty, high * r.qty];
};
export function total(rows, own) {
  const out = { material: [0, 0], labour: [0, 0], all: [0, 0] };
  for (const r of rows) {
    const c = rowCost(r, own);
    if (!c) continue;
    const part = r.labour ? 'labour' : 'material';
    out[part] = plus(out[part], c);
    out.all = plus(out.all, c);
  }
  return out;
}

// ---------- Vaqt ----------

/** Necha kishi va kuniga qancha ish. rate: [qator, tez, sekin], extra - quritish va tayyorgarlik kunlari. */
const CREW = {
  poydevor: { people: '4-6', rate: ['betonIsh', 10, 5], extra: 4 }, gisht: { people: '4-6', rate: ['terish', 7, 3.5], extra: 5 }, tom: { people: '3-4', rate: ['tomIsh', 25, 14], extra: 1 },
  akfa: { people: '2-3', rate: ['rom', 14, 7], extra: 7 }, elektrik: { people: '1-2', rate: ['elNuqta', 12, 7], extra: 1 }, santexnik: { people: '2', rate: ['santNuqta', 2.5, 1.2], extra: 5 },
  suvoq: { people: '3-4', rate: ['suvoqIsh', 60, 35], extra: 5 }, kafel: { people: '1-2', rate: ['kafelIsh', 12, 6], extra: 2 }, malyar: { people: '2-3', rate: ['malyarIsh', 45, 25], extra: 2 },
  pol: { people: '1-2', rate: ['polIsh', 40, 20], extra: 1 }, eshik: { people: '1-2', rate: ['eshikIsh', 4, 2], extra: 1 }, fasad: { people: '3-4', rate: ['fasadIsh', 30, 15], extra: 2 },
  mebel: { people: '2-3', rate: null, extra: 0 }, hovli: { people: '3-5', rate: ['yolakIsh', 14, 7], extra: 8 },
};
export function crewTime(id, rows) {
  const { people, rate, extra } = CREW[id];
  if (!rate) return { people, days: [20, 40] };
  const qty = add(rows.filter((r) => r.key?.startsWith(rate[0])), (r) => r.qty);
  const pool = rows.some((r) => r.key === 'hovuzUskuna') ? [20, 40] : [0, 0];
  const garage = rows.some((r) => r.key === 'garajDarvoza') ? [10, 20] : [0, 0];
  return { people, days: [Math.ceil(qty / rate[1]) + extra + pool[0] + garage[0], Math.ceil(qty / rate[2]) + extra + pool[1] + garage[1]] };
}

// ---------- Butun uy ----------

/** Hali tanlanmagan santexnika va mebel o'rniga tayyor to'plam qo'yib hisoblaydi. */
export function forecast(plan, input, design) {
  const full = JSON.parse(JSON.stringify(design));
  const has = (test) => design.items.some((i) => i.floor >= 0 && !PLANTS.includes(i.type) && test(ITEMS[i.type]));
  const guess = { yard: !design.items.some((i) => i.floor < 0 && !PLANTS.includes(i.type)), bath: !has((d) => ['bath', 'boiler'].includes(d.group)), mebel: !has((d) => !['bath', 'boiler', 'wall', 'decor'].includes(d.group)) };
  if (guess.yard) autoFurnish(plan, input, full, null, (t) => ITEMS[t].place === 'yard');
  if (guess.bath) autoFurnish(plan, input, full, null, isPlumbing);
  if (guess.mebel) autoFurnish(plan, input, full, null, (t) => !isPlumbing(t) && ITEMS[t].place !== 'yard');
  return { design: full, guess };
}

/** To'liq hisobot. own - odam yozgan narxlar. */
export function report(plan, input, design, own = {}) {
  const { design: full, guess } = forecast(plan, input, design);
  const stages = [{ id: 'hujjat', name: 'Loyiha va hujjat', job: 'Loyiha va hujjat' }, ...WORKS].map(({ id, name, job }) => {
    const rows = bill(plan, full, id, input);
    return { id, name, job, rows, cost: total(rows, own), time: id === 'hujjat' ? null : crewTime(id, rows) };
  });
  const sum = (key) => stages.reduce((s, v) => plus(s, v.cost[key]), [0, 0]);
  const all = sum('all');
  const area = add(plan.floors, () => plan.house.w * plan.house.d);
  const days = stages.filter((s) => s.time).reduce((s, v) => plus(s, v.time.days), [0, 0]);
  return { stages, guess, area, all, material: sum('material'), labour: sum('labour'), spare: all.map((v) => v * 0.1), days, perM2: all.map((v) => v / area) };
}

/** Hamma ashyoda shu uyning devori: solishtirish jadvali uchun. */
export function compareWalls(plan, design, own = {}) {
  const volume = wallVolume(plan, design);
  return Object.keys(WALLS).map((kind) => {
    const rows = wallRows(kind, volume);
    return { kind, count: rows[0].qty, cost: total(rows, own).all, weight: volume * WALLS[kind].weight };
  });
}

// ---------- Matn ko'rinishi ----------

/** Telegramga yuborish uchun. */
export function asText(r, title) {
  const lines = [title, `Jami: ${money(r.all)}`, `Material: ${money(r.material)}`, `Ish haqi: ${money(r.labour)}`, ''];
  for (const s of r.stages) {
    lines.push(`${s.name}: ${money(s.cost.all)}`);
    for (const v of s.rows) if (v.key) lines.push(`- ${v.name}: ${amount(v)}`);
    lines.push('');
  }
  lines.push(`Narxlar taxminiy, ${PRICE_DATE}.`);
  return lines.join('\n');
}
/** Excel uchun: ustunlar nuqtali vergul bilan. */
export function asCsv(r, own) {
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const num = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
  const rows = [['Bosqich', 'Nomi', 'Turi', 'Miqdori', 'Birligi', "Narxi, past", 'Narxi, baland', 'Jami, past', 'Jami, baland']];
  for (const s of r.stages) {
    for (const v of s.rows) {
      if (!v.key) continue;
      const { low, high } = priceOf(v.key, own);
      rows.push([s.name, v.name, v.labour ? 'Ish haqi' : 'Material', num(v.qty), v.unit, num(low), num(high), num(low * v.qty), num(high * v.qty)]);
    }
  }
  rows.push(['Jami', '', '', '', '', '', '', num(r.all[0]), num(r.all[1])]);
  return `\ufeff${rows.map((c) => c.map(cell).join(';')).join('\r\n')}`;
}
