// Hovli: darvoza, yo'laklar, garaj, basseyn va landshaft. Koordinatalar uy burchagidan, metrda.
import { ITEMS } from './catalog.js';
import { GARAGE } from './layout.js';
import { footprint, overlaps, inside, clamp } from './geometry.js';

/** Tayyor landshaftlar. main: orqa hovliga navbati bilan, front: ko'cha tomonga, trees: ko'pi bilan nechta. */
export const GARDENS = {
  oila: {
    name: 'Oilaviy', about: "So'ri, mangal, bolalar maydonchasi va batut. Maysazor keng qoladi.",
    main: ['sori', 'maydoncha', 'mangal', 'batut'], front: ['gulzor', 'gulzor', 'buta', 'buta'], trees: 8, wood: ['daraxt', 'keksaDaraxt', 'archa'], lights: true, vases: true,
  },
  zamonaviy: {
    name: 'Zamonaviy', about: "Pergola, rotang mebel, tekis kesilgan yashil devor va yo'lak chiroqlari.",
    main: ['pergola', 'mangal', 'rotang'], front: ['favvora', 'toshBog', 'buta', 'buta'], trees: 4, wood: ['archa', 'keksaDaraxt'], hedge: true, lights: true, vases: true,
  },
  mevali: {
    name: "Bog' va tomorqa", about: "Mevali daraxtlar, uzum ishkomi, issiqxona va sabzavot jo'yaklari.",
    main: ['ishkom', 'issiqxona', 'tomorqa', 'tomorqa', 'tomorqa', 'tandir'], front: ['gulzor', 'gulzor', 'buta'], trees: 14, wood: ['daraxt'], lights: false,
  },
  milliy: {
    name: 'Milliy hovli', about: "Ishkom ostida so'ri, favvora, tandir va gulzorlar.",
    main: ['ishkom', 'sori', 'tandir', 'skameyka'], front: ['favvora', 'gulzor', 'gulzor', 'gulzor', 'gulzor'], trees: 8, wood: ['daraxt', 'daraxt', 'keksaDaraxt'], lights: true,
  },
  oddiy: {
    name: 'Oddiy', about: "Ishkom, so'ri, daraxt va gullar.",
    main: ['ishkom', 'sori'], front: ['gulzor', 'gulzor', 'gulzor', 'buta', 'buta', 'buta'], trees: 12, wood: ['daraxt', 'keksaDaraxt', 'archa'],
  },
};
const POOLS = ['kattaHovuz', 'hovuz', 'spa'];

/** Garajning joyi: eshik oldidagi yo'lak oxirida yoki uy yonida. Sig'masa null. */
function garageSpot(plan, { lotW, lotD, garage = 0 }) {
  if (!garage) return null;
  const { house } = plan;
  const { w, d } = GARAGE[garage];
  const entry = plan.floors[0].doors.find((v) => v.a === 'outside');
  const west = entry.dir === 'v' ? entry.x < house.w / 2 : house.x >= lotW - house.x - house.w;
  const strip = west ? house.x : lotW - house.x - house.w;
  if (strip < w + 0.8 - 1e-6) return null;
  const x = west ? -0.55 - w / 2 : house.w + 0.55 + w / 2;
  const front = entry.dir === 'v' ? entry.y - 0.75 : house.d;
  if (front - d < -house.y + 0.2) return null;
  return { x, y: front - d / 2, front, w, d, lane: garage === 2 ? 5.2 : 2.7 };
}

/**
 * Darvozalar, yo'laklar, garaj va mashina joyi.
 * gates: ko'cha devoridagi [x0, x1] ochiq joylar.
 */
export function yardPaths(plan, input) {
  const { lotW, lotD } = input;
  const { house } = plan;
  const entry = plan.floors[0].doors.find((d) => d.a === 'outside');
  const streetY = lotD - house.y;
  const left = house.x;
  const right = lotW - house.x - house.w;
  const garage = garageSpot(plan, input);

  if (entry.dir === 'v') {
    const west = entry.x < house.w / 2;
    if (garage) {
      const { x, front, lane } = garage;
      const paths = [{ x: x - lane / 2, y: front, w: lane, d: streetY - front }];
      const gap = Math.abs(west ? x + lane / 2 : x - lane / 2 - house.w); // yo'lakdan uygacha
      if (gap > 0.05) paths.push({ x: west ? -gap : house.w, y: front, w: gap, d: 1.5 });
      return { paths, gates: [[x - lane / 2, x + lane / 2]], garage, car: null };
    }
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
    return { paths, gates: [[x + inset, x + w - inset]], garage, car: drive ? { x: x + w / 2, y: top - 2.4 } : null };
  }

  const w = 1.5;
  const paths = [{ x: entry.x - w / 2, y: house.d, w, d: streetY - house.d }];
  const gates = [[entry.x - 0.65, entry.x + 0.65]];
  if (garage) {
    const { x, front, lane } = garage;
    paths.push({ x: x - lane / 2, y: front, w: lane, d: streetY - front });
    gates.push([x - lane / 2, x + lane / 2]);
    return { paths, gates, garage, car: null };
  }
  const front = streetY - house.d;
  const lanes = [];
  if (left >= 3) lanes.push(-left / 2 - 0.25);
  if (right >= 3) lanes.push(house.w + right / 2 + 0.25);
  if (front >= 6.2) lanes.push(entry.x + 3.2, entry.x - 3.2);
  const lane = lanes.find((x) => x - 1.4 > -house.x && x + 1.4 < lotW - house.x);
  if (lane === undefined) return { paths, gates, garage, car: null };
  paths.push({ x: lane - 1.25, y: streetY - 1, w: 2.5, d: 1 });
  gates.push([lane - 1.25, lane + 1.25]);
  return { paths, gates, garage, car: { x: lane, y: streetY - 3.4 } };
}

/** Hovlini jihozlaydi: [{type, floor: -1, x, y, rot}]. kind - GARDENS dan. */
export function furnishYard(plan, input, kind = 'oddiy') {
  const look = GARDENS[kind];
  const { house } = plan;
  const { paths, car, garage } = yardPaths(plan, input);
  const lot = { x: -house.x + 0.3, y: -house.y + 0.3, w: input.lotW - 0.6, d: input.lotD - 0.6 };
  const blocked = [
    { x: -0.5, y: -0.5, w: house.w + 1, d: house.d + 1 },
    ...paths,
  ];
  const items = [];
  const fits = (f, gap = 0.15) => inside(f, lot) && !blocked.some((b) => overlaps(f, b, gap));
  const tryPut = (type, x, y, rot = 0, gap = 0.15) => {
    const item = { type, floor: -1, x, y, rot };
    const f = footprint(item);
    if (!fits(f, gap)) return null;
    blocked.push(f);
    items.push(item);
    return item;
  };
  /** Hovli bo'ylab birinchi bo'sh joyga. fromStreet: ko'cha tomondan boshlaydi. */
  const search = (type, fromStreet, rots = [0]) => {
    for (const rot of rots) {
      const f = footprint({ type, x: 0, y: 0, rot });
      for (let j = 0; j <= (lot.d - f.d) / 0.5; j++) {
        const y = fromStreet ? lot.y + lot.d - f.d / 2 - j * 0.5 : lot.y + f.d / 2 + j * 0.5;
        for (let x = lot.x + f.w / 2; x <= lot.x + lot.w - f.w / 2 + 1e-6; x += 0.5) {
          const made = tryPut(type, x, y, rot);
          if (made) return made;
        }
      }
    }
    return null;
  };

  if (garage) {
    const f = { x: garage.x - garage.w / 2, y: garage.y - garage.d / 2, w: garage.w, d: garage.d };
    items.push({ type: input.garage === 2 ? 'ikkiGaraj' : 'garaj', floor: -1, x: garage.x, y: garage.y, rot: 0 });
    blocked.push(f);
  }
  if (car) tryPut('mashina', car.x, car.y);
  if (input.pool) placePool({ lot, blocked, tryPut, fits });

  const both = kind === 'oddiy' ? [0] : [0, 90];
  for (const type of look.main) search(type, false, both);
  if (look.vases) {
    const entry = plan.floors[0].doors.find((d) => d.a === 'outside');
    for (const s of [-1, 1]) {
      const [x, y] = entry.dir === 'h' ? [entry.x + s * 1.35, house.d + 0.95] : [entry.x < 1 ? -0.95 : house.w + 0.95, entry.y + s * 1.35];
      tryPut('gulVaza', x, y, 0, -0.02);
    }
  }
  if (look.hedge) {
    const { w } = ITEMS.yashilDevor;
    for (let x = lot.x + w / 2 + 0.4; x + w / 2 <= lot.x + lot.w; x += w) tryPut('yashilDevor', x, lot.y + 0.3, 0, -0.01);
    for (let y = lot.y + w / 2 + 0.8; y + w / 2 <= lot.y + lot.d; y += w) for (const x of [lot.x + 0.3, lot.x + lot.w - 0.3]) tryPut('yashilDevor', x, y, 90, -0.01);
  }
  // Daraxtlar yer chegarasi bo'ylab.
  const edge = look.hedge ? 2 : 1.35;
  const tree = (n) => look.wood[n % look.wood.length];
  let count = 0;
  for (let x = lot.x + 1.3; x < lot.x + lot.w && count < Math.ceil(look.trees / 2); x += 3.4) if (tryPut(tree(count), x, lot.y + edge)) count++;
  for (let y = lot.y + 1.3; y < lot.y + lot.d && count < look.trees; y += 3.4) {
    for (const x of [lot.x + edge, lot.x + lot.w - edge]) if (count < look.trees && tryPut(tree(count), x, y)) count++;
  }
  for (const type of look.front) search(type, true);
  if (look.lights) {
    for (const p of paths.filter((v) => Math.max(v.w, v.d) >= 2.4 && v.d >= v.w)) {
      for (let y = p.y + 0.6; y < p.y + p.d - 0.2; y += 2.6) for (const x of [p.x - 0.18, p.x + p.w + 0.18]) tryPut('yerChiroq', x, y, 0, -0.01);
    }
  }
  return items;
}

/** Eng katta sig'adigan basseynni devor va uydan uzoqroqqa qo'yadi, yoniga shezlong va soyabon. */
function placePool({ lot, blocked, tryPut, fits }) {
  for (const type of POOLS) {
    let best = null;
    for (const rot of [0, 90]) {
      const f = footprint({ type, x: 0, y: 0, rot });
      for (let x = lot.x + f.w / 2; x <= lot.x + lot.w - f.w / 2 + 1e-6; x += 0.25) {
        for (let y = lot.y + f.d / 2; y <= lot.y + lot.d - f.d / 2 + 1e-6; y += 0.25) {
          const at = { x: x - f.w / 2, y: y - f.d / 2, w: f.w, d: f.d };
          if (!fits(at, 0.3)) continue;
          // Atrofida qancha bo'sh joy qolsa, shuncha yaxshi, 2,2 metrdan ortig'i farq qilmaydi
          let room = Math.min(at.x - lot.x, at.y - lot.y, lot.x + lot.w - at.x - at.w, lot.y + lot.d - at.y - at.d);
          for (const b of blocked) room = Math.min(room, Math.max(b.x - at.x - at.w, at.x - b.x - b.w, b.y - at.y - at.d, at.y - b.y - b.d));
          const score = Math.min(room, 2.2) - Math.max(0, y) * 0.004;
          if (!best || score > best.score + 1e-9) best = { score, x, y, rot, f };
        }
      }
    }
    if (!best) continue;
    const { x, y, rot, f } = best;
    tryPut(type, x, y, rot, 0.3);
    if (type === 'spa') return;
    // Shezlonglar suvga qaraydi: ikki uzun tomonidan qaysi birida joy bo'lsa
    const long = f.w > f.d;
    const out = (long ? f.d : f.w) / 2 + ITEMS.shezlong.d / 2 + 0.2;
    for (const [s, turn] of long ? [[-1, 0], [1, 180]] : [[-1, 90], [1, 270]]) {
      const made = [f.w > 6 || f.d > 6 ? -1.7 : 0, 1.7].filter((k, i) => i === 0 || Math.max(f.w, f.d) > 6)
        .map((k) => (long ? tryPut('shezlong', x + k, y + s * out, turn, 0) : tryPut('shezlong', x + s * out, y + k, turn, 0)));
      if (made.some(Boolean)) break;
    }
    // Atrofidagi yo'lak bo'sh qolsin
    blocked.push({ x: x - f.w / 2 - 0.5, y: y - f.d / 2 - 0.5, w: f.w + 1, d: f.d + 1 });
    return;
  }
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
