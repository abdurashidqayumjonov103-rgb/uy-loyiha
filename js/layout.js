// Uy rejasini hisoblaydi. Bu fayl ekran haqida hech narsa bilmaydi.
//
// Uy "u" (yo'lak bo'ylab) va "v" (yo'lakka ko'ndalang) o'qlarida tuziladi:
// orqa qator, yo'lak, old qator. Keyin yerga moslab buriladi.
// Katakcha chegarasi devor o'rtasida, xona esa har tomondan 0.1 m ichkarida.

import { freePlan } from './erkin.js';

const HALF_WALL = 0.1;
const EDGE = 0.3; // tashqi devor 0.4 m, shundan 0.1 m katakcha ichida
const MARGIN = 1; // uy va yer chegarasi orasi
const CORRIDOR = 1.6;
const STAIRS_W = 2.6;
const HALL_W = 2.4;
const BATH_W = 2.2;
const BATH_D = 2.6;
const MAX_EXTRAS = 7; // bir qavatga
/** Garaj o'lchami, metr. Hovlidagi buyum ham shunday (catalog.js). */
export const GARAGE = { 1: { w: 3.6, d: 6 }, 2: { w: 6.2, d: 6 } };
const POOL_STRIP = 4.8; // basseyn va atrofidagi yo'lak uchun eng tor joy

export const LIMITS = {
  lotW: { min: 5, max: 100 },
  lotD: { min: 5, max: 100 },
  houseSotix: { min: 0.4, max: 6 },
  floors: { min: 1, max: 2, whole: true },
  bedrooms: { min: 1, max: 8, whole: true },
  bathrooms: { min: 1, max: 4, whole: true },
};

/** Qo'shimcha xonaning vazifasi. size: kattaroq xona kerak bo'lsa, soni katta. */
export const USES = {
  kabinet: { name: 'Kabinet', size: 3 }, bolalar: { name: 'Bolalar xonasi', size: 5 }, mehmon: { name: 'Mehmon yotoqxonasi', size: 4 },
  kiyim: { name: 'Kiyinish xonasi', size: 1 }, sport: { name: 'Sport xonasi', size: 6 }, namoz: { name: 'Namozxona', size: 2 }, kino: { name: 'Kino xonasi', size: 7 },
};
/** Odam belgilaydigan qo'shimchalar. Eski loyihada bo'lmasligi mumkin, unda yo'q deb olinadi. */
export const NO_WANTS = { boiler: false, laundry: false, rooms: [], garage: 0, pool: false, spotX: 'auto', spotY: 'auto', flip: false, street: 'janub', own: null, draw: null };
/** Uyning yerdagi o'rni va ko'cha qaysi tomonda ekani. */
export const SPOTS = {
  x: { auto: "O'zi", chap: 'Chapda', orta: "O'rtada", ong: "O'ngda" },
  y: { auto: "O'zi", old: "Ko'chaga yaqin", orta: "O'rtada", orqa: 'Ichkarida' },
};
export const COMPASS = ['shimol', 'sharq', 'janub', "g'arb"]; // soat yo'nalishida
/** Devor qaysi tomonga qaraydi. side: n - ko'chaga teskari, e - o'ng, s - ko'cha, w - chap. */
export const facing = (street, side) => COMPASS[(COMPASS.indexOf(street) + { s: 0, w: 1, n: 2, e: 3 }[side]) % 4];
export const withWants = (input) => ({ ...NO_WANTS, ...input });
const okWants = ({ boiler, laundry, rooms, garage, pool, spotX, spotY, flip, street }) => [boiler, laundry, pool, flip].every((v) => typeof v === 'boolean')
  && Object.hasOwn(SPOTS.x, spotX) && Object.hasOwn(SPOTS.y, spotY) && COMPASS.includes(street)
  && [0, 1, 2].includes(garage) && Array.isArray(rooms) && rooms.every((u) => Object.hasOwn(USES, u)) && new Set(rooms).size === rooms.length;

const FIELD_NAMES = {
  lotW: 'Yerning eni',
  lotD: "Yerning bo'yi",
  houseSotix: 'Uy maydoni',
  floors: 'Qavatlar soni',
  bedrooms: 'Yotoqxonalar soni',
  bathrooms: 'Hammomlar soni',
};

// weight: qatordagi kenglik ulushi, big: shundan katta bo'lsa ortiqcha
const TYPES = {
  living: { name: 'Mehmonxona', weight: 30, side: 3, area: 14, big: 45 },
  kitchen: { name: 'Oshxona', weight: 17, side: 2.3, area: 7, big: 28 },
  bedroom: { name: 'Yotoqxona', weight: 17, side: 2.5, area: 9, big: 26 },
  extra: { name: "Qo'shimcha xona", weight: 17, side: 2.5, area: 9, big: 30 },
};

const VARIANTS = [
  { id: 'yolak', name: "Yo'lakli uy", about: "Kirish yon tomondan. Uzun yo'lak hamma xonani bog'laydi." },
  { id: 'dahliz', name: 'Dahlizli uy', about: "Kirish alohida dahliz orqali, undan yo'lakka o'tiladi.", hall: true },
  { id: 'zal', name: 'Katta zalli uy', about: "Mehmonxona uyning bir chetini to'liq egallaydi.", wing: true },
];
// Qo'shimcha variantlar: ekranga birin-ketin chiqadi, hisobi og'ir
const MORE = [
  { id: 'markaz', name: 'Markaziy kirish', about: "Eshik fasadning o'rtasida, ikki yonida xonalar.", hall: true, middle: true },
  { id: 'dahlizzal', name: 'Dahliz va katta zal', about: "Kirish dahlizdan, mehmonxona uyning bir chetini to'liq oladi.", hall: true, wing: true },
  { id: 'zonali', name: 'Kunduzgi va tungi tomon', about: "Mehmonxona va oshxona bir tomonda, yotoqxonalar yo'lakning narigi tomonida: mehmon kelsa, bolalar uyg'onmaydi.", living: 'front', kitchen: 'front' },
  { id: 'hovli', name: 'Hovliga qaragan mehmonxona', about: "Mehmonxona va oshxona ko'chadan uzoqda, ichki tomonda. Shovqin kam.", living: 'back', kitchen: 'back' },
  { id: 'oshxona', name: 'Katta oshxonali uy', about: "Oshxona keng: katta stol va orolcha uchun joy bor.", weights: { kitchen: 30 }, big: { kitchen: 40 } },
  { id: 'bosh', name: 'Katta yotoqxonali uy', about: "Bitta yotoqxona boshqalaridan kengroq, ota-ona uchun.", master: true },
  { id: 'ixcham', name: 'Ixcham uy', about: "Kvadratga yaqin: tashqi devor kam, qurish va isitish arzonroq.", shape: (w, d) => Math.max(w, d) / Math.min(w, d) <= 1.2 },
  { id: 'boshqa', name: "Boshqa tomonga cho'zilgan", about: "Yo'lakli uyning burilgani: yerning shakliga qarab tanlanadi.", across: true },
];
export const MORE_IDS = MORE.map((v) => v.id);
const OWN = { id: 'ozim', name: "O'zim tuzgan reja", about: "Xonalarni o'zingiz joylashtirgansiz." };

const range = (n) => Array.from({ length: n }, (_, i) => i);
const round1 = (n) => Math.round(n * 10) / 10;
const floor1 = (n) => Math.floor(n * 10 + 1e-6) / 10;

// ---------- Bitta qavat ----------

/** Qatordagi xonalar tartibi. Hammomlar yashash xonalari orasiga qo'yiladi. */
function rowOrder(lead, main, baths) {
  if (baths > main.length) return null;
  const out = [];
  main.forEach((type, i) => {
    if (main.length - i <= baths) out.push('bathroom');
    out.push(type);
  });
  return [...lead, ...out];
}

const FIXED = { stairs: STAIRS_W, hall: HALL_W, bathroom: BATH_W };

/** Qatorni uzunlikka taqsimlaydi: [{type, u, len}] va masshtab. */
function placeRow(order, length, weightOf = (t) => TYPES[t].weight) {
  let fixed = 0;
  let weight = 0;
  for (const t of order) {
    if (FIXED[t]) fixed += FIXED[t];
  }
  order.forEach((t, i) => { if (!FIXED[t]) weight += weightOf(t, i); });
  if (!weight || length <= fixed) return null;
  const scale = (length - fixed) / weight;
  let u = 0;
  const cells = order.map((type, i) => {
    const len = FIXED[type] ?? weightOf(type, i) * scale;
    const cell = { type, u, len };
    u += len;
    return cell;
  });
  return { cells, scale };
}

/** Xona sifati uchun jarima. Yaroqsiz bo'lsa Infinity. */
function penalty(type, cellLen, cellDepth, big = TYPES[type]?.big) {
  const t = TYPES[type];
  if (!t) return 0;
  const a = cellLen - 2 * HALF_WALL;
  const b = cellDepth - 2 * HALF_WALL;
  const side = Math.min(a, b);
  const aspect = Math.max(a, b) / side;
  if (side < t.side || a * b < t.area || aspect > 2.5) return Infinity;
  return Math.max(0, aspect - 1.3) ** 2 * 3 + (Math.max(0, a * b - big) / 8) ** 2;
}

/** Tez tekshiruv: xonalar ikki qatorni to'ldira oladimi va ularga sig'adimi. */
function canFill(rowL, r, spec, livingInRows) {
  const depth = r - 2 * HALF_WALL;
  let min = spec.bathrooms * BATH_W + (spec.stairs ? STAIRS_W : 0) + (spec.hall ? HALL_W : 0);
  let max = min;
  const counts = {
    living: livingInRows ? 1 : 0, kitchen: spec.kitchen ? 1 : 0, bedroom: spec.bedrooms, extra: spec.extras,
  };
  for (const [type, n] of Object.entries(counts)) {
    const t = TYPES[type];
    min += n * (Math.max(t.side, t.area / depth, depth / 2.5) + 2 * HALF_WALL);
    max += n * (depth * 2.5 + 2 * HALF_WALL);
  }
  return min <= 2 * rowL + 1e-9 && max >= 2 * rowL - 1e-9;
}

/** Berilgan xonalar uchun eng yaxshi ikki qatorli joylashuv. `rows`: shu uy o'lchami uchun hisoblangan qatorlar. */
function bestFloor(L, S, spec, rows) {
  const r = (S - CORRIDOR) / 2;
  if (r < 2.4) return null;

  let wing = 0; // butun chetni egallagan mehmonxona
  let score = spec.extras * 4;
  if (spec.wing) {
    wing = Math.max(4, 0.22 * L, S / 2.4);
    score += penalty('living', wing, S);
    if (score === Infinity) return null;
  }
  const rowL = L - wing;
  const livingInRows = spec.living && !spec.wing;
  if (!canFill(rowL, r, spec, livingInRows)) return null;
  let best = null;

  const sides = (want) => (want ? [want === 'front' ? 1 : 0] : [1, 0]);
  for (const livingFront of livingInRows ? sides(spec.livingRow) : [0]) {
    for (const kitchenFront of spec.kitchen ? sides(spec.kitchenRow) : [0]) {
      for (const bedsFront of range(spec.bedrooms + 1)) {
        for (const extrasFront of range(spec.extras + 1)) {
          for (const bathsFront of range(spec.bathrooms + 1)) {
            const make = (front) => {
              const pick = (total, inFront) => (front ? inFront : total - inFront);
              const digits = [
                front ? 1 : 0, wing ? 1 : 0, spec.hall ? 1 : 0, pick(livingInRows ? 1 : 0, livingFront),
                pick(spec.kitchen ? 1 : 0, kitchenFront), pick(spec.bedrooms, bedsFront),
                pick(spec.extras, extrasFront), pick(spec.bathrooms, bathsFront),
                spec.master && front === (bedsFront === spec.bedrooms) ? 1 : 0, // katta yotoqxona orqada, iloji bo'lmasa oldinda
              ];
              const key = digits.reduce((n, digit) => n * 10 + digit, 0);
              const known = rows.get(key);
              if (known !== undefined) return known;
              const main = [
                ...Array(pick(livingInRows ? 1 : 0, livingFront)).fill('living'),
                ...Array(pick(spec.kitchen ? 1 : 0, kitchenFront)).fill('kitchen'),
                ...Array(pick(spec.bedrooms, bedsFront)).fill('bedroom'),
                ...Array(pick(spec.extras, extrasFront)).fill('extra'),
              ];
              const lead = front ? (spec.hall ? ['hall'] : []) : (spec.stairs ? ['stairs'] : []);
              let order = rowOrder(spec.middle && front ? [] : lead, main, pick(spec.bathrooms, bathsFront));
              if (order && spec.middle && front) order = [...order.slice(0, Math.ceil(order.length / 2)), ...lead, ...order.slice(Math.ceil(order.length / 2))];
              const chief = digits.at(-1) ? order?.indexOf('bedroom') : -1;
              let row = order && placeRow(order, rowL, (t, i) => (i === chief ? 27 : spec.weights?.[t] ?? TYPES[t].weight));
              if (row) {
                row.score = row.cells.reduce((sum, c) => sum + penalty(c.type, c.len, r, spec.big?.[c.type] ?? (chief >= 0 && c.type === 'bedroom' ? 40 : undefined)), 0);
                if (row.score === Infinity) row = null;
              }
              rows.set(key, row);
              return row;
            };
            const front = make(true);
            const back = front && make(false);
            if (!back) continue;
            let s = score + front.score + back.score + Math.abs(Math.log(front.scale / back.scale)) * 3;
            if (livingInRows && spec.kitchen && livingFront !== kitchenFront) s += 0.3;
            if (!best || s < best.score) best = { score: s, front, back, wing };
          }
        }
      }
    }
  }
  return best;
}

/** Hammom o'rinlaridan qaysi biri qozonxona, qaysi biri kirxona bo'ladi: oshxona yonida va orqa qatorda bo'lgani ma'qul. */
function service(spec, found) {
  const role = new Map([...found.back.cells, ...found.front.cells].filter((c) => ['boiler', 'laundry'].includes(c.type)).map((c) => [c, c.type]));
  const cells = [[found.back, 0], [found.front, 1]].flatMap(([row, front]) => row.cells.map((c, i) => ({
    c, front, near: [row.cells[i - 1]?.type, row.cells[i + 1]?.type],
  }))).filter(({ c }) => c.type === 'bathroom');
  const cost = ({ front, near }) => front + (near.includes('kitchen') ? 0 : 2) + (near.includes('bedroom') ? 1.5 : 0);
  cells.sort((a, b) => cost(a) - cost(b));
  for (const type of ['boiler', 'laundry']) if (spec[type] && ![...role.values()].includes(type)) role.set(cells.shift().c, type);
  return role;
}

/** Joylashuvdan u/v o'qidagi xona, eshik va derazalarni yasaydi. shift: yo'lak o'rtadan qancha surilgan. */
function buildFloor(L, S, spec, found, level, counters, shift = 0) {
  const back = (S - CORRIDOR) / 2 + shift; // orqa qatorning chuqurligi
  const middle = back + CORRIDOR / 2;
  const rowL = L - found.wing;
  const rooms = [];
  const doors = [];
  const windows = [];

  const add = (type, name, u, v, len, depth, numbered, cell = null) => {
    const n = (counters[type] = (counters[type] ?? 0) + 1);
    const room = {
      id: `${type}-${n}`, type, name: numbered ? `${name} ${n}` : name,
      u: u + HALF_WALL, v: v + HALF_WALL, len: len - 2 * HALF_WALL, depth: depth - 2 * HALF_WALL, cell,
    };
    rooms.push(room);
    return room;
  };
  // axis 'u': teshik u bo'ylab cho'zilgan (yo'lakka parallel devorda)
  const door = (axis, u, v, width, a, b) => doors.push({ axis, u, v, width, a, b });
  const window_ = (axis, u, v, width, room) => windows.push({ axis, u, v, width, room: room.id });

  const role = service(spec, found);
  const corridor = add('corridor', "Yo'lak", 0, back, rowL, CORRIDOR);

  for (const [row, isFront] of [[found.back, false], [found.front, true]]) {
    const r = isFront ? S - CORRIDOR - back : back;
    const v0 = isFront ? back + CORRIDOR : 0;
    const corridorWall = isFront ? v0 : back;
    const at = (i) => `${level}${isFront ? 'f' : 'b'}${i}`;
    const served = (c) => ['bathroom', 'boiler', 'laundry'].includes(c.type);
    const outerWall = isFront ? S + HALF_WALL : -HALF_WALL;
    const made = row.cells.map((c, i) => {
      if (served(c)) return null;
      const numbered = c.type === 'bedroom' || (c.type === 'extra' && spec.totalExtras > 1);
      const name = TYPES[c.type]?.name ?? { hall: 'Dahliz', stairs: 'Zina' }[c.type];
      const room = add(c.type, name, c.u, v0, c.len, r, numbered, at(i));
      if (c.use) room.use = c.use;
      const mid = c.u + c.len / 2;
      door('u', mid, corridorWall, c.type === 'stairs' ? 1.2 : 0.9, corridor.id, room.id);
      if (c.type === 'hall') {
        door('u', mid, outerWall, 1.1, 'outside', room.id);
      } else if (room.len > 6.5) {
        window_('u', c.u + c.len * 0.27, outerWall, 1.8, room);
        window_('u', c.u + c.len * 0.73, outerWall, 1.8, room);
      } else {
        window_('u', mid, outerWall, c.type === 'stairs' ? 0.9 : Math.min(2, room.len * 0.55), room);
      }
      return room;
    });

    row.cells.forEach((c, i) => {
      if (!served(c)) return;
      const mid = c.u + c.len / 2;
      const usable = (room) => room && !['hall', 'stairs'].includes(room.type);
      const next = made[i + 1];
      const prev = made[i - 1];
      // Hammom orqasidagi joy yonidagi xonaga garderob yoki ombor bo'ladi.
      const owner = [next, prev].find((x) => usable(x) && x.type === 'bedroom')
        ?? [next, prev].find(usable);
      const rear = r - BATH_D;
      // Qozonxonaga deraza shart, shuning uchun u tashqi devorgacha boradi.
      const split = owner && rear >= 1.5 && role.get(c) !== 'boiler';
      const depth = split ? BATH_D : r;
      const type = role.get(c) ?? 'bathroom';
      const name = { bathroom: 'Hammom', boiler: 'Qozonxona', laundry: 'Kirxona' }[type];
      const bath = add(type, name, c.u, isFront ? v0 : r - depth, c.len, depth, type === 'bathroom' && spec.totalBaths > 1, at(i));
      door('u', mid, corridorWall, 0.8, corridor.id, bath.id);
      if (!split) {
        window_('u', mid, outerWall, 0.6, bath);
        return;
      }
      const closetV = isFront ? v0 + BATH_D : 0;
      const closet = add('closet', owner.type === 'bedroom' ? 'Garderob' : 'Ombor', c.u, closetV, c.len, rear, false, at(i));
      door('v', owner === next ? c.u + c.len : c.u, closetV + rear / 2, 0.8, owner.id, closet.id);
      window_('u', mid, outerWall, 0.6, closet);
    });
  }

  if (found.wing) {
    const living = add('living', TYPES.living.name, rowL, 0, found.wing, S, false, `${level}w0`);
    door('v', rowL, middle, 1.1, corridor.id, living.id);
    for (const k of [0.25, 0.75]) window_('v', L + HALF_WALL, S * k, 1.8, living);
  } else {
    window_('v', L + HALF_WALL, middle, 0.9, corridor);
  }
  if (level === 0 && !spec.hall) door('v', -HALF_WALL, middle, 1.1, 'outside', corridor.id);
  else window_('v', -HALF_WALL, middle, 0.9, corridor);

  return { rooms, doors, windows, role };
}

// ---------- Butun uy ----------

/** Uyning mumkin bo'lgan tomonlari, yerga sig'adiganlari. */
function houseSizes(lotW, lotD, area) {
  const maxW = lotW - 2 * MARGIN;
  const maxD = lotD - 2 * MARGIN;
  const widths = [1, 1.15, 1.3, 1.45, 1.6, 1.8, 2, 2.3]
    .flatMap((k) => [Math.sqrt(area * k), Math.sqrt(area / k)]);
  widths.push(maxW, area / maxD);
  const seen = new Set();
  const out = [];
  for (const raw of widths) {
    const w = Math.min(floor1(maxW), round1(raw));
    const d = round1(area / w);
    if (w <= 0 || d > maxD + 1e-9 || seen.has(w)) continue;
    seen.add(w);
    out.push({ w, d });
  }
  return out;
}

/**
 * Uyning yerdagi joyi. Garaj yoki basseyn so'ralgan bo'lsa, bo'sh joy bir tomonga yig'iladi.
 * miss: so'ralganlardan sig'maydiganlari uchun jarima.
 */
export function settle(variant, input, size, turned) {
  const place = spot(variant, input, size, turned);
  const free = { x: input.lotW - 2 * MARGIN - size.w, y: input.lotD - 2 * MARGIN - size.d };
  if (input.flip) place.x = input.lotW - size.w - place.x;
  if (input.spotX !== 'auto') place.x = MARGIN + free.x * { chap: 0, orta: 0.5, ong: 1 }[input.spotX];
  if (input.spotY !== 'auto') place.y = MARGIN + free.y * { orqa: 0, orta: 0.5, old: 1 }[input.spotY];
  return place;
}
function spot(variant, { lotW, lotD, garage, pool }, size, turned) {
  const y = Math.max(MARGIN, lotD - size.d - Math.min(3, lotD - size.d - MARGIN));
  const west = lotW - MARGIN - size.w;
  if (!garage && !pool) return { x: turned ? (lotW - size.w) / 2 : west, y, miss: 0 };
  const hall = Boolean(variant.hall);
  // Burilgan dahlizli uyda kirish o'ng tomonda
  const x = turned && hall ? MARGIN : west;
  const strip = west; // yon tomondagi bo'sh joy
  let miss = 0;
  let long = lotD; // garajdan keyin yon tomonda qolgan uzunlik
  if (garage) {
    const { w, d } = GARAGE[garage];
    const side = turned === hall; // kirish yon devorda
    const deep = side ? y + size.d / 2 - 0.75 : y + size.d;
    if (strip < w + 0.8 || deep < d + 0.3) miss += 14;
    else long = side ? deep - d : Math.max(0, deep - d);
  }
  if (pool && y < POOL_STRIP && !(strip >= POOL_STRIP && long >= 7)) miss += 8;
  return { x, y, miss };
}

function findVariant(variant, input) {
  const { lotW, lotD, floors, bedrooms, bathrooms, boiler, laundry } = input;
  const wanted = input.rooms.length;
  let best = null;

  const across = variant.across && !findVariant(VARIANTS[0], input)?.recipe.turned;
  for (const size of houseSizes(lotW, lotD, input.houseSotix * 100)) {
    if (variant.shape && !variant.shape(size.w, size.d)) continue;
    for (const turned of variant.across ? [across] : [false, true]) {
      const L = (turned ? size.d : size.w) - 2 * EDGE;
      const S = (turned ? size.w : size.d) - 2 * EDGE;
      const memo = new Map();
      const rows = new Map();
      const place = settle(variant, input, size, turned);
      if (best && best.score <= place.miss) continue;
      // need: shu qavatda kamida shuncha qo'shimcha xona bo'ladi, ular uchun jarima yo'q
      const solve = (level, beds, baths, need) => {
        const key = `${level}/${beds}/${baths}/${need}`;
        if (memo.has(key)) return memo.get(key);
        let top = null;
        for (let extras = need; extras <= MAX_EXTRAS; extras++) {
          if (top && top.score <= (extras - need) * 4) break;
          const extra = level === 0 ? { boiler, laundry } : {};
          const spec = {
            ...extra,
            living: level === 0, kitchen: level === 0, bedrooms: beds, bathrooms: baths + Boolean(extra.boiler) + Boolean(extra.laundry), extras,
            stairs: floors === 2, hall: level === 0 && Boolean(variant.hall),
            wing: level === 0 && Boolean(variant.wing), middle: level === 0 && Boolean(variant.middle), weights: variant.weights, big: variant.big,
            // burilgan uyda ham "old" qator ko'cha tomonga yaqin yoki o'ng tomonda bo'ladi
            livingRow: variant.living, kitchenRow: variant.kitchen, master: Boolean(variant.master) && (level === floors - 1),
          };
          const found = bestFloor(L, S, spec, rows);
          const score = found && found.score - need * 4;
          if (found && (!top || score < top.score)) top = { score, spec, found };
        }
        memo.set(key, top);
        return top;
      };

      const splits = [];
      if (floors === 1) splits.push([[bedrooms, bathrooms, wanted]]);
      else {
        for (const b of range(bedrooms)) {
          // Hammom bittadan ko'p bo'lsa, har qavatda kamida bittasi turadi.
          const baths = bathrooms === 1 ? [1] : range(bathrooms - 1).map((n) => n + 1);
          for (const t of baths) for (const n of range(wanted + 1)) splits.push([[b, t, n], [bedrooms - b, bathrooms - t, wanted - n]]);
        }
      }
      for (const split of splits) {
        const parts = [];
        for (const [level, [b, t, n]] of split.entries()) {
          const part = solve(level, b, t, n);
          if (!part) break;
          parts.push(part);
          if (best && parts.reduce((sum, p) => sum + p.score, 0) >= best.score) break;
        }
        if (parts.length < split.length) continue;
        // Uzun tomoni ko'chaga qaragan uy biroz afzal.
        const score = parts.reduce((sum, p) => sum + p.score, (turned ? 0.5 : 0) + place.miss);
        if (!best || score < best.score) best = { score, size, turned, L, S, parts, place };
      }
    }
  }
  return best && assemble(variant, input, best);
}

function assemble(variant, input, { size, turned, L, S, parts, place, shift = 0 }) {
  const extras = parts.reduce((sum, p) => sum + p.spec.extras, 0);
  const counters = {};
  // Ko'cha pastda: old qator (yoki burilgan uyda kirish tomoni) pastga qaraydi.
  const mirror = (p, w = 0) => (input.flip ? { x: size.w - p.x - w, y: p.y } : p);
  const place2 = (u, v) => (turned
    ? { x: EDGE + v, y: EDGE + L - u }
    : { x: EDGE + u, y: EDGE + v });
  const point = (u, v) => mirror(place2(u, v));
  const dir = (axis) => ((axis === 'u') !== turned ? 'h' : 'v');

  const roles = [];
  const floors = parts.map(({ spec, found }, level) => {
    const full = { ...spec, totalExtras: extras, totalBaths: input.bathrooms };
    const raw = buildFloor(L, S, full, found, level, counters, shift);
    roles.push(raw.role);
    return {
      rooms: raw.rooms.map(({ id, type, name, u, v, len, depth, cell, use }) => {
        const [w, d] = turned ? [depth, len] : [len, depth];
        const p = mirror(turned ? place2(u + len, v) : place2(u, v), w);
        return { id, type, name, x: p.x, y: p.y, w, d, area: w * d, ...(cell ? { cell } : {}), ...(use ? { use } : {}) };
      }),
      doors: raw.doors.map(({ axis, u, v, width, a, b }) => ({ ...point(u, v), width, dir: dir(axis), a, b })),
      windows: raw.windows.map(({ axis, u, v, width, room }) => ({ ...point(u, v), width, dir: dir(axis), room })),
    };
  });

  // Qo'shimcha xonalarga vazifa: kattasi sport yoki kinoga, kichigi kiyinishga
  const spare = floors.flatMap((f) => f.rooms).filter((r) => r.type === 'extra');
  const own = variant === OWN;
  const uses = own ? [] : [...input.rooms].sort((a, b) => USES[b].size - USES[a].size);
  const large = [...spare].sort((a, b) => b.area - a.area);
  uses.forEach((use, i) => Object.assign(large[i], { use, name: USES[use].name }));
  for (const r of spare) if (own && r.use) r.name = USES[r.use].name;
  const free = spare.filter((r) => !r.use);
  free.forEach((r, i) => { r.name = free.length > 1 ? `${TYPES.extra.name} ${i + 1}` : TYPES.extra.name; });
  for (const r of spare) r.base = { use: r.use, name: r.name };
  return {
    id: variant.id, name: variant.name, about: variant.about, extras: free.length, house: { x: place.x, y: place.y, ...size }, floors,
    recipe: {
      w: size.w, d: size.d, turned, shift,
      floors: parts.map(({ found }, level) => {
        const row = (key) => found[key].cells.map((c, i) => {
          const use = c.type === 'extra' && floors[level].rooms.find((r) => r.cell === `${level}${key[0]}${i}`)?.use;
          return { type: roles[level].get(c) ?? c.type, len: c.len, ...(use ? { use } : {}) };
        });
        return { wing: found.wing, back: row('back'), front: row('front') };
      }),
    },
  };
}

// ---------- Odam o'zi tuzgan reja ----------

export const SERVICE = ['bathroom', 'boiler', 'laundry'];
const PINNED = ['stairs', 'hall'];
const SMALL = { bathroom: 1.8, boiler: 1.8, laundry: 1.8, stairs: 2.6, hall: 1.8 };
const ROW_LIMIT = 9;
const lengthOf = (o) => (o.turned ? o.d : o.w) - 2 * EDGE;
const depthOf = (o) => (o.turned ? o.w : o.d) - 2 * EDGE;

/** Yig'indi qator uzunligiga tenglashadi: zina va dahliz o'zgarmaydi, qolganlari baravar cho'ziladi. locked: o'lchami saqlanadigan xona. */
export function spread(cells, length, locked = null) {
  const still = (c) => PINNED.includes(c.type) || c === locked;
  const service = (c) => SERVICE.includes(c.type);
  const sum = (list) => list.reduce((n, c) => n + c.len, 0);
  const soft = cells.filter((c) => !still(c) && !service(c));
  // Hammomlar avval tegilmaydi: ortiqcha joy yashash xonalariga ketadi
  const group = soft.length ? soft : cells.filter((c) => !still(c));
  if (!group.length) return Math.abs(sum(cells) - length) < 1e-6 ? cells : null;
  const room = length - sum(cells.filter((c) => !group.includes(c)));
  if (room <= 0) return null;
  const k = room / sum(group);
  return cells.map((c) => (group.includes(c) ? { ...c, len: c.len * k } : c));
}

/** Tuzilgan rejani tekshiradi. Yaroqsiz bo'lsa sababini, yaxshi bo'lsa null qaytaradi. Havoladan ham keladi, shuning uchun hammasi tekshiriladi. */
export function ownProblem(o) {
  const num = (v) => Number.isFinite(v) && v >= 0 && v < 100;
  if (!o || !num(o.w) || !num(o.d) || typeof o.turned !== 'boolean' || !Number.isFinite(o.shift) || !Array.isArray(o.floors) || ![1, 2].includes(o.floors.length)) return "Reja ma'lumoti buzilgan.";
  const [L, S] = [lengthOf(o), depthOf(o)];
  const depth = { back: (S - CORRIDOR) / 2 + o.shift };
  depth.front = S - CORRIDOR - depth.back;
  if (Math.min(depth.back, depth.front) < 2.4) return "Bir tomondagi xonalar juda tor bo'lib qoladi.";
  const count = {};
  for (const [level, f] of o.floors.entries()) {
    if (!f || !num(f.wing) || !Array.isArray(f.back) || !Array.isArray(f.front)) return "Reja ma'lumoti buzilgan.";
    if (f.wing && (level > 0 || penalty('living', f.wing, S) === Infinity)) return "Katta zal bu o'lchamga sig'maydi.";
    if (f.wing) count.living = 1;
    for (const key of ['back', 'front']) {
      const row = f[key];
      if (!row.length || row.length > ROW_LIMIT) return row.length ? "Bir qatorga bundan ko'p xona sig'maydi." : "Yo'lakning bir tomoni bo'sh qoldi.";
      for (const [i, c] of row.entries()) {
        if (!c || !num(c.len) || !(Object.hasOwn(TYPES, c.type) || Object.hasOwn(SMALL, c.type)) || (c.use !== undefined && !(c.type === 'extra' && Object.hasOwn(USES, c.use)))) return "Reja ma'lumoti buzilgan.";
        count[c.type] = (count[c.type] ?? 0) + 1;
        if (c.type === 'stairs' && (key !== 'back' || i || Math.abs(c.len - STAIRS_W) > 1e-6)) return "Zina ikkala qavatda bir joyda turishi kerak.";
        if (c.type === 'hall' && (level || key !== 'front')) return "Dahliz faqat birinchi qavatda, tashqi tomonda bo'ladi.";
        const name = TYPES[c.type]?.name ?? { bathroom: 'Hammom', boiler: 'Qozonxona', laundry: 'Kirxona', hall: 'Dahliz' }[c.type];
        if (SMALL[c.type] ? c.len < SMALL[c.type] - 1e-6 || c.len > 4.5 : penalty(c.type, c.len, depth[key]) === Infinity) {
          const a = c.len - 2 * HALF_WALL;
          return c.len > depth[key] ? `${name} juda uzun bo'lib qoladi (${round1(a)} m).` : `${name} juda tor bo'lib qoladi (${round1(a)} m).`;
        }
      }
      if (!row.some((c) => Object.hasOwn(TYPES, c.type))) return "Yo'lakning har tomonida kamida bitta yashash xonasi bo'lsin.";
      if (Math.abs(row.reduce((n, c) => n + c.len, 0) - (L - f.wing)) > 0.01) return "Xonalar uy uzunligiga to'g'ri kelmaydi.";
    }
  }
  if (count.living !== 1 || count.kitchen !== 1) return 'Uyda bitta mehmonxona va bitta oshxona bo\'lishi kerak.';
  if (!count.bedroom || count.bedroom > LIMITS.bedrooms.max) return `Yotoqxona 1 tadan ${LIMITS.bedrooms.max} tagacha bo'ladi.`;
  if (!count.bathroom || count.bathroom > LIMITS.bathrooms.max) return `Hammom 1 tadan ${LIMITS.bathrooms.max} tagacha bo'ladi.`;
  if ((count.boiler ?? 0) > 1 || (count.laundry ?? 0) > 1 || (count.hall ?? 0) > 1 || (count.stairs ?? 0) !== (o.floors.length > 1 ? 2 : 0)) return "Bu xonadan bittasi yetadi.";
  return null;
}

/** Tuzilgan reja qanchalik qulay: kichigi yaxshi. */
export function ownScore(o) {
  const S = depthOf(o);
  const back = (S - CORRIDOR) / 2 + o.shift;
  return o.floors.reduce((sum, f) => sum + (f.wing ? penalty('living', f.wing, S) : 0)
    + f.back.reduce((n, c) => n + penalty(c.type, c.len, back), 0) + f.front.reduce((n, c) => n + penalty(c.type, c.len, S - CORRIDOR - back), 0), 0);
}
export const ownLength = lengthOf;

/** Tuzilgan rejadagi xonalar soni, formaga yozish uchun. */
export function ownCounts(o) {
  const cells = o.floors.flatMap((f) => [...f.back, ...f.front]);
  const n = (t) => cells.filter((c) => c.type === t).length;
  return { bedrooms: n('bedroom'), bathrooms: n('bathroom'), boiler: n('boiler') > 0, laundry: n('laundry') > 0, rooms: [...new Set(cells.map((c) => c.use).filter(Boolean))], floors: o.floors.length };
}

/** Uy maydoni o'zgargan bo'lsa, tuzilgan reja shunga cho'ziladi. */
export function sizeOwn(o, area) {
  const k = Math.sqrt(area / (o.w * o.d));
  const same = Math.abs(k - 1) < 0.006;
  const next = same ? { ...o } : { ...o, w: round1(o.w * k), d: round1(o.d * k), shift: o.shift * k };
  const L = lengthOf(next);
  const floors = o.floors.map((f) => {
    const wing = same ? f.wing : f.wing * k;
    return { wing, back: spread(f.back, L - wing), front: spread(f.front, L - wing) };
  });
  return floors.every((f) => f.back && f.front) ? { ...next, floors } : null;
}

function ownPlan(input) {
  try {
    if (!input.own || input.own.floors?.length !== input.floors) return null;
    if (ownProblem(input.own)) return null;
    const o = sizeOwn(input.own, input.houseSotix * 100);
    if (!o || ownProblem(o)) return null;
    if (o.w > input.lotW - 2 * MARGIN + 1e-6 || o.d > input.lotD - 2 * MARGIN + 1e-6) return null;
    const lay = (cells) => {
      let u = 0;
      return { cells: cells.map((c) => { const cell = { ...c, u }; u += c.len; return cell; }) };
    };
    const parts = o.floors.map((f, level) => ({
      spec: { extras: [...f.back, ...f.front].filter((c) => c.type === 'extra').length, hall: f.front.some((c) => c.type === 'hall'), level },
      found: { wing: f.wing, back: lay(f.back), front: lay(f.front) },
    }));
    const size = { w: o.w, d: o.d };
    const place = settle({ hall: parts[0].spec.hall }, input, size, o.turned);
    return assemble(OWN, input, { size, turned: o.turned, L: lengthOf(o), S: depthOf(o), parts, place, shift: o.shift });
  } catch {
    return null;
  }
}

const findAll = (input) => [...VARIANTS.map((v) => findVariant(v, input)), ownPlan(input), freePlan(input)].filter(Boolean);
/** Bir xil ko'rinadigan rejalar ro'yxatda ikki marta turmasin. */
export const shapeOf = (plan) => JSON.stringify([plan.house, plan.floors.map((f) => f.rooms.map((r) => [r.type, round1(r.x), round1(r.y), round1(r.w)]).sort())]);
/** Qo'shimcha variantlardan bittasi. Chiqmasa null. */
export function morePlan(raw, id) {
  const variant = MORE.find((v) => v.id === id);
  const input = withWants(raw);
  return (variant && !validate(input).length && findVariant(variant, input)) || null;
}
/** Shu nomli reja: asosiylaridan, o'zi tuzganidan yoki qo'shimchalaridan. */
export function planById(raw, id) {
  if (MORE_IDS.includes(id)) return morePlan(raw, id);
  const res = generatePlans(raw);
  return (res.ok && res.plans.find((p) => p.id === id)) || null;
}
const works = (input) => VARIANTS.some((v) => findVariant(v, input));

// ---------- Xatolar ----------

function validate(input) {
  const errors = okWants(input) ? [] : [{ field: 'rooms', message: "Qo'shimcha xonalar noto'g'ri tanlangan." }];
  for (const [field, { min, max, whole }] of Object.entries(LIMITS)) {
    const value = input[field];
    if (!Number.isFinite(value) || value < min || value > max || (whole && !Number.isInteger(value))) {
      const kind = whole ? 'butun son' : 'son';
      errors.push({ field, message: `${FIELD_NAMES[field]}: ${min} dan ${max} gacha ${kind} yozing.` });
    }
  }
  return errors;
}

/** Reja chiqmaganda ishlaydigan eng yaqin o'zgarishni topadi. */
function explain(input, maxSotix) {
  if (input.rooms.length || input.boiler || input.laundry) {
    for (let n = input.rooms.length - 1; n >= 0; n--) {
      if (works({ ...input, rooms: input.rooms.slice(0, n) })) {
        const room = n ? `Belgilangan qo'shimcha xonalardan ko'pi bilan ${n} tasi sig'adi` : "Bu uyga belgilangan qo'shimcha xona sig'maydi";
        return { field: 'rooms', message: `${room}. Keraksizini olib tashlang yoki uyni kattaroq qiling.` };
      }
    }
    if (works({ ...input, rooms: [], boiler: false, laundry: false })) {
      return { field: 'rooms', message: "Qozonxona yoki kirxonaga joy yetmaydi. Bittasini olib tashlang yoki uyni kattaroq qiling." };
    }
  }
  for (let n = input.bedrooms - 1; n >= 1; n--) {
    if (works({ ...input, bedrooms: n })) {
      return { field: 'bedrooms', message: `Bu uyga ko'pi bilan ${n} ta yotoqxona sig'adi. Sonini kamaytiring yoki uyni kattaroq qiling.` };
    }
  }
  const top = Math.min(maxSotix, LIMITS.houseSotix.max);
  for (let s = floor1(input.houseSotix) + 0.1; s <= top + 1e-9; s += 0.1) {
    if (works({ ...input, houseSotix: round1(s) })) {
      return { field: 'houseSotix', message: `Bu xonalar uchun uy kamida ${round1(s)} sotix bo'lishi kerak.` };
    }
  }
  for (let s = round1(input.houseSotix - 0.1); s >= LIMITS.houseSotix.min; s = round1(s - 0.1)) {
    if (works({ ...input, houseSotix: s })) {
      return { field: 'houseSotix', message: `Bu yerga shu xonalar bilan ko'pi bilan ${s} sotix uy to'g'ri keladi.` };
    }
  }
  if (input.bathrooms > 1 && works({ ...input, bathrooms: 1 })) {
    return { field: 'bathrooms', message: "Bu uyga shuncha hammom sig'maydi. Sonini kamaytiring." };
  }
  return { field: 'houseSotix', message: "Bu o'lchamlarga reja chiqmadi. Uyni kattaroq qiling yoki xonalarni kamaytiring." };
}

export function generatePlans(raw) {
  const input = withWants(raw);
  const errors = validate(input);
  if (errors.length) return { ok: false, errors };

  const { lotW, lotD, houseSotix } = input;
  // Ikki qator xona va yo'lak uchun uyning kalta tomoni kamida 8 m bo'ladi.
  const narrow = lotW <= lotD ? 'lotW' : 'lotD';
  if (Math.min(lotW, lotD) < 10) {
    return { ok: false, errors: [{ field: narrow, message: "Yer juda tor: uy va atrofidagi 1 m joy uchun kamida 10 m kerak." }] };
  }
  const maxSotix = floor1(((lotW - 2 * MARGIN) * (lotD - 2 * MARGIN)) / 100);
  if (houseSotix > maxSotix) {
    return { ok: false, errors: [{ field: 'houseSotix', message: `Uy yerga sig'maydi. Bu yerga ko'pi bilan ${maxSotix} sotix uy sig'adi.` }] };
  }

  const plans = findAll(input);
  if (plans.length) return { ok: true, plans };
  return { ok: false, errors: [explain(input, maxSotix)] };
}
