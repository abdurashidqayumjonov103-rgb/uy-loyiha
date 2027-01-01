// Tanlangan dizayn: buyumlar, romlar, ranglar. Saqlash va qayta o'qish ham shu yerda.
import {
  ITEMS, FLOORS, FACADES, ROOFS, ROOF_KINDS, STAIRS, STEPS, RAILS, RUNNERS, TILES, FINISHES, GROUTS, SURFACES, TAPS, PATHS, LAWNS, alternatives, isPlumbing, RADIATORS, SIZES,
} from './catalog.js';
import {
  clampToRoom, roomAt, fitOpening, SIDES, wallPoint, sideSpan, openingsOn, footprint, overlaps,
} from './geometry.js';
import { furnishRoom, furnishYard, roomSpace, clampToYard, HUNG, GARDENS } from './furnish.js';
import { USES } from './layout.js';

import { PLANTS, WORKS } from './works.js';
import { WALLS, WALL_KIND } from './blocks.js';
import { STYLES, styleTone } from './styles.js';
import { HEATS, HEAT_STEPS, HEAT } from './heating.js';

const DONE = WORKS.length; // hamma bosqich bitgan
const KEY = 'uy-loyiha/v1';
const MAX_SAVED = 12;

const ROOM_STYLE = {
  living: { wall: '#a8927a', floor: 'eman' },
  kitchen: { wall: '#7f8a76', floor: 'granitKafel', floorTone: 'moka' },
  bedroom: { wall: '#6b7680', floor: 'yongoqPol' },
  bathroom: { wall: '#8fa3a0', floor: 'granitKafel' },
  extra: { wall: '#8d7f6f', floor: 'parket' },
  corridor: { wall: '#b5a48c', floor: 'eman' },
  hall: { wall: '#b5a48c', floor: 'granitKafel' },
  boiler: { wall: '#a9aca8', floor: 'granitKafel' },
  laundry: { wall: '#7f9690', floor: 'granitKafel', floorTone: 'kulrang' },
};
const FINISH = { tile: 'marmarOq', tone: 'kulrang', floorTone: 'grafit', grout: 'mos', surface: 'asl', finish: 'boyoq' };
const PLAIN = { wall: '#b5a48c', floor: 'eman' };
const HOUSE = { facade: 'suvoq', facadeColor: FACADES.suvoq.color, roof: 'shatyor', roofKind: 'profnastil', roofColor: '#5a2f24', frame: '#4a3222', door: '#5a3a24', tap: 'xrom', wallKind: WALL_KIND, path: 'tosh', lawn: 'rulon', ...HEAT };
const LOOK = 3; // 2: ranglar to'qlashtirilgan, 3: hovli bosqichi qo'shilgan nashr

// Oldingi nashrdagi och ranglar: odam o'zi tanlamagan bo'lsa, yangisiga almashadi.
const PALE = {
  wall: {'living': '#e6dfd0', 'kitchen': '#dfe0d6', 'bedroom': '#d3d8dc', 'bathroom': '#cfd8d8', 'extra': '#ddd6cb', 'corridor': '#f7f4ec', 'hall': '#f7f4ec'},
  house: { facadeColor: '#e2d8c4', roofColor: '#7a4030', frame: '#ffffff', door: '#86684c' },
  item: {
    divan: '#c9c4b8', burchakDivan: '#8d8778', kreslo: '#c9c4b8', stenka: '#a98a66', kitobJavon: '#8a6a49', ovqatStoli: '#8d6844', bukleDivan: '#e2dccf', modulDivan: '#a79f92', kravat: '#7d8a99', birKravat: '#7f927f', shkaf: '#c2ad90', tryumo: '#b0906a', ishStoli: '#a07a52', karetkaKravat: '#8a7f78', bukleKravat: '#ded6c8', kupeShkaf: '#a98a66', garnitur: '#d5d8d3', orolcha: '#4d5a53', kichikStol: '#a37b52', mattGarnitur: '#3c4440', neoGarnitur: '#efebe0', parda: '#b8ab97', javon: '#9a6b42', poyabzal: '#a07a52', rakovina: '#8a6a49', osmaRakovina: '#8a6a49', vitrina: '#efece4', neoKomod: '#efece4', muzlatgich: '#b4b8bb', tvReyka: '#9a7750', reykaPanel: '#9a7750', oqGilam: '#e6e0d3', belanchak: '#b9b09c', rotang: '#e3dccb',
  },
};
const MOVED = { metroYashil: ['metro', 'yashil'], marmarQora: ['marmarOq', 'qora'] };
function deepen(plan, raw) {
  if (raw.look >= 2) return;
  for (const r of plan.floors.flatMap((f) => f.rooms)) {
    const s = raw.rooms[r.id];
    const own = { ...FINISH, ...(ROOM_STYLE[r.type] ?? PLAIN) };
    if (s.wall === (PALE.wall[r.type] ?? '#f7f4ec')) s.wall = own.wall;
    if (r.type === 'bathroom' && (s.tile ?? 'koshin') === 'koshin') s.tile = own.tile;
    if (MOVED[s.tile]) [s.tile, s.tone] = MOVED[s.tile];
    if (s.floor === 'qoraMarmar') [s.floor, s.floorTone] = ['marmarKafel', 'qora'];
  }
  for (const [k, v] of Object.entries(PALE.house)) if (raw.house[k] === v) raw.house[k] = HOUSE[k];
  for (const i of raw.items) if (i.color === PALE.item[i.type]) i.color = ITEMS[i.type].color;
}

/** Rejadagi derazaga eng yaqin rom turi. */
const windowType = (w) => (w < 0.7 ? 'fortochka' : w < 1.15 ? 'rom1' : w < 1.7 ? 'rom2' : 'rom3');

export function baseOpenings(plan) {
  const list = [];
  plan.floors.forEach((f, floor) => {
    for (const d of f.doors) {
      list.push({
        kind: 'door', type: d.type ?? 'eshik', base: true, floor, x: d.x, y: d.y, dir: d.dir, width: d.width,
        sill: 0, height: d.type ? ITEMS[d.type].h : 2.1, thick: d.a === 'outside' ? 0.4 : 0.2, a: d.a, b: d.b,
      });
    }
    for (const w of f.windows) {
      const type = windowType(w.width);
      list.push({
        kind: 'window', type, floor, x: w.x, y: w.y, dir: w.dir, width: w.width,
        sill: ITEMS[type].z, height: ITEMS[type].h, thick: 0.4, a: 'outside', b: w.room,
      });
    }
  });
  return list.map((o, i) => ({ id: `o${i + 1}`, ...o }));
}

export function createDesign(plan, input) {
  const openings = baseOpenings(plan);
  const items = plan.floors.flatMap((f, i) => f.rooms.flatMap((r) => furnishRoom(plan, openings, i, r)));
  items.push(...furnishYard(plan, input, 'oila'));
  const rooms = {};
  for (const r of plan.floors.flatMap((f) => f.rooms)) rooms[r.id] = { ...FINISH, ...(ROOM_STYLE[r.type] ?? PLAIN) };
  const design = {
    next: items.length + openings.length + 1,
    items: items.map(({ type, floor, x, y, rot }, i) => ({ id: `i${i + 1}`, type, floor, x, y, rot, color: ITEMS[type].color })),
    openings,
    rooms,
    house: { ...HOUSE },
    stairs: { ...STAIRS },
    garden: 'oila',
    look: LOOK,
    built: DONE,
  };
  plan.floors.forEach((f, floor) => f.rooms.forEach((room) => hangAll(plan, input, design, floor, room)));
  return design;
}

/** Hammom, qozonxona va kirxona devoridagi jihozlar. */
function hangAll(plan, input, design, floor, room, only = () => true, had = new Set()) {
  return (HUNG[room.type] ?? []).filter((type) => only(type) && !had.has(type) && addItem(plan, input, design, type, { floor, room })).length;
}

/** Qo'shimcha xonalarning nomi odam tanlagan vazifaga moslanadi. */
export function syncUses(plan, design) {
  for (const room of plan.floors.flatMap((f) => f.rooms)) {
    if (room.type !== 'extra') continue;
    const use = design.rooms[room.id].use;
    Object.assign(room, use ? { use, name: USES[use].name } : room.base);
  }
}

/** Xona vazifasini almashtiradi. Mebel qo'yilgan bo'lsa, u ham yangilanadi. */
export function setUse(plan, input, design, roomId, use) {
  const floor = plan.floors.findIndex((f) => f.rooms.some((r) => r.id === roomId));
  const room = plan.floors[floor].rooms.find((r) => r.id === roomId);
  design.rooms[roomId].use = use;
  syncUses(plan, design);
  const mine = (i) => i.floor === floor && roomAt(plan.floors[floor], i.x, i.y) === room;
  if (!design.items.some(mine)) return true;
  design.items = design.items.filter((i) => !mine(i) || isPlumbing(i.type));
  autoFurnish(plan, input, design, roomId);
  return true;
}

/** Hovlini tayyor landshaft bilan qaytadan jihozlaydi. */
export function applyGarden(plan, input, design, kind) {
  design.garden = kind;
  design.items = design.items.filter((i) => i.floor >= 0);
  for (const { type, x, y, rot } of furnishYard(plan, input, kind)) {
    design.items.push({ id: newId(design, 'i'), type, floor: -1, x, y, rot, color: ITEMS[type].color });
  }
  return true;
}

/** Bitgan uyga xona qo'shilsa: ko'rinishi, ranglari va uslubi yangi rejaga o'tadi, mebel qaytadan joylashadi. */
export function moveDesign(plan, input, old) {
  const design = createDesign(plan, input);
  const { house, stairs, style, garden } = JSON.parse(JSON.stringify(old));
  Object.assign(design, { house, stairs });
  if (style) applyStyle(plan, input, design, style, false);
  for (const id of Object.keys(design.rooms)) if (old.rooms[id] && !id.startsWith('extra')) design.rooms[id] = { ...old.rooms[id] };
  if (garden) applyGarden(plan, input, design, garden);
  return checkDesign(plan, input, design);
}

/** Bo'sh yer: faqat reja va daraxtlar. Uyni odam o'zi bosqichma-bosqich quradi. */
export function scratchDesign(plan, input) {
  const design = createDesign(plan, input);
  design.items = design.items.filter((i) => PLANTS.includes(i.type));
  design.built = -1;
  return design;
}

/** Xonani tayyor jihozlaydi. Shu turdagi narsa bor bo'lsa yoki joy band bo'lsa, tegmaydi. only: (type) => bool */
export function autoFurnish(plan, input, design, roomId = null, only = () => true) {
  let added = 0;
  plan.floors.forEach((f, floor) => {
    for (const room of f.rooms) {
      if (roomId && room.id !== roomId) continue;
      const mine = () => design.items.filter((i) => i.floor === floor && roomAt(f, i.x, i.y) === room);
      const had = new Set(mine().flatMap((i) => [i.type, ...(ITEMS[i.type].place === 'wall' ? [] : alternatives(i.type))]));
      for (const n of furnishRoom(plan, design.openings, floor, room)) {
        if (!only(n.type) || had.has(n.type)) continue;
        if (ITEMS[n.type].place === 'floor' && mine().some((i) => ITEMS[i.type].place === 'floor' && overlaps(footprint(i), footprint(n)))) continue;
        design.items.push({ id: newId(design, 'i'), type: n.type, floor, x: n.x, y: n.y, rot: n.rot, color: ITEMS[n.type].color });
        added++;
      }
      added += hangAll(plan, input, design, floor, room, only, had);
    }
  });
  if (design.style) styleItems(plan, input, design);
  if (!roomId && !design.items.some((i) => i.floor < 0 && !PLANTS.includes(i.type))) {
    for (const n of furnishYard(plan, input, design.garden)) {
      if (PLANTS.includes(n.type) || !only(n.type) || design.items.some((i) => i.floor < 0 && overlaps(footprint(i), footprint(n)))) continue;
      design.items.push({ id: newId(design, 'i'), type: n.type, floor: -1, x: n.x, y: n.y, rot: n.rot, color: ITEMS[n.type].color });
      added++;
    }
  }
  return added;
}

/** Mebelni uslubga moslaydi. O'rniga qo'yiladigani sig'masa, eskisi qoladi. */
function styleItems(plan, input, design) {
  const { swap } = STYLES[design.style];
  for (const item of design.items) {
    if (item.floor < 0) continue;
    if (swap[item.type]) replaceItem(plan, input, design, item.id, swap[item.type]);
    const tone = !ITEMS[item.type].fixed && item.color === ITEMS[item.type].color && styleTone(design.style, item.type);
    if (tone && !['tulipRakovina'].includes(item.type)) item.color = tone;
  }
}

/** Butun uyni bitta uslubga o'tkazadi. outside: tom, fasad ham o'zgaradi. */
export function applyStyle(plan, input, design, id, outside = true) {
  const style = STYLES[id];
  for (const room of plan.floors.flatMap((f) => f.rooms)) {
    const { warm, use } = design.rooms[room.id];
    design.rooms[room.id] = { ...FINISH, ...(ROOM_STYLE[room.type] ?? PLAIN), ...(style.rooms[{ hall: 'corridor', boiler: 'kitchen', laundry: 'kitchen' }[room.type] ?? room.type] ?? style.rooms.dry), ...(warm === undefined ? {} : { warm }), ...(use ? { use } : {}) };
  }
  Object.assign(design.house, style.house, outside ? style.outside : {});
  Object.assign(design.stairs, style.stairs);
  // Oldingi uslubning rangi emas, buyumning o'z rangi ustiga qo'yiladi
  if (design.style) {
    const back = Object.fromEntries(Object.entries(STYLES[design.style].swap).reverse().map(([from, to]) => [to, from]));
    for (const item of design.items) {
      if (item.color === styleTone(design.style, item.type)) item.color = ITEMS[item.type].color;
      if (back[item.type]) replaceItem(plan, input, design, item.id, back[item.type]);
    }
  }
  design.style = id;
  styleItems(plan, input, design);
  return true;
}

const newId = (design, prefix) => `${prefix}n${design.next++}`;

/**
 * Buyum qo'shadi va uni qaytaradi, joy bo'lmasa null.
 * where: {floor, room, hint: {x, y}, side, t}
 */
export function addItem(plan, input, design, type, { floor, room, hint = null, side = null, t = 0 }) {
  const def = ITEMS[type];
  const push = (item) => {
    const full = { id: newId(design, 'i'), color: def.color, ...item };
    design.items.push(full);
    return full;
  };

  if (def.place === 'yard') {
    const taken = design.items.filter((i) => i.floor === -1).map(footprint);
    const { house } = plan;
    let best = null;
    for (const rot of [0, 90]) {
      for (let x = -house.x; x <= input.lotW - house.x; x += 0.5) {
        for (let y = -house.y; y <= input.lotD - house.y; y += 0.5) {
          const pos = clampToYard({ type, x, y, rot }, plan, input);
          if (!pos) continue;
          const f = footprint({ type, ...pos, rot });
          // Ko'chaga yaqin bo'sh joy afzal, chunki u yaxshi ko'rinadi.
          const score = (taken.some((o) => overlaps(f, o)) ? 1000 : 0) + Math.abs(input.lotD - house.y - pos.y) + rot / 100;
          if (!best || score < best.score) best = { score, ...pos, rot };
        }
      }
    }
    return best && push({ type, floor: -1, x: best.x, y: best.y, rot: best.rot });
  }

  if (def.place === 'window' || def.place === 'door') {
    const sides = side ? [side, ...Object.keys(SIDES).filter((s) => s !== side)] : Object.keys(SIDES);
    for (const s of sides) {
      const [lo, hi] = sideSpan(room, s);
      const found = fitOpening(plan, design.openings, { type, floor, room, side: s, t: s === side ? t : (lo + hi) / 2 });
      if (!found) continue;
      const opening = { id: newId(design, 'o'), ...found };
      design.openings.push(opening);
      return opening;
    }
    return null;
  }

  if (def.place === 'wall') {
    const sides = side ? [side, ...Object.keys(SIDES).filter((s) => s !== side)] : Object.keys(SIDES);
    for (const s of sides) {
      const spot = fitOnWall(plan, design, { type, floor, room, side: s, t: s === side ? t : null });
      if (spot) return push({ type, floor, ...spot });
    }
    return null;
  }

  const centre = { x: room.x + room.w / 2, y: room.y + room.d / 2 };
  if (def.place === 'floor') {
    const spot = roomSpace(plan, design.openings, floor, room, design.items).alongWall(type, { hint });
    if (spot) return push({ type, floor, x: spot.x, y: spot.y, rot: SIDES[spot.side].rot });
  }
  // Bo'sh devor qolmagan yoki gilam: o'rtaga qo'yiladi, keyin surib olinadi.
  const fits = [0, 90].find((rot) => {
    const f = footprint({ type, ...centre, rot });
    return f.w <= room.w && f.d <= room.d;
  });
  if (fits === undefined) return null;
  const pos = clampToRoom({ type, rot: fits, ...(def.place === 'flat' && hint ? hint : centre) }, room);
  return push({ type, floor, rot: fits, ...pos });
}

/** Devorga osiladigan buyum joyi: rom, eshik va boshqa buyumni to'smaydi. */
export function fitOnWall(plan, design, { type, floor, room, side, t, ignore = null }) {
  const def = ITEMS[type];
  const [lo, hi] = sideSpan(room, side);
  const min = lo + def.w / 2 + 0.02;
  const max = hi - def.w / 2 - 0.02;
  if (min > max) return null;
  const start = Math.min(max, Math.max(min, t ?? (lo + hi) / 2));
  const { dir, rot } = SIDES[side];
  const blocks = openingsOn(design.openings, floor, plan.house, room, side)
    .filter((o) => (!def.over || o.kind === 'door') && o.sill < def.z + def.h && o.sill + o.height > def.z)
    .map((o) => [dir === 'h' ? o.x : o.y, o.width / 2 + 0.08]);
  for (const i of design.items) {
    const other = ITEMS[i.type];
    if (i.id === ignore || i.floor !== floor || other.place !== 'wall' || i.rot !== rot || Boolean(other.over) !== Boolean(def.over)) continue;
    if (roomAt(plan.floors[floor], i.x, i.y)?.id !== room.id) continue;
    if (other.z < def.z + def.h && other.z + other.h > def.z) blocks.push([dir === 'h' ? i.x : i.y, other.w / 2]);
  }
  for (let k = 0; k <= max - min + 0.05; k += 0.05) {
    for (const at of [start - k, start + k]) {
      if (at < min - 1e-6 || at > max + 1e-6) continue;
      if (blocks.every(([c, half]) => Math.abs(c - at) >= half + def.w / 2)) {
        return { ...wallPoint(room, side, at, def.d / 2 + 0.01), rot };
      }
    }
  }
  return null;
}

export function removeItem(design, id) {
  const opening = design.openings.find((o) => o.id === id);
  if (opening?.base) return false; // rejadagi eshik o'chsa, xona yopilib qoladi
  design.items = design.items.filter((i) => i.id !== id);
  design.openings = design.openings.filter((o) => o.id !== id);
  return true;
}

/**
 * Buyum, rom yoki eshikni shu joyida boshqasiga almashtiradi. Id o'zgarmaydi.
 * Sig'masa false, hech narsa o'zgarmaydi.
 */
export function replaceItem(plan, input, design, id, type, size = null) {
  const def = ITEMS[type];
  const opening = design.openings.find((o) => o.id === id);
  if (opening) {
    if (def.place !== opening.kind) return false;
    const { rooms } = plan.floors[opening.floor];
    const at = opening.dir === 'h' ? opening.x : opening.y;
    for (const room of rooms.filter((r) => r.id === opening.b || r.id === opening.a)) {
      for (const side of Object.keys(SIDES)) {
        if (!openingsOn([opening], opening.floor, plan.house, room, side).length) continue;
        // Eshik turi almashsa, o'lchami qoladi: devorni buzish shart emas. Romning o'z o'lchami bor.
        const same = opening.kind === 'door' && Math.abs(def.w - ITEMS[opening.type].w) < 0.25;
        const found = fitOpening(plan, design.openings, { type, floor: opening.floor, room, side, t: at, ignore: id, size: size ?? (same ? opening : null) });
        if (!found) continue;
        if (opening.base && ![found.a, found.b].includes(opening.a === room.id ? opening.b : opening.a)) continue;
        // Eshikning qaysi xonaga ochilishi o'zgarmaydi.
        Object.assign(opening, found, { a: opening.a, b: opening.b });
        return true;
      }
    }
    return false;
  }
  const item = design.items.find((i) => i.id === id);
  if (!item) return false;
  const old = ITEMS[item.type];
  if (old.place !== def.place) return false;
  // Rangi o'zgartirilgan bo'lsa saqlanadi, aks holda yangi buyumning o'z rangi.
  const color = !def.fixed && !old.fixed && item.color !== old.color ? item.color : def.color;
  const apply = (pos) => {
    Object.assign(item, pos, { type, color });
    return true;
  };
  if (def.place === 'wall') {
    const room = roomAt(plan.floors[item.floor], item.x, item.y);
    const side = Object.keys(SIDES).find((s) => SIDES[s].rot === item.rot);
    const t = SIDES[side].dir === 'h' ? item.x : item.y;
    const spot = room && fitOnWall(plan, design, { type, floor: item.floor, room, side, t, ignore: id });
    return spot ? apply(spot) : false;
  }
  // Orqasi (devor tomoni) joyida qoladi, chuqurligi old tomonga o'zgaradi.
  const grow = def.place === 'floor' ? (def.d - old.d) / 2 : 0;
  const [dx, dy] = { 0: [0, 1], 90: [1, 0], 180: [0, -1], 270: [-1, 0] }[item.rot];
  const next = { ...item, type, x: item.x + dx * grow, y: item.y + dy * grow };
  if (item.floor === -1) {
    const pos = clampToYard(next, plan, input);
    return pos ? apply(pos) : false;
  }
  const room = roomAt(plan.floors[item.floor], item.x, item.y);
  const f = footprint(next);
  if (!room || f.w > room.w || f.d > room.d) return false;
  return apply(clampToRoom(next, room));
}

/**
 * Rom yoki eshik o'lchamini o'zgartiradi. Devorga sig'masa, sig'adigan eng kengi qo'yiladi.
 * Qo'yilgan o'lchamni qaytaradi, umuman bo'lmasa null.
 */
export function resizeOpening(plan, input, design, id, want) {
  const o = design.openings.find((v) => v.id === id);
  const lim = SIZES[o.kind];
  const fit = (v, [lo, hi]) => Math.round(Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo)) * 100) / 100;
  const height = fit(want.height ?? o.height, lim.height);
  const sill = Math.min(fit(want.sill ?? o.sill, lim.sill), Math.round((lim.top - height) * 100) / 100);
  for (let width = fit(want.width ?? o.width, lim.width); width >= lim.width[0] - 1e-6; width = Math.round((width - 0.05) * 100) / 100) {
    if (!replaceItem(plan, input, design, id, o.type, { width, height, sill })) continue;
    clearWall(plan, design, o);
    return { width, height, sill };
  }
  return null;
}
/** Rom yoki eshikni o'z devori bo'ylab suradi. Joy bo'lmasa false. */
export function nudgeOpening(plan, design, id, by) {
  const o = design.openings.find((v) => v.id === id);
  const key = o.dir === 'h' ? 'x' : 'y';
  for (const room of plan.floors[o.floor].rooms.filter((r) => r.id === o.b || r.id === o.a)) {
    const side = Object.keys(SIDES).find((s) => openingsOn([o], o.floor, plan.house, room, s).length);
    const got = side && fitOpening(plan, design.openings, { type: o.type, floor: o.floor, room, side, t: o[key] + by, ignore: id, size: o });
    if (!got || [got.a, got.b].sort().join() !== [o.a, o.b].sort().join() || (got[key] - o[key]) * by < 1e-6) continue;
    Object.assign(o, { x: got.x, y: got.y });
    clearWall(plan, design, o);
    return true;
  }
  return false;
}
/** Kattalashgan rom ustida qolgan rasm, soat va shunga o'xshash narsalar suriladi, parda romga moslanadi. */
function clearWall(plan, design, o) {
  for (const room of plan.floors[o.floor].rooms.filter((r) => r.id === o.a || r.id === o.b)) {
    const side = Object.keys(SIDES).find((s) => openingsOn([o], o.floor, plan.house, room, s).length);
    if (!side) continue;
    const { dir, rot } = SIDES[side];
    const at = dir === 'h' ? o.x : o.y;
    for (const i of design.items.filter((v) => v.floor === o.floor && ITEMS[v.type].place === 'wall' && v.rot === rot && roomAt(plan.floors[o.floor], v.x, v.y) === room)) {
      const def = ITEMS[i.type];
      const t = dir === 'h' ? i.x : i.y;
      if (def.over) {
        if (o.kind !== 'window' || Math.abs(t - at) > (o.width + def.w) / 2) continue;
        const [lo, hi] = sideSpan(room, side);
        i.wide = Math.round(Math.max(1, Math.min(o.width + 0.5, 2 * (at - lo), 2 * (hi - at))) * 100) / 100;
        i[dir === 'h' ? 'x' : 'y'] = at;
      } else if (Math.abs(t - at) < (o.width + def.w) / 2 && o.sill < def.z + def.h && o.sill + o.height > def.z) {
        const spot = fitOnWall(plan, design, { type: i.type, floor: o.floor, room, side, t, ignore: i.id });
        if (spot) Object.assign(i, spot);
      }
    }
  }
}
/** Hamma ichki eshik yoki hamma rom bir xil bo'ladi. Nechtasi o'zgarganini qaytaradi. */
export function matchOpenings(plan, input, design, kind, type, size = null, entrance = false) {
  // Hammomning kichik romi o'zicha qoladi, zina yo'lida eshik yo'q
  const skip = kind === 'window' ? ['stairs', 'bathroom', 'closet', 'boiler', 'laundry'] : ['stairs'];
  return design.openings.filter((o) => o.kind === kind && (kind === 'window' || (o.a === 'outside') === entrance)
    && ![o.a, o.b].some((id) => skip.includes(plan.floors[o.floor].rooms.find((r) => r.id === id)?.type)))
    .filter((o) => replaceItem(plan, input, design, o.id, type, size) && (clearWall(plan, design, o), true)).length;
}
/** Har isitiladigan xonaga batareya qo'yadi: avval rom tagiga, joy bo'lmasa boshqa devorga. */
export function placeRadiators(plan, input, design, type) {
  design.items = design.items.filter((i) => !RADIATORS.includes(i.type));
  let n = 0;
  plan.floors.forEach((f, floor) => {
    for (const room of f.rooms) {
      if (['stairs', 'closet', 'boiler'].includes(room.type)) continue;
      const want = Math.max(1, Math.min(3, Math.round((room.w * room.d) / 14))); // bir batareya taxminan 14 m² ga
      // Divan yoki shkaf turgan joyga qo'yilmaydi
      const furniture = design.items.filter((i) => i.floor === floor && ITEMS[i.type].place === 'floor').map(footprint);
      const put = (at) => {
        const made = addItem(plan, input, design, type, { floor, room, ...at });
        if (!made) return false;
        if (!furniture.some((f) => overlaps(f, footprint(made)))) return true;
        design.items = design.items.filter((i) => i !== made);
        return false;
      };
      const spots = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, room, side)
        .filter((o) => o.kind === 'window').map((o) => ({ side, t: SIDES[side].dir === 'h' ? o.x : o.y })));
      let here = 0;
      for (const s of spots) if (here < want && put(s)) here++;
      // Rom tagi band bo'lsa, boshqa devorlarning bo'sh joyi qidiriladi
      for (const side of Object.keys(SIDES)) {
        const [lo, hi] = sideSpan(room, side);
        for (let t = lo + 0.5; !here && t < hi - 0.3; t += 0.5) if (put({ side, t })) here++;
      }
      if (!here && addItem(plan, input, design, type, { floor, room })) here++;
      n += here;
    }
  });
  return n;
}

/** Buyumni 90 gradusga buradi va xona ichida qoldiradi. */
export function rotateItem(plan, input, design, id) {
  const item = design.items.find((i) => i.id === id);
  if (!item || ITEMS[item.type].place === 'wall') return false;
  const turned = { ...item, rot: (item.rot + 90) % 360 };
  if (item.floor === -1) {
    const pos = clampToYard(turned, plan, input);
    if (!pos) return false;
    Object.assign(item, turned, pos);
    return true;
  }
  const room = roomAt(plan.floors[item.floor], item.x, item.y);
  const f = footprint(turned);
  if (!room || f.w > room.w || f.d > room.d) return false;
  Object.assign(item, turned, clampToRoom(turned, room));
  return true;
}

/** Chizma (2D) uchun: rejaga romlar va qo'shilgan eshiklar qo'yiladi. */
export function planWithDesign(plan, design) {
  return {
    ...plan,
    floors: plan.floors.map((f, i) => ({
      ...f,
      doors: design.openings.filter((o) => o.floor === i && o.kind === 'door'),
      windows: design.openings.filter((o) => o.floor === i && o.kind === 'window'),
    })),
  };
}

// ---------- Saqlash ----------

const isColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isNum = Number.isFinite;

/** Saqlangan ma'lumot buzilgan bo'lsa null qaytaradi. */
export function checkDesign(plan, input, raw) {
  try {
    const fresh = createDesign(plan, input);
    if (!Array.isArray(raw.items) || !Array.isArray(raw.openings) || !isNum(raw.next)) return null;
    const levels = plan.floors.length;
    const okItem = (i) => Object.hasOwn(ITEMS, i.type) && !['window', 'door'].includes(ITEMS[i.type].place)
      && typeof i.id === 'string' && /^\w+$/.test(i.id) && isNum(i.x) && isNum(i.y)
      && [0, 90, 180, 270].includes(i.rot) && isColor(i.color) && (i.wide === undefined || (isNum(i.wide) && i.wide > 0.5 && i.wide < 7))
      && (i.floor === -1 ? ITEMS[i.type].place === 'yard' : i.floor >= 0 && i.floor < levels && Boolean(roomAt(plan.floors[i.floor], i.x, i.y)));
    const okOpening = (o) => ['window', 'door'].includes(o.kind) && Object.hasOwn(ITEMS, o.type) && ITEMS[o.type].place === o.kind
      && typeof o.id === 'string' && /^\w+$/.test(o.id) && [o.x, o.y, o.width, o.sill, o.height, o.thick].every(isNum)
      && ['h', 'v'].includes(o.dir) && Number.isInteger(o.floor) && o.floor >= 0 && o.floor < levels
      && [o.a, o.b].every((id) => id === 'outside' || Object.hasOwn(fresh.rooms, id));
    if (!raw.items.every(okItem) || !raw.openings.every(okOpening)) return null;
    if (raw.openings.filter((o) => o.base).length !== fresh.openings.filter((o) => o.base).length) return null;
    deepen(plan, raw);
    // Hovli bosqichi keyin qo'shilgan: oldin bitgan uy bitganicha qoladi
    if (!(raw.look >= 3)) {
      if (raw.built === 13) raw.built = DONE;
      raw.garden ??= 'oddiy';
      raw.look = LOOK;
    }
    raw.built ??= DONE;
    if (!Object.hasOwn(GARDENS, raw.garden)) return null;
    if (!Number.isInteger(raw.built) || raw.built < -1 || raw.built > DONE) return null;
    for (const id of Object.keys(fresh.rooms)) {
      raw.rooms[id] = { ...FINISH, ...raw.rooms[id] }; // eski loyihada bo'lmasligi mumkin
      if (!Object.hasOwn(TILES, raw.rooms[id].tile) || !Object.hasOwn(FINISHES, raw.rooms[id].finish)) return null;
      if (!Object.hasOwn(GROUTS, raw.rooms[id].grout) || !Object.hasOwn(SURFACES, raw.rooms[id].surface)) return null;
      if (![raw.rooms[id].tone, raw.rooms[id].floorTone].every((t) => typeof t === 'string' && /^\w*$/.test(t))) return null;
      if (!isColor(raw.rooms[id].wall) || !Object.hasOwn(FLOORS, raw.rooms[id].floor)) return null;
    }
    const h = raw.house;
    for (const k of ['tap', 'wallKind', 'heat', 'heatStep', 'path', 'lawn']) h[k] ??= HOUSE[k]; // keyin qo'shilgan tanlovlar
    h.roofKind ??= 'cherepitsa'; // oldin tom faqat shunday edi
    if (!Object.hasOwn(TAPS, h.tap) || !Object.hasOwn(WALLS, h.wallKind)) return null;
    if (!Object.hasOwn(PATHS, h.path) || !Object.hasOwn(LAWNS, h.lawn)) return null;
    if (Object.values(raw.rooms).some((r) => r.use !== undefined && !Object.hasOwn(USES, r.use))) return null;
    if (!Object.hasOwn(HEATS, h.heat) || !Object.hasOwn(HEAT_STEPS, h.heatStep)) return null;
    if (Object.values(raw.rooms).some((r) => r.warm !== undefined && typeof r.warm !== 'boolean')) return null;
    if (raw.style !== undefined && raw.style !== null && !Object.hasOwn(STYLES, raw.style)) return null;
    if (!Object.hasOwn(FACADES, h.facade) || !Object.hasOwn(ROOFS, h.roof) || !Object.hasOwn(ROOF_KINDS, h.roofKind)) return null;
    if (![h.facadeColor, h.roofColor, h.frame, h.door].every(isColor)) return null;
    // Zina keyin qo'shilgan: eski saqlangan loyihada bo'lmasligi mumkin.
    const st = { ...STAIRS, ...raw.stairs };
    if (!Object.hasOwn(STEPS, st.step) || !Object.hasOwn(RAILS, st.rail) || !Object.hasOwn(RUNNERS, st.runner)) return null;
    raw.stairs = st;
    syncUses(plan, raw);
    return raw;
  } catch {
    return null;
  }
}

/** Qo'shimchalar yo'q bo'lsa, kalit avvalgidek: eski saqlangan loyihalar topiladi. */
const shortHash = (text) => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
/** Reja o'zgarsa ham, odam tanlagan rom va eshik o'lchamlari o'sha xonada qoladi. */
export function keepSizes(plan, input, design, old) {
  const seen = {};
  const tag = (o) => `${o.kind}|${o.a}|${o.b}`;
  const before = {};
  for (const o of old.openings) (before[tag(o)] ??= []).push(o);
  for (const o of [...design.openings]) {
    const n = (seen[tag(o)] = (seen[tag(o)] ?? 0) + 1);
    const was = before[tag(o)]?.[n - 1];
    if (!was || (was.type === o.type && ['width', 'height', 'sill'].every((k) => Math.abs(was[k] - o[k]) < 0.005))) continue;
    if (was.type !== o.type) replaceItem(plan, input, design, o.id, was.type);
    resizeOpening(plan, input, design, o.id, { width: was.width, height: was.height, sill: was.sill });
  }
  return design;
}

export function designKey(plan, i) {
  const spot = [i.spotX, i.spotY].map((v) => (v && v !== 'auto' ? v : '')).join('/') + (i.flip ? '~' : '');
  if (spot.length > 1) plan = { id: `${plan.id}@${spot}` };
  if (plan.id.startsWith('chizma')) plan = { id: `${plan.id}#${shortHash(JSON.stringify(i.draw))}` };
  if (plan.id.startsWith('ozim')) plan = { id: `${plan.id}#${shortHash(JSON.stringify(i.own))}` };
  const wants = [i.boiler && 'q', i.laundry && 'k', i.pool && 'b', i.garage && `g${i.garage}`, ...(i.rooms ?? [])].filter(Boolean);
  return [i.lotW, i.lotD, i.houseSotix, i.floors, i.bedrooms, i.bathrooms, ...(wants.length ? [wants.join('+')] : []), plan.id].join('|');
}

export function loadStore(storage) {
  try {
    const raw = JSON.parse(storage.getItem(KEY));
    if (raw && typeof raw === 'object' && raw.designs && typeof raw.designs === 'object') return raw;
  } catch { /* buzilgan yoki yopiq xotira: boshidan boshlanadi */ }
  return { designs: {} };
}

/** Saqlab bo'lmasa (xotira to'la yoki yopiq) false. */
export function saveStore(storage, store, key, design) {
  if (key) {
    delete store.designs[key];
    store.designs[key] = design;
    const keys = Object.keys(store.designs);
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_SAVED))) delete store.designs[old];
  }
  try {
    storage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
