// Ustalar: ish tartibi, har birining vazifasi, simlar va quvurlar yo'li, taxminiy hisob.
import { ITEMS } from './catalog.js';
import {
  WALL_H, STOREY, SIDES, sideSpan, openingsOn, roomAt, footprint,
} from './geometry.js';

/** Tartibi qurilishdagi navbat. view: qayerdan ko'rinadi, room: qaysi xonada yaxshi ko'rinadi. */
export const WORKS = [
  {
    id: 'poydevor', name: 'Betonchi', job: 'Poydevor', view: 'outside',
    does: ["Uy o'rnini belgilab, xandaq qazadi", "Armatura to'qib, taxta qolip quradi", 'Beton quyib, zichlaydi'],
    check: ['Burchaklar 90°, ikki diagonal teng', "Armatura yerga tegib turmagan", "Beton kamida bir hafta nam saqlanadi, to'liq quvvatini 28 kunda oladi"],
  },
  {
    id: 'gisht', name: "G'isht teruvchi", job: 'Devorlar', view: 'outside',
    does: ["Tashqi devorni 40 sm, ichkisini 20 sm qalinlikda teradi", "Rom va eshik ustiga beton to'sin qo'yadi", 'Qavat orasiga plita yotqizadi'],
    check: ["Devor tik: shoqul bilan o'lchanadi", 'Choklar bir xil, taxminan 1 sm', "G'ishtlar qatorma-qator bog'lab terilgan"],
  },
  {
    id: 'tom', name: 'Tom yopuvchi', job: 'Tom', view: 'outside',
    does: ["Yog'och stropila va reykalarni o'rnatadi", "Suv o'tkazmaydigan plyonka tortadi", "Tom qoplamasi va mo'ri atrofini yopadi"],
    check: ["Yog'och quruq, chirishga qarshi ishlov berilgan", "Mo'ri atrofi zich yopilgan", "Birinchi yomg'irdan keyin chordoqni ko'ring"],
  },
  {
    id: 'akfa', name: 'Akfa ustasi', job: 'Romlar', view: 'outside',
    does: ["Har bir o'rinni o'lchab, rom yasaydi", "Romni tekislab mahkamlaydi, atrofiga ko'pik uradi", "Tokcha va suv otgichni qo'yadi"],
    check: ["Tavaqa o'zi yopilib yoki ochilib ketmaydi", 'Rezinasi zich, shamol kirmaydi', "Ko'pik ustidan yopilgan, ochiq qolmagan"],
  },
  {
    id: 'elektrik', name: 'Elektrik', job: 'Simlar', view: 'walk', room: 'living',
    does: ['Suvoqdan oldin simlarni tortadi', "Rozetka, o'chirgich va lyustra joyini chiqaradi", 'Shchitga avtomat va UZO qo\'yadi'],
    check: ['Rozetka simi 2,5 mm², chiroqniki 1,5 mm² mis', "Yerga ulash (zazemleniye) bor", "Suvashdan oldin simlarni rasmga olib qo'ying"],
  },
  {
    id: 'santexnik', name: 'Santexnik', job: 'Suv va kanalizatsiya', view: 'walk', room: 'bathroom',
    does: ["Sovuq va issiq suv quvurini tortadi", 'Kanalizatsiyani qiya qilib ulaydi', "Kafeldan keyin vanna, unitaz va rakovinani o'rnatadi"],
    check: ['Yopishdan oldin quvurlar bosim bilan sinaladi', 'Kanalizatsiya 1 metrda 2-3 sm qiya', 'Har bir jihoz oldida alohida jo\'mrak bor'],
  },
  {
    id: 'suvoq', name: 'Suvoqchi', job: 'Suvoq', view: 'walk', room: 'living',
    does: ["Devorga gruntovka suradi, mayoq reykalarni o'rnatadi", 'Suvoqni mayoq bo\'ylab tekislaydi', "Burchaklarni to'g'rilab, silliqlaydi"],
    check: ["2 metrli reyka devorga zich yotadi", 'Burchaklar 90°, ayniqsa oshxona va hammomda', "Bo'yashdan oldin suvoq to'liq qurigan"],
  },
  {
    id: 'kafel', name: 'Kafelchi', job: 'Kafel', view: 'walk', room: 'bathroom',
    does: ['Pol va devorga suv o\'tkazmaydigan qatlam suradi', "Kafelni krestik bilan bir xil chokda teradi", "Choklarni to'ldirib, burchakni silikonlaydi"],
    check: ["Taqillatganda bo'sh ovoz chiqmaydi", 'Choklar bir chiziqda', "Pol suvi teshikka qarab oqadi"],
  },
  {
    id: 'malyar', name: 'Malyar', job: "Bo'yoq", view: 'walk', room: 'living',
    does: ["Shpaklyovka qilib, jilvirlaydi", 'Gruntovka suradi', "Shift va devorni ikki qavat bo'yaydi"],
    check: ["Yonidan chiroq tushirsangiz, chiziq va dog' ko'rinmaydi", 'Shift bilan devor chegarasi tekis', "Rangni avval devorda sinab ko'ring: quriganda o'zgaradi"],
  },
  {
    id: 'pol', name: 'Pol ustasi', job: 'Pol', view: 'walk', room: 'living',
    does: ['Pol tekisligini tekshiradi', "Tagiga yumshoq qatlam yozib, laminat yoki parket teradi", 'Plintus qoqadi'],
    check: ["Devor yonida 1 sm atrofida bo'sh joy qoldirilgan", "Yurganda g'ijirlamaydi", 'Laminat terishdan oldin xonada ikki kun turgan'],
  },
  {
    id: 'eshik', name: 'Eshik ustasi', job: 'Eshik va zina', view: 'walk', room: 'corridor',
    does: ["Eshik qutisini tekislab o'rnatadi", 'Tavaqa, qulf va nalichnikni qo\'yadi', "Zinapoya va tutqichni yog'och yoki tosh bilan qoplaydi"],
    check: ["Eshik yarim ochiq holda o'z joyida turadi", 'Tirqish hamma tomonda bir xil', "Zina tutqichi qimirlamaydi"],
  },
  {
    id: 'fasad', name: 'Fasadchi', job: 'Tashqi bezak', view: 'outside',
    does: ["Havoza quradi, devorni tozalab gruntlaydi", 'Kerak bo\'lsa, issiq saqlagich yopishtiradi', "Suvoq, g'isht yoki tosh bilan qoplaydi"],
    check: ["Issiq saqlagich plitalari orasida tirqish yo'q", 'Rang bir tekis, ulangan joyi bilinmaydi', "Suv devorga emas, tashqariga oqadi"],
  },
  {
    id: 'mebel', name: 'Mebel ustasi', job: 'Mebel', view: 'walk', room: 'kitchen',
    does: ["Tayyor xonani o'lchab, loyiha chizadi", 'Oshxona, shkaf va stenkani yasaydi', "Joyida yig'ib, tekislaydi"],
    check: ["Eshikchalar bir chiziqda, zich yopiladi", "Rozetka va quvurlar uchun joy ochilgan", 'Kesilgan qirralarning hammasi yopishtirilgan'],
  },
];
export const STEP = Object.fromEntries(WORKS.map((w, i) => [w.id, i]));
export const PLANTS = ['daraxt', 'keksaDaraxt', 'archa', 'buta', 'gulzor'];

/** Shu bosqichda buyum uyda bormi. stage null - uy bitgan, 5.5 - 5-bosqich tugagan, keyingisi boshlanmagan. */
export function present(type, exact) {
  if (exact === null || exact >= STEP.mebel) return true;
  const stage = Math.floor(exact);
  const { group, place } = ITEMS[type];
  if (place === 'yard') return PLANTS.includes(type);
  if (place === 'ceiling') return stage === STEP.elektrik || stage > STEP.pol;
  return group === 'bath' && (stage === STEP.santexnik || stage >= STEP.malyar);
}

// ---------- Xona devori bo'ylab yo'l ----------

/** Devordan `off` ichkarida aylana yo'l: s - shimoli-g'arb burchakdan soat bo'yicha masofa. */
function ring(room, off) {
  const [x, y, w, d] = [room.x + off, room.y + off, room.w - 2 * off, room.d - 2 * off];
  const length = 2 * (w + d);
  const corners = [0, w, w + d, 2 * w + d, length];
  const at = (s) => {
    const q = ((s % length) + length) % length;
    if (q <= w) return [x + q, y];
    if (q <= w + d) return [x + w, y + q - w];
    if (q <= 2 * w + d) return [x + w - (q - w - d), y + d];
    return [x, y + d - (q - 2 * w - d)];
  };
  return {
    length,
    at,
    corners,
    /** Devordagi joyning s qiymati. */
    s(side, t) {
      const lim = (v, m) => Math.min(m, Math.max(0, v));
      if (side === 'n') return lim(t - x, w);
      if (side === 'e') return w + lim(t - y, d);
      if (side === 's') return w + d + lim(x + w - t, w);
      return 2 * w + d + lim(y + d - t, d);
    },
    /** a dan b gacha nuqtalar. way: 1 soat bo'yicha, -1 teskari. */
    path(a, b, way) {
      let to = b;
      while ((to - a) * way < 0) to += way * length;
      const stops = [];
      for (let n = -2; n <= 2; n++) for (const c of corners.slice(0, 4)) stops.push(c + n * length);
      const mid = stops.filter((c) => (c - a) * way > 1e-6 && (to - c) * way > 1e-6).sort((p, q) => (p - q) * way);
      return { points: [a, ...mid, to].map(at), length: Math.abs(to - a), covers: (s) => [-1, 0, 1].some((n) => (s + n * length - a) * way > 0 && (to - s - n * length) * way > 0) };
    },
  };
}

const far = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, j) => v - points[i][j])), 0);

/** Simlar: {floor, lines: [{kind, points}], sockets, switches, lamps}. Nuqtalar [x, balandlik, y]. */
export function wiring(plan, design) {
  return plan.floors.map((f, floor) => {
    const out = { lines: [], sockets: [], switches: [], lamps: [], panel: null };
    const top = WALL_H - 0.16;
    const line = (kind, points) => out.lines.push({ kind, points });
    for (const room of f.rooms) {
      if (room.type === 'stairs') continue;
      const r = ring(room, 0.02);
      const holes = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, room, side)
        .map((o) => ({ o, side, t: SIDES[side].dir === 'h' ? o.x : o.y })));
      // Rozetkalar: har devorning bo'sh joyida
      for (const side of Object.keys(SIDES)) {
        const [lo, hi] = sideSpan(room, side);
        const spots = hi - lo > 3.4 ? [0.22, 0.78] : hi - lo > 1.6 ? [0.5] : [];
        for (const q of spots) {
          const want = lo + (hi - lo) * q;
          const clear = (t) => t > lo + 0.2 && t < hi - 0.2 && !holes.some((h) => h.side === side && Math.abs(h.t - t) < h.o.width / 2 + 0.2);
          const t = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].map((v) => want + v).find(clear);
          if (t === undefined) continue;
          const [x, y] = r.at(r.s(side, t));
          out.sockets.push({ x, y, side, h: 0.3, room: room.id });
          line('kuch', [[x, top, y], [x, 0.3, y]]);
        }
      }
      for (let i = 0; i < 4; i++) {
        const [a, b] = [r.at(r.corners[i]), r.at(r.corners[i + 1])];
        line('kuch', [[a[0], top, a[1]], [b[0], top, b[1]]]);
      }
      // O'chirgich eshik yonida, undan shift o'rtasiga
      const door = holes.find((h) => h.o.kind === 'door' && h.o.b === room.id) ?? holes.find((h) => h.o.kind === 'door');
      const [cx, cy] = [room.x + room.w / 2, room.y + room.d / 2];
      out.lamps.push({ x: cx, y: cy, room: room.id });
      if (door) {
        const [lo, hi] = sideSpan(room, door.side);
        const right = door.t + door.o.width / 2 + 0.18;
        const t = right < hi - 0.1 ? right : Math.max(lo + 0.05, door.t - door.o.width / 2 - 0.18);
        const [x, y] = r.at(r.s(door.side, t));
        out.switches.push({ x, y, side: door.side, h: 0.9, room: room.id });
        const c = WALL_H - 0.03;
        const bend = SIDES[door.side].dir === 'h' ? [x, c, cy] : [cx, c, y];
        line('chiroq', [[x, 0.9, y], [x, c, y], bend, [cx, c, cy]]);
      }
    }
    const main = f.rooms.find((r) => r.type === 'corridor');
    const s = out.switches.find((v) => v.room === main.id);
    if (s) out.panel = s;
    out.length = out.lines.reduce((sum, l) => sum + far(l.points), 0);
    return out;
  });
}

const HOT = ['shishaDush', 'ikkiRakovina', 'tulipRakovina', 'bide', 'rakovina', 'osmaRakovina', 'vanna', 'erkinVanna', 'dush', 'garnitur', 'neoGarnitur', 'mattGarnitur'];
const COLD = ['unitaz', 'osmaUnitaz', 'kirMashina', 'kirKolonna'];

/** Quvurlar: har hammom va oshxonada bitta tik quvur, undan devor bo'ylab jihozlargacha. */
export function piping(plan, design) {
  return plan.floors.map((f, floor) => {
    const out = { lines: [], risers: [], taps: [] };
    for (const room of f.rooms) {
      const mine = design.items.filter((i) => i.floor === floor && [...HOT, ...COLD].includes(i.type) && roomAt(f, i.x, i.y) === room);
      if (!mine.length) continue;
      const r = ring(room, 0.045);
      const points = mine.map((i) => {
        const side = Object.keys(SIDES).find((k) => SIDES[k].rot === i.rot);
        return { item: i, side, s: r.s(side, SIDES[side].dir === 'h' ? i.x : i.y) };
      });
      const doors = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, room, side)
        .filter((o) => o.sill < 0.6).map((o) => r.s(side, SIDES[side].dir === 'h' ? o.x : o.y)));
      const route = (from, to) => [1, -1].map((way) => r.path(from, to, way))
        .map((p) => ({ ...p, cost: p.length + 50 * doors.filter(p.covers).length })).sort((a, b) => a.cost - b.cost)[0];
      const riser = r.corners.slice(0, 4).map((c) => ({ c, cost: points.reduce((sum, p) => sum + route(c, p.s).cost, 0) }))
        .sort((a, b) => a.cost - b.cost)[0].c;
      const [rx, ry] = r.at(riser);
      out.risers.push({ x: rx, y: ry, room: room.id });
      for (const { item, s } of points) {
        const way = route(riser, s);
        const end = way.points.at(-1);
        const toilet = item.type.toLowerCase().includes('unitaz');
        const run = (kind, h, thick = 0) => out.lines.push({
          kind, room: room.id, thick, points: [...way.points.map(([x, y]) => [x, h, y]), ...(kind === 'oqova' ? [] : [[end[0], 0.62, end[1]]])],
        });
        run('sovuq', 0.42);
        if (HOT.includes(item.type)) run('issiq', 0.5);
        run('oqova', toilet ? 0.07 : 0.06, toilet ? 0.055 : 0.025);
        out.taps.push({ room: room.id, type: item.type });
      }
    }
    out.length = Object.fromEntries(['sovuq', 'issiq', 'oqova'].map((k) => [k, out.lines.filter((l) => l.kind === k).reduce((sum, l) => sum + far(l.points), 0)]));
    return out;
  });
}

// ---------- Taxminiy hisob ----------

const number = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ' ');
const tidy = (v) => (v < 10 ? String(Math.round(v * 10) / 10).replace('.', ',') : number(v));
const up = (v, step) => Math.ceil(v / step) * step;

export const roomWalls = (plan, design, floor, room) => {
  const holes = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, room, side));
  return Math.max(0, 2 * (room.w + room.d) * WALL_H - holes.reduce((sum, o) => sum + o.width * o.height, 0));
};

/** Bosqich uchun qancha ish va material kerakligi: [nomi, miqdori]. */
export function estimate(plan, design, id, floors) {
  const { w, d } = plan.house;
  const rooms = plan.floors.flatMap((f, floor) => f.rooms.map((room) => ({ floor, room, style: design.rooms[room.id], area: room.w * room.d })));
  const live = rooms.filter((r) => r.room.type !== 'stairs' || r.floor === 0);
  const add = (list, f) => list.reduce((s, v) => s + f(v), 0);
  const walls = (r) => roomWalls(plan, design, r.floor, r.room);
  const wallPlan = (k) => w * d - add(plan.floors[k].rooms, (r) => r.w * r.d);
  const tiled = (r) => Boolean(floors[r.style.floor].wet);
  const windows = design.openings.filter((o) => o.kind === 'window');
  const doors = design.openings.filter((o) => o.kind === 'door' && plan.floors[o.floor].rooms.find((r) => r.id === o.b)?.type !== 'stairs');
  const m2 = (v) => `${tidy(v)} m²`;

  if (id === 'poydevor') {
    const v = wallPlan(0) * 1.25;
    return [["Beton, chuqurligi 1 m bo'lsa", `${tidy(up(v, 1))} m³`], ['Poydevor egallagan joy', m2(w * d)]];
  }
  if (id === 'gisht') {
    const v = add(plan.floors, (f) => {
      const k = plan.floors.indexOf(f);
      const h = k === plan.floors.length - 1 ? WALL_H + 0.25 : STOREY;
      return wallPlan(k) * h - add(design.openings.filter((o) => o.floor === k), (o) => o.width * o.height * o.thick);
    });
    return [["G'isht ishi", `${tidy(v)} m³`], ["Oddiy g'isht (25x12x6,5 sm)", `${number(up(v * 394, 100))} dona`], ['Qorishma', `${tidy(up(v * 0.24, 1))} m³`]];
  }
  if (id === 'tom') {
    if (design.house.roof === 'tekis') return [['Tom yuzasi', m2((w + 0.3) * (d + 0.3))]];
    const [L, S] = [Math.max(w, d) + 1.1, Math.min(w, d) + 1.1];
    const area = 2 * L * Math.hypot(S / 2, Math.min(3.4, S * 0.25));
    return [['Tom yuzasi', m2(area)], ['Qoplama, 10% zaxira bilan', m2(up(area * 1.1, 1))]];
  }
  if (id === 'akfa') return [['Romlar', `${windows.length} ta`], ['Romlar yuzasi', m2(add(windows, (o) => o.width * o.height))]];
  if (id === 'elektrik') {
    const net = wiring(plan, design);
    const run = (kind) => add(net, (n) => add(n.lines.filter((l) => l.kind === kind), (l) => far(l.points)));
    return [
      ['Rozetka', `${add(net, (n) => n.sockets.length)} ta`], ["O'chirgich", `${add(net, (n) => n.switches.length)} ta`],
      ['Chiroq nuqtasi', `${add(net, (n) => n.lamps.length)} ta`],
      ['Rozetka simi, 3x2,5 mm²', `${number(up(run('kuch') * 1.15, 10))} m`], ['Chiroq simi, 3x1,5 mm²', `${number(up(run('chiroq') * 1.15, 10))} m`],
    ];
  }
  if (id === 'santexnik') {
    const net = piping(plan, design);
    const run = (kind) => `${number(up(add(net, (n) => n.length[kind]) * 1.15, 1))} m`;
    return [['Ulanadigan jihoz', `${add(net, (n) => n.taps.length)} ta`], ['Sovuq suv quvuri', run('sovuq')], ['Issiq suv quvuri', run('issiq')], ['Kanalizatsiya quvuri', run('oqova')]];
  }
  if (id === 'suvoq') {
    const area = add(live, walls);
    return [['Devor yuzasi', m2(area)], ['Gipsli suvoq, 1 sm qalinlikda', `${number((area * 9) / 30 + 0.5)} qop (30 kg)`]];
  }
  if (id === 'kafel') {
    const wall = add(rooms.filter((r) => r.room.type === 'bathroom'), walls);
    const floor = add(rooms.filter(tiled), (r) => r.area);
    const all = (wall + floor) * 1.1;
    return [['Hammom devori', m2(wall)], ['Kafel pol', m2(floor)], ['Kafel, 10% zaxira bilan', m2(up(all, 1))], ['Yelim', `${number((all * 5) / 25 + 0.5)} qop (25 kg)`]];
  }
  if (id === 'malyar') {
    const wall = add(live.filter((r) => r.room.type !== 'bathroom'), walls);
    const ceiling = add(live, (r) => r.area);
    return [['Devor', m2(wall)], ['Shift', m2(ceiling)], ["Devor bo'yog'i, ikki qavat", `${number(up(wall * 0.3, 1))} litr`], ["Shift bo'yog'i, ikki qavat", `${number(up(ceiling * 0.3, 1))} litr`]];
  }
  if (id === 'pol') {
    const dry = live.filter((r) => !tiled(r) && r.room.type !== 'stairs');
    const area = add(dry, (r) => r.area);
    const skirt = add(live.filter((r) => !['bathroom', 'stairs'].includes(r.room.type)), (r) => 2 * (r.room.w + r.room.d)
      - add(Object.keys(SIDES), (side) => add(openingsOn(design.openings, r.floor, plan.house, r.room, side).filter((o) => o.sill < 0.08), (o) => o.width)));
    return [['Pol yuzasi', m2(area)], ['Material, 7% zaxira bilan', m2(up(area * 1.07, 1))], ['Plintus', `${number(skirt)} m`]];
  }
  if (id === 'eshik') {
    const rows = [['Kirish eshigi', `${doors.filter((o) => o.a === 'outside').length} ta`], ['Ichki eshik', `${doors.filter((o) => o.a !== 'outside').length} ta`]];
    if (plan.floors.length > 1) rows.push(['Zinapoya', '18 ta']);
    return rows;
  }
  if (id === 'fasad') {
    const h = 0.3 + STOREY * (plan.floors.length - 1) + WALL_H + 0.25;
    const outer = design.openings.filter((o) => o.kind === 'window' || o.a === 'outside');
    return [['Tashqi devor yuzasi', m2(2 * (w + d) * h - add(outer, (o) => o.width * o.height))]];
  }
  const made = design.items.filter((i) => /garnitur|shkaf|stenka|tvReyka|vitrina/i.test(i.type));
  const runs = add(made, (i) => Math.max(footprint(i).w, footprint(i).d));
  return [['Buyurtma mebel', `${made.length} ta`], ['Umumiy uzunligi', `${tidy(runs)} m`]];
}
