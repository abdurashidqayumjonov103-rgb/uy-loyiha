// Rejani qo'lda tuzish: xona surish, kengaytirish, almashtirish, qo'shish va olib tashlash.
// Har amal yangi reja (recipe) yoki {error} qaytaradi, berilganini o'zgartirmaydi. Xona manzili: "0f2" - qavat, qator, tartib.
import { SERVICE, spread, ownProblem, ownScore, ownLength } from './layout.js';

const copy = (o) => JSON.parse(JSON.stringify(o));
const ROWS = { b: 'back', f: 'front' };
const other = (key) => (key === 'back' ? 'front' : 'back');
const NEW_LEN = { bathroom: 2.2, boiler: 2.2, laundry: 2.2, hall: 2.4 };
const wish = (type) => NEW_LEN[type] ?? 3.6;

export function where(id) {
  const m = /^(\d)([bfw])(\d+)$/.exec(id ?? '');
  return m && { level: Number(m[1]), key: ROWS[m[2]] ?? 'wing', i: Number(m[3]) };
}
export const cellAt = (o, id) => {
  const at = where(id);
  if (!at) return null;
  return at.key === 'wing' ? { type: 'living', len: o.floors[at.level].wing, wing: true } : o.floors[at.level]?.[at.key][at.i] ?? null;
};
const idOf = (o, cell) => {
  for (const [level, f] of o.floors.entries()) for (const [k, key] of Object.entries(ROWS)) if (f[key].includes(cell)) return `${level}${k}${f[key].indexOf(cell)}`;
  return null;
};
const mm = (v) => Math.round(v * 1000) / 1000; // havola qisqa bo'lsin
const done = (o, cell = null) => {
  o.shift = mm(o.shift);
  for (const f of o.floors) {
    f.wing = mm(f.wing);
    for (const c of [...f.back, ...f.front]) c.len = mm(c.len);
  }
  const error = ownProblem(o);
  return error ? { error } : { own: o, id: cell && idOf(o, cell) };
};
/** Uy uzunligi delta metrga o'zgaradi, eni qoladi. */
function stretch(o, delta) {
  const next = copy(o);
  const side = o.turned ? 'd' : 'w';
  next[side] = Math.round((o[side] + delta) * 10) / 10;
  return next;
}
const rowLen = (o, level) => ownLength(o) - o.floors[level].wing;
/** Hamma qatorni uy uzunligiga moslaydi. lock: o'lchami saqlanadigan xona. */
function settleRows(o, lock = null) {
  for (const [level, f] of o.floors.entries()) {
    for (const key of ['back', 'front']) {
      const row = spread(f[key], rowLen(o, level), lock && f[key].some((c) => c === lock) ? f[key].find((c) => c === lock) : null);
      if (!row) return null;
      row.forEach((c, i) => { f[key][i].len = c.len; });
    }
  }
  return o;
}
/** Avval uyning o'z o'lchamida urinadi, bo'lmasa uy uzunligini 0,2 m dan o'zgartirib ko'radi. room: yerdagi bo'sh joy, metr. */
function fitting(o, change, { grow = 0, shrink = 0 } = {}) {
  let first = null;
  const steps = [0];
  for (let k = 0.2; k <= Math.max(grow, shrink) + 1e-9; k += 0.2) {
    if (k <= grow + 1e-9) steps.push(k);
    if (k <= shrink + 1e-9) steps.push(-k);
  }
  for (const d of steps) {
    const next = stretch(o, d);
    const cell = change(next);
    if (cell === undefined) return null;
    const got = settleRows(next) ? done(next, cell) : { error: "Bu xonaga joy yetmaydi." };
    if (got.own) return got;
    first ??= got;
  }
  return first;
}

/** Qatorda bir o'rin suradi. dir: 1 yoki -1. */
export function slide(o, id, dir) {
  const next = copy(o);
  const { level, key, i } = where(id);
  if (key === 'wing') return { error: 'Katta zal uyning chetida turadi.' };
  const row = next.floors[level][key];
  const to = i + dir;
  if (row[i].type === 'stairs' || row[to]?.type === 'stairs') return { error: "Zina joyida turadi: ikkala qavatda bir ustunda bo'lishi kerak." };
  if (!row[to]) return { error: 'Bu xona qatorning oxirida turibdi.' };
  const cell = row[i];
  [row[i], row[to]] = [row[to], row[i]];
  return done(next, cell);
}

/** Yo'lakning narigi tomonidagi xona bilan o'rin almashadi. */
export function cross(o, id) {
  const { level, key, i } = where(id);
  if (key === 'wing') return { error: 'Katta zal uyning chetida turadi.' };
  const start = (row, n) => row.slice(0, n).reduce((sum, c) => sum + c.len, 0);
  const from = o.floors[level][key];
  if (['stairs', 'hall'].includes(from[i].type)) return { error: "Zina va dahliz yo'lakning o'z tomonida turadi." };
  const mid = start(from, i) + from[i].len / 2;
  const far = o.floors[level][other(key)];
  const order = far.map((c, n) => [Math.abs(start(far, n) + c.len / 2 - mid), n]).filter(([, n]) => !['stairs', 'hall'].includes(far[n].type)).sort((a, b) => a[0] - b[0]);
  let error = null;
  for (const [, n] of order.slice(0, 3)) {
    for (const keepLen of [false, true]) {
      const next = copy(o);
      const [a, b] = [next.floors[level][key], next.floors[level][other(key)]];
      const cell = a[i];
      [a[i], b[n]] = [b[n], a[i]];
      if (!keepLen) [a[i].len, b[n].len] = [b[n].len, a[i].len];
      const got = settleRows(next) ? done(next, cell) : { error: "Narigi tomonga sig'madi." };
      if (got.own) return got;
      error ??= got;
    }
  }
  return error ?? { error: "Narigi tomonda almashadigan xona yo'q." };
}

/** Xonani yo'lak bo'ylab kengaytiradi yoki toraytiradi, joyni qo'shnilari beradi. */
export function widen(o, id, delta) {
  const next = copy(o);
  const { level, key, i } = where(id);
  if (key === 'wing') {
    next.floors[level].wing += delta;
    return settleRows(next) ? done(next) : { error: "Bundan ortiq o'zgarmaydi." };
  }
  const cell = next.floors[level][key][i];
  if (cell.type === 'stairs') return { error: "Zina o'lchami o'zgarmaydi." };
  cell.len += delta;
  return settleRows(next, cell) ? done(next, cell) : { error: "Shu qatorda boshqa xona yo'q, joy olib bo'lmaydi." };
}

/** Yo'lakni suradi: bir tomondagi xonalar chuqurlashadi, narigisi sayozlashadi. */
export function deepen(o, id, delta) {
  const { key } = where(id);
  if (key === 'wing') return { error: "Zalning bo'yi uyning eni bilan bir xil." };
  const next = copy(o);
  next.shift += key === 'back' ? delta : -delta;
  return { ...done(next), id };
}

/** Xona vazifasini almashtiradi. */
export function retype(o, id, type, use, room) {
  const at = where(id);
  if (at.key === 'wing') return { error: "Katta zal faqat mehmonxona bo'ladi." };
  const now = cellAt(o, id);
  if (now.type === type && now.use === use) return { own: o, id };
  if (['living', 'kitchen'].includes(now.type)) {
    // Bittadan bo'lgan xona yo'qolib qolmaydi: o'rin almashadi
    return { error: `${now.type === 'living' ? 'Mehmonxona' : 'Oshxona'} bitta. Uni boshqa joyga suring yoki boshqa xonani shunga aylantiring, o'rin almashadi.` };
  }
  return fitting(o, (next) => {
    const cell = next.floors[at.level][at.key][at.i];
    if (['living', 'kitchen'].includes(type)) {
      const f = next.floors.find((v) => [...v.back, ...v.front].some((c) => c.type === type));
      if (!f) return undefined;
      const twin = [...f.back, ...f.front].find((c) => c.type === type);
      Object.assign(twin, { type: cell.type });
      delete twin.use;
      if (cell.use) twin.use = cell.use;
    }
    cell.type = type;
    delete cell.use;
    if (use) cell.use = use;
    if (NEW_LEN[type]) cell.len = NEW_LEN[type];
    return cell;
  }, room) ?? { error: "Mehmonxona katta zalda turibdi, uni ko'chirib bo'lmaydi." };
}

export function remove(o, id, room) {
  const { level, key, i } = where(id);
  const cell = cellAt(o, id);
  if (key === 'wing' || ['living', 'kitchen'].includes(cell.type)) return { error: "Mehmonxona va oshxona har uyda bo'ladi, ularni kichraytirish mumkin." };
  if (cell.type === 'stairs') return { error: 'Zina ikkinchi qavatga chiqish uchun kerak.' };
  return fitting(o, (next) => {
    next.floors[level][key].splice(i, 1);
    return null;
  }, room);
}

/** Yangi xona: eng qulay joyga tushadi. Sig'masa uy uzayadi. */
export function insert(o, level, type, use, room) {
  let best = null;
  let error = null;
  const spots = [];
  for (const key of type === 'hall' ? ['front'] : ['back', 'front']) {
    const row = o.floors[level][key];
    for (let i = row[0].type === 'stairs' ? 1 : 0; i <= row.length; i++) spots.push([key, i]);
  }
  for (const [key, i] of spots) {
    const got = fitting(o, (next) => {
      const cell = { type, len: wish(type), ...(use ? { use } : {}) };
      next.floors[level][key].splice(i, 0, cell);
      return cell;
    }, room);
    if (!got.own) {
      error ??= got;
      continue;
    }
    const row = got.own.floors[level][key];
    const near = [row[i - 1], row[i + 1]].filter(Boolean);
    const crowd = SERVICE.includes(type) ? (near.some((c) => SERVICE.includes(c.type)) ? 1 : 0) + (near.length < 2 ? 0.3 : 0) : near.some((c) => c.type === type) ? 0 : 0.2;
    const score = ownScore(got.own) + crowd + Math.abs(ownLength(got.own) - ownLength(o)) * 4;
    if (!best || score < best.score) best = { ...got, score };
  }
  return best ?? error;
}
