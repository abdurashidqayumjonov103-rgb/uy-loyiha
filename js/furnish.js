// Xonalarga mebel va hovliga daraxtlarni o'zi joylaydi.
import { ITEMS } from './catalog.js';
import {
  SIDES, sideSpan, wallPoint, footprint, overlaps, inside, openingsOn, doorZones, clamp,
} from './geometry.js';

const NEAR = 0.04;

/** Bitta xonada bo'sh joy qidiradigan yordamchi. */
export function roomSpace(plan, openings, floorIndex, room, items = []) {
  const { house } = plan;
  const zones = doorZones(openings, floorIndex, room, house);
  const taken = items
    .filter((i) => i.floor === floorIndex && ITEMS[i.type].place === 'floor')
    .map(footprint)
    .filter((f) => overlaps(f, room));
  const placed = [];

  const free = (f) => inside(f, room) && !taken.some((o) => overlaps(f, o, -NEAR)) && !zones.some((z) => overlaps(f, z));
  const put = (type, x, y, rot, extra = {}) => {
    const item = { type, floor: floorIndex, x, y, rot, ...extra };
    if (ITEMS[type].place === 'floor') taken.push(footprint(item));
    placed.push(item);
    return item;
  };

  /** Devorga orqasi bilan turadigan eng yaxshi joy. */
  function alongWall(type, { zone = room, prefer = 'mid', sides = Object.keys(SIDES), at = null, hint = null } = {}) {
    const def = ITEMS[type];
    let best = null;
    for (const side of sides) {
      const [lo, hi] = sideSpan(zone, side);
      const holes = openingsOn(openings, floorIndex, house, room, side);
      const doors = holes.filter((o) => o.kind === 'door').length;
      const steps = Math.floor((hi - lo - def.w) / 0.1 + 1e-6);
      const ts = Array.from({ length: Math.max(0, steps + 1) }, (_, i) => lo + def.w / 2 + i * 0.1);
      if (hi - lo >= def.w) ts.push(hi - def.w / 2, (lo + hi) / 2);
      for (const t of ts) {
        const { x, y } = wallPoint(room, side, t, def.d / 2);
        const f = footprint({ type, x, y, rot: SIDES[side].rot });
        if (!inside(f, zone) || !free(f)) continue;
        // Baland mebel romni to'smaydi.
        const blocks = def.h > 0.95 && holes.some((o) => o.kind === 'window'
          && Math.abs((o.dir === 'h' ? o.x : o.y) - t) < (o.width + def.w) / 2);
        if (blocks) continue;
        const mid = (lo + hi) / 2;
        let score = prefer === 'corner' ? (hi - lo) / 2 - Math.abs(t - mid) - def.w / 2 : Math.abs(t - mid);
        if (at !== null) score = Math.abs(t - at);
        if (hint) score = Math.hypot(x - hint.x, y - hint.y);
        else score += doors * 0.6;
        if (!best || score < best.score - 1e-9) best = { score, x, y, side, t };
      }
    }
    return best;
  }

  return {
    placed,
    put,
    free,
    alongWall,
    wall(type, options) {
      const spot = alongWall(type, options);
      return spot && { ...put(type, spot.x, spot.y, SIDES[spot.side].rot), side: spot.side, t: spot.t };
    },
    /** Zona o'rtasiga eng yaqin bo'sh joy. */
    middle(type, zone = room, rots = [0, 90]) {
      const cx = zone.x + zone.w / 2;
      const cy = zone.y + zone.d / 2;
      let best = null;
      for (const rot of rots) {
        for (let dx = -10; dx <= 10; dx++) {
          for (let dy = -10; dy <= 10; dy++) {
            const x = cx + dx * 0.15;
            const y = cy + dy * 0.15;
            const f = footprint({ type, x, y, rot });
            const score = Math.hypot(dx, dy) + (rot === rots[0] ? 0 : 0.1);
            if ((!best || score < best.score) && inside(f, zone) && free(f)) best = { score, x, y, rot };
          }
        }
      }
      return best && put(type, best.x, best.y, best.rot);
    },
    at(type, x, y, rot) {
      return free(footprint({ type, x, y, rot })) ? put(type, x, y, rot) : null;
    },
  };
}

const OPPOSITE = { n: 's', s: 'n', w: 'e', e: 'w' };

function living(space, room) {
  const long = room.w >= room.d ? 'w' : 'd';
  const size = room[long];
  const axis = long === 'w' ? 'x' : 'y';
  // Katta xona ikkiga bo'linadi: dam olish va ovqatlanish joyi.
  const split = size > 6.2;
  const share = split ? 0.56 : 1;
  const rest = { ...room, [long]: size * share };
  const dining = { ...room, [axis]: room[axis] + size * share, [long]: size * (1 - share) };

  const sofaSides = long === 'w' ? ['n', 's'] : ['w', 'e'];
  const sofa = space.wall('divan', { zone: rest, sides: sofaSides }) ?? space.wall('divan', { zone: rest });
  if (sofa) {
    const tvSide = OPPOSITE[sofa.side];
    if (!space.wall('tvTumba', { zone: rest, sides: [tvSide], at: sofa.t })) space.wall('tvTumba', { zone: rest, prefer: 'corner' });
    const front = wallPoint(room, sofa.side, sofa.t, 1.75);
    space.at('jurnalStoli', front.x, front.y, sofa.rot);
    const rug = wallPoint(room, sofa.side, sofa.t, 1.6);
    space.put('gilam', rug.x, rug.y, sofa.rot);
  }
  if (split) space.middle('ovqatStoli', dining);
  space.wall('kreslo', { zone: rest, prefer: 'corner' });
  space.wall('gul', { prefer: 'corner' });
  hang(space, room, sofa);
}

/** Shiftga chiroq, divan yoki kravat tepasiga rasm. */
function hang(space, room, below, lamp = 'lyustra') {
  space.put(lamp, room.x + room.w / 2, room.y + room.d / 2, 0);
  if (below) space.picture?.(below);
}

function bedroom(space, room) {
  const bed = space.wall(room.w * room.d < 10 ? 'birKravat' : 'kravat');
  if (bed) {
    const def = ITEMS[bed.type];
    for (const s of [-1, 1]) {
      const { x, y } = wallPoint(room, bed.side, bed.t + s * (def.w / 2 + 0.27), ITEMS.tumba.d / 2);
      space.at('tumba', x, y, bed.rot);
    }
    const p = wallPoint(room, bed.side, bed.t, 1.9);
    space.put('gilam', p.x, p.y, bed.rot);
  }
  space.wall('shkaf', { prefer: 'corner' });
  if (room.w * room.d > 13) space.wall('tryumo');
  if (room.w * room.d > 20) space.wall('ishStoli', { prefer: 'corner' });
  hang(space, room, bed, 'osmaChiroq');
}

const RULES = {
  living,
  bedroom,
  kitchen(space, room) {
    space.wall('garnitur', { prefer: 'corner' });
    space.wall('muzlatgich', { prefer: 'corner' });
    if (room.w * room.d > 9) space.middle('kichikStol');
  },
  bathroom(space) {
    if (!space.wall('vanna', { prefer: 'corner' })) space.wall('dush', { prefer: 'corner' });
    space.wall('unitaz', { prefer: 'corner' });
    space.wall('rakovina', { prefer: 'corner' });
    space.wall('kirMashina', { prefer: 'corner' });
  },
  closet(space) {
    if (!space.wall('shkaf', { prefer: 'corner' })) space.wall('kitobJavon', { prefer: 'corner' });
  },
  hall(space) {
    space.wall('poyabzal', { prefer: 'corner' });
  },
  extra(space) {
    space.wall('ishStoli');
    space.wall('kitobJavon', { prefer: 'corner' });
    space.wall('divan');
    space.wall('gul', { prefer: 'corner' });
  },
};

export function furnishRoom(plan, openings, floorIndex, room) {
  const rule = RULES[room.type];
  if (!rule) return [];
  const space = roomSpace(plan, openings, floorIndex, room);
  const windows = Object.keys(SIDES).flatMap((side) => openingsOn(openings, floorIndex, plan.house, room, side)
    .filter((o) => o.kind === 'window').map((o) => ({ side, t: o.dir === 'h' ? o.x : o.y })));
  space.picture = ({ side, t }) => {
    if (windows.some((w) => w.side === side && Math.abs(w.t - t) < 1.7)) return;
    const { x, y } = wallPoint(room, side, t, ITEMS.rasm.d / 2 + 0.01);
    space.put('rasm', x, y, SIDES[side].rot);
  };
  rule(space, room);
  if (room.type === 'living' || room.type === 'bedroom') {
    const half = ITEMS.parda.w / 2;
    const used = [];
    for (const { side, t } of windows) {
      const [lo, hi] = sideSpan(room, side);
      const door = openingsOn(openings, floorIndex, plan.house, room, side).some((o) => o.kind === 'door' && Math.abs((o.dir === 'h' ? o.x : o.y) - t) < half + 0.6);
      if (door || t - half < lo || t + half > hi || used.some((u) => u.side === side && Math.abs(u.t - t) < 2 * half)) continue;
      used.push({ side, t });
      const { x, y } = wallPoint(room, side, t, ITEMS.parda.d / 2 + 0.01);
      space.put('parda', x, y, SIDES[side].rot);
    }
  }
  // Gilam xonaga sig'sin.
  return space.placed.filter((item) => {
    if (ITEMS[item.type].place !== 'flat') return true;
    if (!inside(footprint(item), room)) item.type = 'kichikGilam';
    return inside(footprint(item), room);
  });
}

// ---------- Hovli ----------

/**
 * Darvozalar, yo'laklar va mashina joyi. Koordinatalar uy burchagidan.
 * gates: ko'cha devoridagi [x0, x1] ochiq joylar.
 */
export function yardPaths(plan, { lotW, lotD }) {
  const { house } = plan;
  const entry = plan.floors[0].doors.find((d) => d.a === 'outside');
  const streetY = lotD - house.y;
  const left = house.x;
  const right = lotW - house.x - house.w;

  if (entry.dir === 'v') {
    const west = entry.x < house.w / 2;
    const room = west ? left : right;
    // Yon hovli keng bo'lsa, yo'lakdan mashina ham o'tadi va eshikdan nariroqda turadi.
    const drive = room >= 3.2;
    const w = drive ? 2.5 : Math.min(1.5, room);
    const off = Math.min(room - w, 0.6);
    const x = west ? -off - w : house.w + off;
    const top = entry.y - 0.75;
    const paths = [{ x, y: top, w, d: streetY - top }];
    if (off > 0.05) paths.push({ x: west ? -off : house.w, y: top, w: off, d: 1.5 });
    const inset = Math.max(0, 0.7 - w / 2);
    return {
      paths,
      gates: [[x + inset, x + w - inset]],
      car: drive ? { x: x + w / 2, y: top - 2.4 } : null,
    };
  }

  const w = 1.5;
  const paths = [{ x: entry.x - w / 2, y: house.d, w, d: streetY - house.d }];
  const gates = [[entry.x - 0.65, entry.x + 0.65]];
  const front = streetY - house.d;
  const lanes = [];
  if (left >= 3) lanes.push(-left / 2 - 0.25);
  if (right >= 3) lanes.push(house.w + right / 2 + 0.25);
  if (front >= 6.2) lanes.push(entry.x + 3.2, entry.x - 3.2);
  const lane = lanes.find((x) => x - 1.4 > -house.x && x + 1.4 < lotW - house.x);
  if (lane === undefined) return { paths, gates, car: null };
  paths.push({ x: lane - 1.25, y: streetY - 1, w: 2.5, d: 1 });
  gates.push([lane - 1.25, lane + 1.25]);
  return { paths, gates, car: { x: lane, y: streetY - 3.4 } };
}

export function furnishYard(plan, input) {
  const { house } = plan;
  const { paths, car } = yardPaths(plan, input);
  const lot = { x: -house.x + 0.3, y: -house.y + 0.3, w: input.lotW - 0.6, d: input.lotD - 0.6 };
  const blocked = [
    { x: -0.5, y: -0.5, w: house.w + 1, d: house.d + 1 },
    ...paths,
  ];
  const items = [];
  const tryPut = (type, x, y, rot = 0) => {
    const item = { type, floor: -1, x, y, rot };
    const f = footprint(item);
    if (!inside(f, lot) || blocked.some((b) => overlaps(f, b, 0.15))) return false;
    blocked.push(f);
    items.push(item);
    return true;
  };
  /** Hovli bo'ylab birinchi bo'sh joyga. order: burchakdan boshlash tartibi. */
  const search = (type, fromStreet, rot = 0) => {
    const f = footprint({ type, x: 0, y: 0, rot });
    for (let j = 0; j <= (lot.d - f.d) / 0.5; j++) {
      const y = fromStreet ? lot.y + lot.d - f.d / 2 - j * 0.5 : lot.y + f.d / 2 + j * 0.5;
      for (let x = lot.x + f.w / 2; x <= lot.x + lot.w - f.w / 2 + 1e-6; x += 0.5) {
        if (tryPut(type, x, y, rot)) return true;
      }
    }
    return false;
  };

  if (car) tryPut('mashina', car.x, car.y);
  search('ishkom', false);
  search('sori', false);
  // Daraxtlar yer chegarasi bo'ylab.
  let count = 0;
  for (let x = lot.x + 1.3; x < lot.x + lot.w && count < 6; x += 3.4) {
    if (tryPut(['daraxt', 'keksaDaraxt', 'archa'][count % 3], x, lot.y + 1.35)) count++;
  }
  for (let y = lot.y + 1.3; y < lot.y + lot.d && count < 12; y += 3.4) {
    for (const x of [lot.x + 1.35, lot.x + lot.w - 1.35]) {
      if (tryPut(['daraxt', 'archa', 'keksaDaraxt'][count % 3], x, y)) count++;
    }
  }
  for (let k = 0; k < 3; k++) search('gulzor', true);
  for (let k = 0; k < 3; k++) search('buta', true);
  return items;
}

/** Hovlida buyum uy ichiga kirmaydi va yerdan chiqmaydi. */
export function clampToYard(item, plan, { lotW, lotD }) {
  const { house } = plan;
  const f = footprint(item);
  const x = clamp(item.x, -house.x + f.w / 2, lotW - house.x - f.w / 2);
  const y = clamp(item.y, -house.y + f.d / 2, lotD - house.y - f.d / 2);
  const moved = footprint({ ...item, x, y });
  return overlaps(moved, { x: 0, y: 0, w: house.w, d: house.d }) ? null : { x, y };
}
