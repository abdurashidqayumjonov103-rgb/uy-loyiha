// Xona, devor va buyumlar bilan ishlaydigan hisoblar. Koordinatalar uy burchagidan, metrda.
import { ITEMS } from './catalog.js';

export const WALL_H = 2.8;
export const STOREY = 3.05;
const EPS = 1e-6;
const GAP = 0.1; // romlar va eshiklar orasidagi eng kichik devor

/** Buyum yerda egallaydigan to'rtburchak. rot: 0, 90, 180, 270. */
export function footprint({ type, x, y, rot }) {
  const { w, d } = ITEMS[type];
  const turned = rot === 90 || rot === 270;
  const [fw, fd] = turned ? [d, w] : [w, d];
  return { x: x - fw / 2, y: y - fd / 2, w: fw, d: fd };
}

export const overlaps = (a, b, gap = 0) => a.x < b.x + b.w + gap - EPS && b.x < a.x + a.w + gap - EPS
  && a.y < b.y + b.d + gap - EPS && b.y < a.y + a.d + gap - EPS;

export const inside = (r, zone) => r.x >= zone.x - EPS && r.y >= zone.y - EPS
  && r.x + r.w <= zone.x + zone.w + EPS && r.y + r.d <= zone.y + zone.d + EPS;

export const roomAt = (floor, x, y) => floor.rooms
  .find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.d);

export const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

/** Markazni shunday suradi, buyum xonadan chiqmaydi. Devorga yaqin bo'lsa, taqaladi. */
export function clampToRoom(item, room, snap = 0) {
  const f = footprint(item);
  const lim = (v, half, lo, hi) => {
    const p = clamp(v, lo + half, hi - half);
    if (p - half - lo < snap) return lo + half;
    if (hi - p - half < snap) return hi - half;
    return p;
  };
  return {
    x: lim(item.x, f.w / 2, room.x, room.x + room.w),
    y: lim(item.y, f.d / 2, room.y, room.y + room.d),
  };
}

/** Devor tomonlari. rot: devorga orqasi bilan turgan buyumning burilishi. */
export const SIDES = {
  n: { rot: 0, dir: 'h' },
  w: { rot: 90, dir: 'v' },
  s: { rot: 180, dir: 'h' },
  e: { rot: 270, dir: 'v' },
};

export const sideSpan = (room, side) => (SIDES[side].dir === 'h'
  ? [room.x, room.x + room.w]
  : [room.y, room.y + room.d]);

/** Devor yuzasidan `off` ichkaridagi nuqta. */
export function wallPoint(room, side, t, off) {
  if (side === 'n') return { x: t, y: room.y + off };
  if (side === 's') return { x: t, y: room.y + room.d - off };
  if (side === 'w') return { x: room.x + off, y: t };
  return { x: room.x + room.w - off, y: t };
}

/** Shu devor tashqarimi, qalinligi va o'rtasi. */
export function wallInfo(house, room, side) {
  const outer = {
    n: room.y < 0.45, w: room.x < 0.45,
    s: room.y + room.d > house.d - 0.45, e: room.x + room.w > house.w - 0.45,
  }[side];
  const thick = outer ? 0.4 : 0.2;
  const p = wallPoint(room, side, 0, -thick / 2);
  return { outer, thick, cross: SIDES[side].dir === 'h' ? p.y : p.x };
}

/** Xonaning shu devoridagi rom va eshiklar. */
export function openingsOn(openings, floorIndex, house, room, side) {
  const { dir } = SIDES[side];
  const { cross } = wallInfo(house, room, side);
  const [lo, hi] = sideSpan(room, side);
  return openings.filter((o) => {
    if (o.floor !== floorIndex || o.dir !== dir) return false;
    const [t, c] = dir === 'h' ? [o.x, o.y] : [o.y, o.x];
    return Math.abs(c - cross) < 0.15 && t + o.width / 2 > lo + EPS && t - o.width / 2 < hi - EPS;
  });
}

/**
 * Rom yoki eshik uchun devordan `t` ga eng yaqin bo'sh joyni topadi.
 * Topilmasa null. Rom faqat tashqi devorga, eshik xonalar orasiga qo'yiladi.
 */
export function fitOpening(plan, openings, { type, floor, room, side, t, ignore = null }) {
  const def = ITEMS[type];
  const { house } = plan;
  const { rooms } = plan.floors[floor];
  const info = wallInfo(house, room, side);
  const { dir } = SIDES[side];
  if (def.place === 'window' && !info.outer) return null;
  if (def.place === 'door' && info.outer && floor > 0) return null;

  const half = def.w / 2;
  const [lo, hi] = sideSpan(room, side);
  const min = lo + half + GAP;
  const max = hi - half - GAP;
  if (min > max + EPS) return null;
  const taken = openings.filter((o) => o.id !== ignore && o.floor === floor && o.dir === dir
    && Math.abs((dir === 'h' ? o.y : o.x) - info.cross) < 0.15);

  const start = clamp(t, min, max);
  const tries = [start];
  for (let k = 0.05; k <= max - min + EPS; k += 0.05) tries.push(start - k, start + k);
  for (const at of tries) {
    if (at < min - EPS || at > max + EPS) continue;
    const free = taken.every((o) => Math.abs((dir === 'h' ? o.x : o.y) - at) >= half + o.width / 2 + GAP - EPS);
    if (!free) continue;
    let other = 'outside';
    if (def.place === 'door' && !info.outer) {
      const beyond = wallPoint(room, side, at, -info.thick - 0.05);
      const next = roomAt({ rooms }, beyond.x, beyond.y);
      if (!next || next.type === 'stairs' || room.type === 'stairs') continue;
      const [a, b] = dir === 'h' ? [next.x, next.x + next.w] : [next.y, next.y + next.d];
      if (at - half < a + GAP - EPS || at + half > b - GAP + EPS) continue;
      other = next.id;
    }
    return {
      kind: def.place, type, floor, dir, width: def.w, sill: def.z, height: def.h, thick: info.thick,
      ...(dir === 'h' ? { x: at, y: info.cross } : { x: info.cross, y: at }),
      a: other, b: room.id,
    };
  }
  return null;
}

/** Eshik ochiladigan bo'sh joylar, mebel bu yerga qo'yilmaydi. */
export function doorZones(openings, floorIndex, room, house) {
  const zones = [];
  for (const side of Object.keys(SIDES)) {
    for (const o of openingsOn(openings, floorIndex, house, room, side)) {
      if (o.kind !== 'door') continue;
      const t = o.dir === 'h' ? o.x : o.y;
      const p = wallPoint(room, side, t, 0.45);
      const [w, d] = o.dir === 'h' ? [o.width, 0.9] : [0.9, o.width];
      zones.push({ x: p.x - w / 2, y: p.y - d / 2, w, d });
    }
  }
  return zones;
}
