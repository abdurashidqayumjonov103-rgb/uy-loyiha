// Uy rejasini hisoblaydi. Bu fayl ekran haqida hech narsa bilmaydi.
//
// Uy "u" (yo'lak bo'ylab) va "v" (yo'lakka ko'ndalang) o'qlarida tuziladi:
// orqa qator, yo'lak, old qator. Keyin yerga moslab buriladi.
// Katakcha chegarasi devor o'rtasida, xona esa har tomondan 0.1 m ichkarida.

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
export const NO_WANTS = { boiler: false, laundry: false, rooms: [], garage: 0, pool: false };
export const withWants = (input) => ({ ...NO_WANTS, ...input });
const okWants = ({ boiler, laundry, rooms, garage, pool }) => [boiler, laundry, pool].every((v) => typeof v === 'boolean')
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
  { id: 'dahliz', name: 'Dahlizli uy', about: "Kirish alohida dahliz orqali, undan yo'lakka o'tiladi." },
  { id: 'zal', name: 'Katta zalli uy', about: "Mehmonxona uyning bir chetini to'liq egallaydi." },
];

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
function placeRow(order, length) {
  let fixed = 0;
  let weight = 0;
  for (const t of order) {
    if (FIXED[t]) fixed += FIXED[t];
    else weight += TYPES[t].weight;
  }
  if (!weight || length <= fixed) return null;
  const scale = (length - fixed) / weight;
  let u = 0;
  const cells = order.map((type) => {
    const len = FIXED[type] ?? TYPES[type].weight * scale;
    const cell = { type, u, len };
    u += len;
    return cell;
  });
  return { cells, scale };
}

/** Xona sifati uchun jarima. Yaroqsiz bo'lsa Infinity. */
function penalty(type, cellLen, cellDepth) {
  const t = TYPES[type];
  if (!t) return 0;
  const a = cellLen - 2 * HALF_WALL;
  const b = cellDepth - 2 * HALF_WALL;
  const side = Math.min(a, b);
  const aspect = Math.max(a, b) / side;
  if (side < t.side || a * b < t.area || aspect > 2.5) return Infinity;
  return Math.max(0, aspect - 1.3) ** 2 * 3 + (Math.max(0, a * b - t.big) / 8) ** 2;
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

  for (const livingFront of livingInRows ? [1, 0] : [0]) {
    for (const kitchenFront of spec.kitchen ? [1, 0] : [0]) {
      for (const bedsFront of range(spec.bedrooms + 1)) {
        for (const extrasFront of range(spec.extras + 1)) {
          for (const bathsFront of range(spec.bathrooms + 1)) {
            const make = (front) => {
              const pick = (total, inFront) => (front ? inFront : total - inFront);
              const digits = [
                front ? 1 : 0, wing ? 1 : 0, spec.hall ? 1 : 0, pick(livingInRows ? 1 : 0, livingFront),
                pick(spec.kitchen ? 1 : 0, kitchenFront), pick(spec.bedrooms, bedsFront),
                pick(spec.extras, extrasFront), pick(spec.bathrooms, bathsFront),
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
              const order = rowOrder(lead, main, pick(spec.bathrooms, bathsFront));
              let row = order && placeRow(order, rowL);
              if (row) {
                row.score = row.cells.reduce((sum, c) => sum + penalty(c.type, c.len, r), 0);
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

/** Joylashuvdan u/v o'qidagi xona, eshik va derazalarni yasaydi. */
/** Hammom o'rinlaridan qaysi biri qozonxona, qaysi biri kirxona bo'ladi: oshxona yonida va orqa qatorda bo'lgani ma'qul. */
function service(spec, found) {
  const role = new Map();
  const cells = [[found.back, 0], [found.front, 1]].flatMap(([row, front]) => row.cells.map((c, i) => ({
    c, front, near: [row.cells[i - 1]?.type, row.cells[i + 1]?.type],
  }))).filter(({ c }) => c.type === 'bathroom');
  const cost = ({ front, near }) => front + (near.includes('kitchen') ? 0 : 2) + (near.includes('bedroom') ? 1.5 : 0);
  cells.sort((a, b) => cost(a) - cost(b));
  for (const type of ['boiler', 'laundry']) if (spec[type]) role.set(cells.shift().c, type);
  return role;
}

function buildFloor(L, S, spec, found, level, counters) {
  const r = (S - CORRIDOR) / 2;
  const rowL = L - found.wing;
  const rooms = [];
  const doors = [];
  const windows = [];

  const add = (type, name, u, v, len, depth, numbered) => {
    const n = (counters[type] = (counters[type] ?? 0) + 1);
    const room = {
      id: `${type}-${n}`, type, name: numbered ? `${name} ${n}` : name,
      u: u + HALF_WALL, v: v + HALF_WALL, len: len - 2 * HALF_WALL, depth: depth - 2 * HALF_WALL,
    };
    rooms.push(room);
    return room;
  };
  // axis 'u': teshik u bo'ylab cho'zilgan (yo'lakka parallel devorda)
  const door = (axis, u, v, width, a, b) => doors.push({ axis, u, v, width, a, b });
  const window_ = (axis, u, v, width, room) => windows.push({ axis, u, v, width, room: room.id });

  const role = service(spec, found);
  const corridor = add('corridor', "Yo'lak", 0, r, rowL, CORRIDOR);

  for (const [row, isFront] of [[found.back, false], [found.front, true]]) {
    const v0 = isFront ? r + CORRIDOR : 0;
    const corridorWall = isFront ? r + CORRIDOR : r;
    const outerWall = isFront ? S + HALF_WALL : -HALF_WALL;
    const made = row.cells.map((c) => {
      if (c.type === 'bathroom') return null;
      const numbered = c.type === 'bedroom' || (c.type === 'extra' && spec.totalExtras > 1);
      const name = TYPES[c.type]?.name ?? { hall: 'Dahliz', stairs: 'Zina' }[c.type];
      const room = add(c.type, name, c.u, v0, c.len, r, numbered);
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
      if (c.type !== 'bathroom') return;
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
      const bath = add(type, name, c.u, isFront ? v0 : r - depth, c.len, depth, type === 'bathroom' && spec.totalBaths > 1);
      door('u', mid, corridorWall, 0.8, corridor.id, bath.id);
      if (!split) {
        window_('u', mid, outerWall, 0.6, bath);
        return;
      }
      const closetV = isFront ? v0 + BATH_D : 0;
      const closet = add('closet', owner.type === 'bedroom' ? 'Garderob' : 'Ombor', c.u, closetV, c.len, rear);
      door('v', owner === next ? c.u + c.len : c.u, closetV + rear / 2, 0.8, owner.id, closet.id);
      window_('u', mid, outerWall, 0.6, closet);
    });
  }

  if (found.wing) {
    const living = add('living', TYPES.living.name, rowL, 0, found.wing, S);
    door('v', rowL, S / 2, 1.1, corridor.id, living.id);
    for (const k of [0.25, 0.75]) window_('v', L + HALF_WALL, S * k, 1.8, living);
  } else {
    window_('v', L + HALF_WALL, S / 2, 0.9, corridor);
  }
  if (level === 0 && !spec.hall) door('v', -HALF_WALL, S / 2, 1.1, 'outside', corridor.id);
  else window_('v', -HALF_WALL, S / 2, 0.9, corridor);

  return { rooms, doors, windows };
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
function settle(variant, { lotW, lotD, garage, pool }, size, turned) {
  const y = Math.max(MARGIN, lotD - size.d - Math.min(3, lotD - size.d - MARGIN));
  const west = lotW - MARGIN - size.w;
  if (!garage && !pool) return { x: turned ? (lotW - size.w) / 2 : west, y, miss: 0 };
  const hall = variant.id === 'dahliz';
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

  for (const size of houseSizes(lotW, lotD, input.houseSotix * 100)) {
    for (const turned of [false, true]) {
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
            stairs: floors === 2, hall: level === 0 && variant.id === 'dahliz',
            wing: level === 0 && variant.id === 'zal',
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

function assemble(variant, input, { size, turned, L, S, parts, place }) {
  const extras = parts.reduce((sum, p) => sum + p.spec.extras, 0);
  const counters = {};
  // Ko'cha pastda: old qator (yoki burilgan uyda kirish tomoni) pastga qaraydi.
  const point = (u, v) => (turned
    ? { x: EDGE + v, y: EDGE + L - u }
    : { x: EDGE + u, y: EDGE + v });
  const dir = (axis) => ((axis === 'u') !== turned ? 'h' : 'v');

  const floors = parts.map(({ spec, found }, level) => {
    const full = { ...spec, totalExtras: extras, totalBaths: input.bathrooms };
    const raw = buildFloor(L, S, full, found, level, counters);
    return {
      rooms: raw.rooms.map(({ id, type, name, u, v, len, depth }) => {
        const p = turned ? point(u + len, v) : point(u, v);
        const [w, d] = turned ? [depth, len] : [len, depth];
        return { id, type, name, x: p.x, y: p.y, w, d, area: w * d };
      }),
      doors: raw.doors.map(({ axis, u, v, width, a, b }) => ({ ...point(u, v), width, dir: dir(axis), a, b })),
      windows: raw.windows.map(({ axis, u, v, width, room }) => ({ ...point(u, v), width, dir: dir(axis), room })),
    };
  });

  // Qo'shimcha xonalarga vazifa: kattasi sport yoki kinoga, kichigi kiyinishga
  const spare = floors.flatMap((f) => f.rooms).filter((r) => r.type === 'extra');
  const uses = [...input.rooms].sort((a, b) => USES[b].size - USES[a].size);
  const large = [...spare].sort((a, b) => b.area - a.area);
  uses.forEach((use, i) => Object.assign(large[i], { use, name: USES[use].name }));
  const free = spare.filter((r) => !r.use);
  free.forEach((r, i) => { r.name = free.length > 1 ? `${TYPES.extra.name} ${i + 1}` : TYPES.extra.name; });
  for (const r of spare) r.base = { use: r.use, name: r.name };
  return {
    id: variant.id, name: variant.name, about: variant.about, extras: extras - uses.length, house: { x: place.x, y: place.y, ...size }, floors,
  };
}

const findAll = (input) => VARIANTS.map((v) => findVariant(v, input)).filter(Boolean);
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
