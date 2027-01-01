// Odam bo'sh qog'ozga chizgan reja. Koordinatalar uy burchagidan metrda, chegara devor o'rtasida (layout.js dagidek).
// draft: {w, d, floors: [{rooms: [{type, use, x, y, w, d, win}], doors: [{x, y, dir, width}], windows: [{x, y, dir, width}]}]}
// win: false - odam bu xonaning romini o'zi olib tashlagan, sayt qo'shmaydi.
import { USES, LIMITS, settle } from './layout.js';

export const EDGE = 0.3; // chetki devorning katakcha ichidagi qismi bilan
const HALF = 0.1;
const E = 1e-6;
const ENTRY_W = 1.1;
export const ZINA = { w: 2.6, d: 4.8 };
/** Xona turlari: nomi va ichkaridan eng kichik tomoni, metr. */
export const KINDS = {
  living: ['Mehmonxona', 2.6], kitchen: ['Oshxona', 2], bedroom: ['Yotoqxona', 2.2], bathroom: ['Hammom', 1.2], corridor: ["Yo'lak", 0.9], hall: ['Dahliz', 1.2],
  extra: ["Qo'shimcha xona", 1.8], closet: ['Garderob', 0.9], boiler: ['Qozonxona', 1.4], laundry: ['Kirxona', 1.4], stairs: ['Zina', 2.3],
};
const PASS = { corridor: 0, hall: 0.1, living: 2, kitchen: 3, extra: 5, bedroom: 6 }; // shu xona orqali o'tish qanchalik noqulay
const near = (a, b) => Math.abs(a - b) < 1e-4;
const r2 = (v) => Math.round(v * 100) / 100;
export const nameOf = (r) => (r.use ? USES[r.use].name : KINDS[r.type][0]);
export const hits = (a, b) => a.x < b.x + b.w - 1e-4 && b.x < a.x + a.w - 1e-4 && a.y < b.y + b.d - 1e-4 && b.y < a.y + a.d - 1e-4;

/** Ikki xonaning umumiy devori: {dir, at, lo, hi} yoki null. dir 'h' - devor x bo'ylab. */
export function shared(a, b) {
  const over = (p, q, s) => [Math.max(a[p], b[p]), Math.min(a[p] + a[q], b[p] + b[q]), s];
  for (const [at, other] of [[a.y, b.y + b.d], [a.y + a.d, b.y]]) {
    const [lo, hi] = over('x', 'w');
    if (near(at, other) && hi - lo > E) return { dir: 'h', at, lo, hi };
  }
  for (const [at, other] of [[a.x, b.x + b.w], [a.x + a.w, b.x]]) {
    const [lo, hi] = over('y', 'd');
    if (near(at, other) && hi - lo > E) return { dir: 'v', at, lo, hi };
  }
  return null;
}
/** Xonaning tashqi devorlari: [{side, dir, at, lo, hi}]. at - devor o'rtasi. */
export function outer(r, { w, d }) {
  const list = [];
  if (near(r.y + r.d, d - EDGE)) list.push({ side: 's', dir: 'h', at: d - 0.2, lo: r.x, hi: r.x + r.w });
  if (near(r.x, EDGE)) list.push({ side: 'w', dir: 'v', at: 0.2, lo: r.y, hi: r.y + r.d });
  if (near(r.x + r.w, w - EDGE)) list.push({ side: 'e', dir: 'v', at: w - 0.2, lo: r.y, hi: r.y + r.d });
  if (near(r.y, EDGE)) list.push({ side: 'n', dir: 'h', at: 0.2, lo: r.x, hi: r.x + r.w });
  return list;
}

/** Xonalar orasida qolgan bo'sh joy, to'rtburchaklarga bo'lingan: tirqishi va bo'lagi kam chiqqani olinadi. */
export function gaps(size, rooms) {
  const slits = (list) => list.filter((g) => Math.min(g.w, g.d) < KINDS.corridor[1] + 2 * HALF - E).length;
  const ways = [(a, b) => Math.max(a, b) * Math.min(a, b, 1.6), (a, b) => a * b, (a) => a, (a, b) => b].map((score) => pieces(size, rooms, score));
  if (ways.every((v) => slits(v))) {
    // Yo'lak burilgan joyda bo'lish tartibi muhim: har xil birinchi bo'lak bilan urinib ko'riladi
    for (let n = 1; n < 14; n++) ways.push(pieces(size, rooms, (a, b) => a * b, n));
  }
  return ways.sort((p, q) => slits(p) - slits(q) || p.length - q.length)[0];
}
/** skip: birinchi bo'lak eng yaxshisi emas, shuncha o'rin keyingisi bo'ladi. */
function pieces({ w, d }, rooms, value, skip = 0) {
  const xs = [...new Set([EDGE, w - EDGE, ...rooms.flatMap((r) => [r.x, r.x + r.w])].map((v) => r2(v)))].sort((a, b) => a - b);
  const ys = [...new Set([EDGE, d - EDGE, ...rooms.flatMap((r) => [r.y, r.y + r.d])].map((v) => r2(v)))].sort((a, b) => a - b);
  const free = ys.slice(1).map((_, j) => xs.slice(1).map((__, i) => !rooms.some((r) => hits(r, { x: xs[i], y: ys[j], w: xs[i + 1] - xs[i], d: ys[j + 1] - ys[j] }))));
  const out = [];
  for (;;) {
    let best = null;
    const all = [];
    for (let j = 0; j < free.length; j++) {
      for (let i = 0; i < free[j].length; i++) {
        let right = free[j].length;
        for (let m = j; m < free.length && free[m][i]; m++) {
          let n = i;
          while (n < right && free[m][n]) n++;
          right = n;
          const box = { x: xs[i], y: ys[j], w: xs[right] - xs[i], d: ys[m + 1] - ys[j] };
          const score = value(box.w, box.d) + box.w * box.d * 1e-3;
          const found = { score, box, at: [i, right, j, m + 1] };
          if (skip && !out.length) all.push(found);
          if (!best || score > best.score + E) best = found;
        }
      }
    }
    if (!best) return out;
    if (skip && !out.length) best = all.sort((p, q) => q.score - p.score)[Math.min(skip, all.length - 1)];
    const [i0, i1, j0, j1] = best.at;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) free[j][i] = false;
    out.push({ x: r2(best.box.x), y: r2(best.box.y), w: r2(best.box.w), d: r2(best.box.d) });
  }
}

/** Yo'lak bo'lolmaydigan tor tirqishni yonidagi xonalarga qo'shadi. Bo'lmasa o'zini qaytaradi. */
function absorb(slit, rooms) {
  const thin = slit.w < slit.d ? ['x', 'w', 'y', 'd'] : ['y', 'd', 'x', 'w'];
  const [p, q, s, t] = thin; // p, q - tor tomoni; s, t - uzun tomoni
  for (const after of [false, true]) {
    const edge = after ? slit[p] + slit[q] : slit[p];
    const row = rooms.filter((r) => r.type !== 'stairs' && near(after ? r[p] : r[p] + r[q], edge) && r[s] < slit[s] + slit[t] - E && r[s] + r[t] > slit[s] + E);
    const inside = row.every((r) => r[s] > slit[s] - 1e-4 && r[s] + r[t] < slit[s] + slit[t] + 1e-4);
    if (!row.length || !inside || !near(row.reduce((n, r) => n + r[t], 0), slit[t])) continue;
    for (const r of row) {
      if (after) r[p] = r2(r[p] - slit[q]);
      r[q] = r2(r[q] + slit[q]);
    }
    return true;
  }
  return false;
}

const wallAt = (o) => (o.dir === 'h' ? [o.x, o.y] : [o.y, o.x]);
const made = (dir, t, at, width, more) => ({ ...(dir === 'h' ? { x: r2(t), y: r2(at) } : { x: r2(at), y: r2(t) }), dir, width: r2(width), ...more });
/** Devor bo'lagida band bo'lmagan, o'rtasiga yaqin joy. Topilmasa null. */
function slot(lo, hi, width, taken, want = (lo + hi) / 2) {
  const [a, b] = [lo + HALF + 0.1 + width / 2, hi - HALF - 0.1 - width / 2];
  if (a > b + E) return null;
  const start = Math.min(b, Math.max(a, want));
  for (let k = 0; k <= b - a + 0.05; k += 0.05) {
    for (const t of [start - k, start + k]) if (t >= a - E && t <= b + E && taken.every(([c, half]) => Math.abs(c - t) >= half + width / 2 + 0.1 - E)) return t;
  }
  return null;
}

/**
 * Chizmadan qavatlar yasaydi: {floors: [{rooms, doors, windows}], problems: [{text, floor, at, soft}]}.
 * soft: ogohlantirish, uyni yasashga xalaqit bermaydi. Har xona va teshikda from: chizmadagi tartibi, o'zi qo'shilgan bo'lsa yo'q.
 */
export function resolve(draft) {
  const problems = [];
  const counters = {};
  const many = (type) => draft.floors.reduce((n, f) => n + f.rooms.filter((r) => r.type === type).length, 0);
  const totals = Object.fromEntries(Object.keys(KINDS).map((t) => [t, many(t)]));
  const size = { w: draft.w, d: draft.d };
  let stairDoor = null;
  const floors = draft.floors.map((f, level) => {
    const bad = (text, at = null, soft = false) => problems.push({ text, floor: level, at, soft });
    const cells = f.rooms.map((r, from) => ({ ...r, from }));
    const inner = (r) => [r.w - 2 * HALF, r.d - 2 * HALF];
    let empty = gaps(size, cells);
    for (let round = 0; round < 6; round++) {
      const slit = empty.find((g) => Math.min(g.w, g.d) < KINDS.corridor[1] + 2 * HALF - E && absorb(g, cells));
      if (!slit) break;
      empty = gaps(size, cells);
    }
    for (const g of empty) {
      if (Math.min(g.w, g.d) < KINDS.corridor[1] + 2 * HALF - E) bad("Bu yerda tor bo'sh joy qoldi. Yonidagi xonani shu joygacha cho'zing.", g);
      else cells.push({ type: 'corridor', ...g, auto: true });
    }
    for (const r of cells) {
      const [iw, id] = inner(r);
      if (Math.min(iw, id) < KINDS[r.type][1] - E) bad(`${nameOf(r)} juda tor: ${Math.min(iw, id).toFixed(1)} m. Kamida ${KINDS[r.type][1]} m bo'lsin.`, r);
      for (const o of cells) if (o !== r && r.from < o.from && hits(r, o)) bad(`${nameOf(r)} va ${nameOf(o)} ustma-ust tushgan.`, r);
    }
    const autoHalls = cells.filter((r) => r.type === 'corridor').length;
    const numbered = { bedroom: true, bathroom: totals.bathroom > 1, corridor: autoHalls > 1 || totals.corridor > 1, closet: totals.closet > 1, extra: cells.filter((r) => r.type === 'extra' && !r.use).length > 1 };
    for (const r of cells) {
      const n = (counters[r.type] = (counters[r.type] ?? 0) + 1);
      r.id = `${r.type}-${n}`;
      r.name = r.use ? USES[r.use].name : `${KINDS[r.type][0]}${numbered[r.type] ? ` ${n}` : ''}`;
    }

    for (const r of cells) if (r.auto && Math.min(r.w, r.d) > 2.8 && r.w * r.d > 26) bad(`Bo'sh joy juda katta: ${Math.round(r.w * r.d)} m² yo'lak bo'lib qoldi. Xonalarni kattalashtiring yoki yana xona chizing.`, r, true);

    // ---------- Eshiklar ----------
    const doors = [];
    const taken = (dir, at) => doors.filter((o) => o.dir === dir && near(wallAt(o)[1], at)).map((o) => [wallAt(o)[0], o.width / 2]);
    const links = new Map(cells.map((r) => [r, []]));
    const link = (a, b, door) => {
      doors.push(door);
      if (a !== 'outside') links.get(a).push(b);
      if (a !== 'outside') links.get(b).push(a);
    };
    const shortSide = (r, dir) => (r.w < r.d ? dir === 'h' : dir === 'v'); // zinaga faqat kalta tomonidan kiriladi
    let entry = null;
    const putEntry = (r, side, t, width, from) => {
      entry = { room: r, side: side.side };
      link('outside', r, made(side.dir, t, side.at, width, { a: 'outside', b: r.id, ...(from === undefined ? { auto: true } : { from }) }));
    };
    f.doors.forEach((o, from) => {
      const [t, at] = wallAt(o);
      const sides = cells.flatMap((r) => outer(r, size).map((s) => ({ r, s })));
      const out = sides.find(({ s }) => s.dir === o.dir && Math.abs(s.at - at) < 0.25 && t > s.lo && t < s.hi);
      if (out) {
        if (level || entry) return;
        const spot = slot(out.s.lo, out.s.hi, o.width, taken(o.dir, out.s.at), t);
        if (spot === null) bad("Kirish eshigiga joy tor.", out.r);
        else putEntry(out.r, out.s, spot, o.width, from);
        return;
      }
      for (let i = 0; i < cells.length; i++) {
        for (let j = i + 1; j < cells.length; j++) {
          const s = shared(cells[i], cells[j]);
          if (!s || s.dir !== o.dir || Math.abs(s.at - at) > 0.02 || t < s.lo || t > s.hi) continue;
          if ([cells[i], cells[j]].some((r) => r.type === 'stairs' && !shortSide(r, s.dir))) continue;
          const spot = slot(s.lo, s.hi, o.width, taken(s.dir, s.at), t);
          if (spot === null) return;
          const [a, b] = (PASS[cells[i].type] ?? 9) <= (PASS[cells[j].type] ?? 9) ? [cells[i], cells[j]] : [cells[j], cells[i]];
          link(a, b, made(s.dir, spot, s.at, o.width, { a: a.id, b: b.id, from }));
          return;
        }
      }
    });
    if (!level && !entry) {
      const order = { hall: 0, corridor: 1, living: 2, kitchen: 4, extra: 5 };
      const best = cells.filter((r) => order[r.type] !== undefined).flatMap((r) => outer(r, size).filter((s) => s.side !== 'n' && s.hi - s.lo >= ENTRY_W + 0.4)
        .map((s) => ({ r, s, cost: order[r.type] * 2 + (s.side === 's' ? 0 : 1) - Math.min(r.w, r.d) * 0.1 }))).sort((a, b) => a.cost - b.cost)[0];
      if (best) putEntry(best.r, best.s, slot(best.s.lo, best.s.hi, ENTRY_W, []), ENTRY_W);
      else if (cells.length) bad("Kirish eshigiga joy yo'q: dahliz, yo'lak yoki mehmonxona ko'cha tomondagi yoki yon devorga tegib tursin.");
    }
    const stairs = cells.find((r) => r.type === 'stairs');
    const reached = new Set();
    const flood = (r) => {
      if (reached.has(r)) return;
      reached.add(r);
      links.get(r).forEach(flood);
    };
    if (level && stairs && stairDoor) {
      // Yuqorida zinadan pastdagi bilan bir tomonga chiqiladi
      const [t, at] = wallAt(stairDoor);
      const next = cells.find((r) => r !== stairs && shared(stairs, r)?.dir === stairDoor.dir && near(shared(stairs, r).at, at) && t > shared(stairs, r).lo + 0.6 && t < shared(stairs, r).hi - 0.6);
      if (next && !links.get(stairs).includes(next)) link(next, stairs, made(stairDoor.dir, t, at, 1.2, { a: next.id, b: stairs.id, auto: true }));
      if (!next) bad("Zinadan chiqish joyi yopiq: 1-qavatdagi zina eshigi ustida yo'lak qoldiring.", stairs);
    }
    if (entry) flood(entry.room);
    else if (level && stairs) flood(stairs);
    for (;;) {
      let best = null;
      for (const q of reached) {
        if (PASS[q.type] === undefined) continue; // hammom yoki ombor orqali o'tilmaydi
        for (const r of cells) {
          if (reached.has(r)) continue;
          const s = shared(q, r);
          if (!s || ([q, r].some((v) => v.type === 'stairs') && !shortSide(r.type === 'stairs' ? r : q, s.dir))) continue;
          const open = [q, r].every((v) => ['corridor', 'hall'].includes(v.type)) && (q.type === 'corridor' || r.type === 'corridor') && q.type !== 'hall' && r.type !== 'hall';
          const wide = { stairs: 1.2, bathroom: 0.8, closet: 0.8, boiler: 0.8, laundry: 0.8 }[r.type] ?? 0.9;
          const width = open ? Math.min(2, s.hi - s.lo - 0.4) : wide;
          const spot = width >= 0.7 ? slot(s.lo, s.hi, width, taken(s.dir, s.at)) : null;
          if (spot === null) continue;
          const own = r.type === 'bathroom' || r.type === 'closet' ? (q.type === 'bedroom' ? 1.5 : PASS[q.type]) : PASS[q.type];
          const cost = own + (PASS[r.type] ?? 4) * 0.2 - (s.hi - s.lo) * 0.01;
          if (!best || cost < best.cost) best = { cost, q, r, s, spot, width, open };
        }
      }
      if (!best) break;
      link(best.q, best.r, made(best.s.dir, best.spot, best.s.at, best.width, { a: best.q.id, b: best.r.id, auto: true, ...(best.open ? { type: 'arka' } : {}) }));
      flood(best.r);
    }
    if (!level && stairs) stairDoor = doors.find((o) => o.a === stairs.id || o.b === stairs.id) ?? null;
    if (reached.size) for (const r of cells) if (!reached.has(r)) bad(`${r.name}ga kirib bo'lmaydi: yo'lak yoki mehmonxonaga tegib tursin.`, r);

    // ---------- Romlar ----------
    const windows = [];
    const busy = (dir, at) => [...doors, ...windows].filter((o) => o.dir === dir && near(wallAt(o)[1], at)).map((o) => [wallAt(o)[0], o.width / 2]);
    f.windows.forEach((o, from) => {
      const [t, at] = wallAt(o);
      for (const r of cells) {
        const s = outer(r, size).find((v) => v.dir === o.dir && Math.abs(v.at - at) < 0.25 && t > v.lo && t < v.hi);
        const spot = s && r.type !== 'closet' ? slot(s.lo, s.hi, o.width, busy(o.dir, s.at), t) : null;
        if (!s || spot === null) continue;
        windows.push(made(s.dir, spot, s.at, o.width, { room: r.id, from }));
        return;
      }
    });
    for (const r of cells) {
      if (r.win === false || windows.some((o) => o.room === r.id) || ['closet', 'laundry'].includes(r.type)) continue;
      const walls = outer(r, size).sort((a, b) => b.hi - b.lo - (a.hi - a.lo));
      const small = ['bathroom', 'boiler'].includes(r.type);
      const light = ['living', 'kitchen', 'bedroom', 'extra'].includes(r.type);
      let n = 0;
      for (const s of walls) {
        const len = s.hi - s.lo;
        const width = small ? 0.6 : light ? Math.min(2, Math.max(0.8, (len - 2 * HALF) * 0.55)) : 0.9;
        for (const q of light && len > 6.7 ? [0.27, 0.73] : [0.5]) {
          const spot = slot(s.lo, s.hi, width, busy(s.dir, s.at), s.lo + len * q);
          if (spot === null) continue;
          windows.push(made(s.dir, spot, s.at, width, { room: r.id, auto: true }));
          n++;
        }
        if (n && !(r.type === 'living')) break; // mehmonxona ikki tomondan yorug' bo'lsin
      }
      if (!n && light && r.use !== 'kiyim' && r.use !== 'kino') bad(`${r.name} derazasiz: tashqi devorga tegmaydi, kunduzi ham chiroq kerak bo'ladi.`, r, true);
      if (!n && r.type === 'boiler') bad('Qozonxona derazasiz: gaz qoidasiga ko\'ra deraza kerak.', r, true);
    }
    return { cells, doors, windows };
  });
  const need = (type, text) => { if (!totals[type]) problems.unshift({ text, floor: 0, at: null, soft: false, missing: true }); };
  need('bathroom', 'Hammom chizilmagan.');
  need('bedroom', 'Yotoqxona chizilmagan.');
  need('kitchen', 'Oshxona chizilmagan.');
  need('living', 'Mehmonxona chizilmagan.');
  for (const [type, max] of [['living', 1], ['kitchen', 1], ['boiler', 1], ['laundry', 1], ['bedroom', LIMITS.bedrooms.max], ['bathroom', LIMITS.bathrooms.max], ['hall', 1]]) {
    if (totals[type] > max) problems.push({ text: `${KINDS[type][0]} ko'pi bilan ${max} ta bo'ladi.`, floor: 0, at: null, soft: false });
  }
  const zina = draft.floors.map((f) => f.rooms.find((r) => r.type === 'stairs'));
  if (draft.floors.length > 1 && !zina[0]) problems.push({ text: 'Ikki qavatli uyga zina chizing.', floor: 0, at: null, soft: false });
  return { floors, problems };
}

/** Chizma butunmi va o'lchamlari aqlga sig'adimi. Havoladan ham keladi. */
export function okDraft(o) {
  const num = (v) => Number.isFinite(v) && v >= 0 && v <= 60;
  const cut = (v) => v && num(v.x) && num(v.y) && ['h', 'v'].includes(v.dir) && v.width >= 0.5 && v.width <= 4;
  return Boolean(o) && num(o.w) && num(o.d) && o.w >= 4 && o.d >= 4 && Array.isArray(o.floors) && [1, 2].includes(o.floors.length) && o.floors.every((f) => f
    && Array.isArray(f.rooms) && f.rooms.length <= 24 && f.rooms.every((r) => r && Object.hasOwn(KINDS, r.type) && (r.use === undefined || (r.type === 'extra' && Object.hasOwn(USES, r.use)))
      && [r.x, r.y, r.w, r.d].every(num) && r.w > 0.5 && r.d > 0.5 && r.x >= EDGE - 1e-4 && r.y >= EDGE - 1e-4 && r.x + r.w <= o.w - EDGE + 1e-4 && r.y + r.d <= o.d - EDGE + 1e-4)
    && [f.doors, f.windows].every((l) => Array.isArray(l) && l.length <= 60 && l.every(cut)));
}

/** Chizmadagi xonalar soni, formaga yozish uchun. */
export function draftCounts(o) {
  const all = o.floors.flatMap((f) => f.rooms);
  const n = (t) => all.filter((r) => r.type === t).length;
  return { bedrooms: n('bedroom'), bathrooms: n('bathroom'), boiler: n('boiler') > 0, laundry: n('laundry') > 0, rooms: [...new Set(all.map((r) => r.use).filter(Boolean))], floors: o.floors.length };
}

/** Chizilgan reja saytning boshqa rejalari ko'rinishida. Yaroqsiz bo'lsa null. */
export function freePlan(input) {
  const o = input.draw;
  if (!okDraft(o) || o.floors.length !== input.floors || Math.abs(o.w * o.d - input.houseSotix * 100) > Math.max(1, input.houseSotix * 1.2)) return null;
  if (o.w > input.lotW - 2 + 1e-4 || o.d > input.lotD - 2 + 1e-4) return null;
  const { floors, problems } = resolve(o);
  if (problems.some((p) => !p.soft)) return null;
  const size = { w: o.w, d: o.d };
  const entry = floors[0].doors.find((v) => v.a === 'outside');
  // Hovli kirish tomoniga qarab joylashadi
  const [hall, turned] = entry.dir === 'h' ? [true, false] : entry.x < o.w / 2 ? [false, false] : [true, true];
  const place = settle({ hall }, input, size, turned);
  const x = (v, w = 0) => (input.flip ? o.w - v - w : v);
  const extras = floors.flatMap((f) => f.cells).filter((r) => r.type === 'extra' && !r.use).length;
  return {
    id: 'chizma', name: "O'zim chizgan reja", about: "Xonalarni bo'sh qog'ozga o'zingiz chizgansiz.", extras, house: { x: place.x, y: place.y, ...size },
    floors: floors.map((f) => ({
      rooms: f.cells.map((r) => {
        const [w, d] = [r.w - 2 * HALF, r.d - 2 * HALF];
        return { id: r.id, type: r.type, name: r.name, x: x(r.x + HALF, w), y: r.y + HALF, w, d, area: w * d, ...(r.use ? { use: r.use } : {}), ...(r.type === 'extra' ? { base: { use: r.use, name: r.name } } : {}) };
      }),
      doors: f.doors.map((v) => ({ x: x(v.x), y: v.y, width: v.width, dir: v.dir, a: v.a, b: v.b, ...(v.type ? { type: v.type } : {}) })),
      windows: f.windows.map((v) => ({ x: x(v.x), y: v.y, width: v.width, dir: v.dir, room: v.room })),
    })),
  };
}

/** Tayyor rejadan chizma: ustidan chizib davom ettirish uchun. */
export function toDraft(plan) {
  const snap = (v) => r2(v);
  const cell = (r) => {
    const [x, y] = [snap(r.x - HALF), snap(r.y - HALF)];
    return { x, y, w: r2(snap(r.x + r.w + HALF) - x), d: r2(snap(r.y + r.d + HALF) - y) }; // qo'shni devorlar aynan ustma-ust tushsin
  };
  return {
    w: plan.house.w, d: plan.house.d,
    floors: plan.floors.map((f) => ({
      rooms: f.rooms.map((r) => ({ type: r.type, ...(r.use ? { use: r.use } : {}), ...cell(r) })),
      doors: f.doors.map((o) => ({ x: snap(o.x), y: snap(o.y), dir: o.dir, width: o.width })),
      windows: f.windows.map((o) => ({ x: snap(o.x), y: snap(o.y), dir: o.dir, width: o.width })),
    })),
  };
}
