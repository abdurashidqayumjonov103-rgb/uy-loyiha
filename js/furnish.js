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
  boiler(space) {
    space.wall('polKotyol', { prefer: 'corner' });
    space.wall('bak', { prefer: 'corner' });
    space.wall('nasosStansiya', { prefer: 'corner' });
  },
  laundry(space) {
    if (!space.wall('kirTumba')) space.wall('tulipRakovina');
    if (!space.wall('kirKolonna', { prefer: 'corner' })) space.wall('kirMashina', { prefer: 'corner' });
    space.wall('dazmol', { prefer: 'corner' });
  },
  extra: (space, room) => (BY_USE[room.use] ?? BY_USE.kabinet)(space, room),
};

/** Qo'shimcha xona vazifasiga qarab jihozlanadi. */
const BY_USE = {
  kabinet(space, room) {
    space.wall('ishStoli');
    space.wall('kitobJavon', { prefer: 'corner' });
    space.wall('divan');
    space.wall('gul', { prefer: 'corner' });
    hang(space, room, null, 'osmaChiroq');
  },
  bolalar(space, room) {
    space.wall('ikkiQavat', { prefer: 'corner' });
    space.wall('oyinJavon');
    space.wall('ishStoli', { prefer: 'corner' });
    space.wall('chodir', { prefer: 'corner' });
    if (room.w * room.d > 11) space.middle('bolaStoli');
    space.put('kichikGilam', room.x + room.w / 2, room.y + room.d / 2, 0);
    hang(space, room, null, 'osmaChiroq');
  },
  mehmon: (space, room) => bedroom(space, room),
  kiyim(space, room) {
    if (!space.wall('kupeShkaf')) space.wall('shkaf');
    space.wall('shkaf', { prefer: 'corner' });
    space.wall('ledTryumo');
    space.wall('poyabzal', { prefer: 'corner' });
    space.middle('puf');
    hang(space, room, null, 'osmaChiroq');
  },
  sport(space, room) {
    space.wall('yugurish', { prefer: 'corner' });
    space.wall('shved', { prefer: 'corner' });
    if (!space.middle('trenajyor')) space.wall('trenajyor');
    hang(space, room, null, 'ventilyator');
  },
  namoz(space, room) {
    space.wall('kitobJavon', { prefer: 'corner' });
    // Joynamozlar yonma-yon
    const n = Math.min(3, Math.floor((room.w - 0.6) / 0.95));
    for (let i = 0; i < n; i++) space.put('joynamoz', room.x + room.w / 2 + (i - (n - 1) / 2) * 0.95, room.y + room.d / 2, 0);
    hang(space, room, null, 'halqaLyustra');
  },
  kino(space, room) {
    const sofa = space.wall('burchakDivan') ?? space.wall('divan');
    if (sofa) space.wall('tvReyka', { sides: [OPPOSITE[sofa.side]], at: sofa.t }) ?? space.wall('tvTumba');
    space.wall('kreslo', { prefer: 'corner' });
    hang(space, room, null, 'liniyaChiroq');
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
  if (room.type === 'living' || room.type === 'bedroom' || ['mehmon', 'kino'].includes(room.use)) {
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

/** Devorga osiladigan jihozlar: bularni design.js bo'sh joy topib osadi. */
export const HUNG = {
  bathroom: ['sochiqQuritgich', 'sorgich', 'hammomTokcha'],
  boiler: ['kollektor', 'kengaytmaBak', 'suvFilter', 'gazDatchik', 'sorgich'],
  laundry: ['sorgich'],
};

export { yardPaths, furnishYard, clampToYard, GARDENS } from './garden.js';
