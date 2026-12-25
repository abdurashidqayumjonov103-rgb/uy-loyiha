// Isitish: tyopliy pol quvurlarining haqiqiy yo'li. Har xonada qatorlar, har qavatda bitta kollektor.
import { SIDES, openingsOn } from './geometry.js';
import { ring } from './works.js';

export const HEATS = {
  suvli: { name: 'Suvli tyopliy pol' }, elektr: { name: 'Elektr tyopliy pol' }, radiator: { name: 'Radiator' }, yoq: { name: 'Hozircha kerak emas' },
};
export const HEAT_STEPS = { 10: { name: '10 sm' }, 15: { name: '15 sm' }, 20: { name: '20 sm' } };
export const HEAT = { heat: 'suvli', heatStep: 15 };

const MAX_LOOP = 75; // xona ichidagi bitta kontur, metr: kollektorgacha yo'li bilan 100 metrdan oshmasin
const EDGE = 0.22; // devordan birinchi qatorgacha
const length = (points) => points.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);

/** Pol isitiladigan xona. Yo'lakdan quvurlarning o'zi o'tadi, zina va omborga kerak emas. */
export const warmable = (room) => !['stairs', 'closet', 'corridor', 'boiler'].includes(room.type);
export const isWarm = (design, room) => warmable(room) && design.rooms[room.id].warm !== false;

const local = (room, side) => (side === 'n' || side === 's'
  ? { lo: room.x, width: room.w, depth: room.d, at: (t, u) => [t, side === 'n' ? room.y + u : room.y + room.d - u] }
  : { lo: room.y, width: room.d, depth: room.w, at: (t, u) => [side === 'w' ? room.x + u : room.x + room.w - u, t] });

/** Qatorlar eshik devoridan ichkariga borib keladi. Natija: konturlar [{rows, points}]. */
function serpentine(room, side, step, cap) {
  const { lo, width, depth, at } = local(room, side);
  const [u0, u1] = [EDGE, depth - EDGE];
  const total = Math.floor((width - 2 * EDGE) / step + 1e-6) + 1;
  const pairs = Math.floor(total / 2);
  if (pairs < 1 || u1 - u0 < step * 2) return [];
  const n = Math.min(pairs, Math.max(1, Math.ceil((pairs * 2 * (u1 - u0)) / cap)));
  const first = lo + (width - (pairs * 2 - 1) * step) / 2;
  const r = step / 2;
  const out = [];
  let row = 0;
  for (let k = 0; k < n; k++) {
    const rows = 2 * (Math.floor(pairs / n) + (k < pairs % n ? 1 : 0));
    const points = [];
    for (let i = 0; i < rows; i++, row++) {
      const t = first + row * step;
      const down = i % 2 === 0;
      const [a, b] = [i === 0 ? u0 : u0 + r, i === rows - 1 ? u0 : u0 + r];
      points.push(at(t, down ? a : u1 - r), at(t, down ? u1 - r : b));
      if (i === rows - 1) break;
      for (let e = 1; e < 6; e++) { // burilish yumaloq: quvur sinmaydi
        const g = (Math.PI * e) / 6;
        points.push(at(t + r - r * Math.cos(g), down ? u1 - r + r * Math.sin(g) : u0 + r - r * Math.sin(g)));
      }
    }
    out.push({ rows, points });
  }
  return out;
}

const doorSide = (plan, floor, o, room) => Object.keys(SIDES).find((side) => openingsOn([o], floor, plan.house, room, side).length);
const along = (o) => (o.dir === 'h' ? o.x : o.y);

/** Har qavat: {collector, loops: [{room, rows, points, length}], mats: [{room, rows, points, area}], length}. */
export function heating(plan, design) {
  const { heat, heatStep } = design.house;
  return plan.floors.map((f, floor) => {
    const out = { collector: null, loops: [], mats: [], length: 0 };
    if (heat !== 'suvli' && heat !== 'elektr') return out;
    const doors = design.openings.filter((o) => o.floor === floor && o.kind === 'door' && o.a !== 'outside' && o.b !== 'outside');
    const byId = new Map(f.rooms.map((r) => [r.id, r]));
    const hub = f.rooms.find((r) => r.type === 'corridor');
    // Yo'lakdan har xonagacha qaysi eshiklar orqali boriladi
    const way = new Map([[hub.id, []]]);
    for (const id of way.keys()) {
      for (const o of doors) {
        const next = o.a === id ? o.b : o.b === id ? o.a : null;
        if (next && !way.has(next) && byId.get(next)?.type !== 'stairs') way.set(next, [...way.get(id), { o, from: id, to: next }]);
      }
    }
    const warm = f.rooms.filter((r) => isWarm(design, r) && way.get(r.id)?.length);
    const entry = (r) => way.get(r.id).at(-1).o;
    if (heat === 'elektr') {
      for (const room of warm) {
        const [mat] = serpentine(room, doorSide(plan, floor, entry(room), room), 0.12, Infinity);
        if (mat) out.mats.push({ room: room.id, rows: mat.rows, points: mat.points, length: length(mat.points), area: (room.w - 2 * EDGE) * (room.d - 2 * EDGE), door: entry(room) });
      }
      return out;
    }
    const jobs = warm.flatMap((room) => serpentine(room, doorSide(plan, floor, entry(room), room), heatStep / 100, MAX_LOOP).map((loop) => ({ room, ...loop })));
    if (!jobs.length) return out;

    // Kollektor yo'lak devorida: eshiklarga eng yaqin bo'sh joyda
    const base = ring(hub, 0.03);
    const stops = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, hub, side).map((o) => ({ s: base.s(side, along(o)), half: o.width / 2 })));
    const gap = (a, b) => Math.min(Math.abs(a - b), base.length - Math.abs(a - b));
    const wants = jobs.map(({ room }) => {
      const { o } = way.get(room.id)[0];
      return base.s(doorSide(plan, floor, o, hub), along(o));
    });
    let best = null;
    for (let s = 0; s < base.length; s += 0.1) {
      const tight = stops.some((d) => gap(d.s, s) < d.half + 0.45) || base.corners.some((c) => gap(c, s) < 0.45);
      const cost = wants.reduce((sum, w) => sum + gap(w, s), 0) + (tight ? 1000 : 0);
      if (!best || cost < best.cost) best = { s, cost };
    }
    const [cx, cy] = base.at(best.s);
    const side = ['n', 'e', 's', 'w'].find((_, i) => best.s <= base.corners[i + 1]);
    out.collector = { x: cx, y: cy, side, room: hub.id, ports: jobs.length };

    /** Kollektordan xona eshigigacha, `lane` - yonma-yon yotgan quvurlar tartibi. */
    const trunk = (room, lane) => {
      const off = 0.04 + lane * 0.022;
      const points = [];
      const legs = way.get(room.id);
      let at = null;
      legs.forEach(({ o, from, to }, i) => {
        const [here, next] = [byId.get(from), byId.get(to)];
        const r = ring(here, Math.min(off, Math.min(here.w, here.d) / 2 - 0.1));
        const start = i ? r.s(at.side, at.t) : best.s;
        const t = along(o) + Math.max(-o.width / 2 + 0.06, Math.min(o.width / 2 - 0.06, (lane - jobs.length + 0.5) * 0.024));
        const end = r.s(doorSide(plan, floor, o, here), t);
        points.push(...[1, -1].map((dir) => r.path(start, end, dir)).sort((a, b) => a.length - b.length)[0].points);
        at = { side: doorSide(plan, floor, o, next), t };
      });
      const { at: put } = local(room, at.side);
      return { points, enter: (t) => [put(at.t, 0.03 + lane % 6 * 0.022), put(t, 0.03 + lane % 6 * 0.022)] };
    };
    jobs.forEach(({ room, rows, points }, i) => {
      const s = SIDES[doorSide(plan, floor, entry(room), room)].dir === 'h' ? 0 : 1;
      const [go, back] = [trunk(room, 2 * i), trunk(room, 2 * i + 1)];
      const line = [...go.points, ...go.enter(points[0][s]), ...points, ...back.enter(points.at(-1)[s]).reverse(), ...back.points.reverse()]
        .filter((p, j, all) => !j || Math.hypot(p[0] - all[j - 1][0], p[1] - all[j - 1][1]) > 1e-4);
      out.loops.push({ room: room.id, rows, points: line, inner: length(points), length: length(line) });
    });
    out.length = out.loops.reduce((sum, l) => sum + l.length, 0);
    return out;
  });
}

/** Xonama-xona jadval: necha qator, necha kontur, necha metr. */
export function heatTable(plan, design) {
  return heating(plan, design).flatMap((n, floor) => plan.floors[floor].rooms.flatMap((room) => {
    const mine = [...n.loops, ...n.mats].filter((l) => l.room === room.id);
    return mine.length ? [{ floor, room, rows: mine.reduce((s, l) => s + l.rows, 0), loops: mine.length, length: mine.reduce((s, l) => s + l.length, 0) }] : [];
  }));
}
