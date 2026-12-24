// Reja va dizayndan 3D uy hamda hovlini yig'adi.
import {
  Group, Mesh, BufferGeometry, Float32BufferAttribute, PlaneGeometry, Vector3,
} from '../vendor/three.js';
import { ITEMS, FLOORS, FACADES } from './catalog.js';
import { STOREY, WALL_H, SIDES, sideSpan, wallInfo, openingsOn } from './geometry.js';
import { yardPaths } from './furnish.js';
import { mat, CHROME } from './materials.js';
import { buildModel, buildWindow, buildDoor, kit, merge } from './models.js';

export const BASE = 0.3; // birinchi qavat poli yerdan shuncha baland
export const CUT = 1.2; // tepadan ko'rinishda devor shu balandlikda kesiladi
export const floorY = (k) => BASE + k * STOREY;
const SKIN = 0.005;

/** Ko'pburchaklarni bitta geometriyaga yig'adi. UV metrda. */
class Faces {
  pos = [];
  nor = [];
  uv = [];

  poly(points, normal, uvs) {
    const [a, b, c] = points.map((p) => new Vector3(...p));
    const flip = b.clone().sub(a).cross(c.clone().sub(a)).dot(new Vector3(...normal)) < 0;
    for (let i = 1; i < points.length - 1; i++) {
      for (const k of flip ? [0, i + 1, i] : [0, i, i + 1]) {
        this.pos.push(...points[k]);
        this.nor.push(...normal);
        this.uv.push(...uvs[k]);
      }
    }
  }

  /** Tik yuza. dir 'h': x bo'ylab, z = c. sign: qaysi tomonga qaraydi. */
  wall(dir, c, t0, t1, y0, y1, sign) {
    if (t1 - t0 < 1e-4 || y1 - y0 < 1e-4) return;
    const p = (t, y) => (dir === 'h' ? [t, y, c] : [c, y, t]);
    const n = dir === 'h' ? [0, 0, sign] : [sign, 0, 0];
    this.poly([p(t0, y0), p(t1, y0), p(t1, y1), p(t0, y1)], n, [[t0, y0], [t1, y0], [t1, y1], [t0, y1]]);
  }

  flat(x0, z0, x1, z1, y, sign) {
    this.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, sign, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  }

  box(x0, z0, x1, z1, y0, y1, top = this) {
    if (y1 - y0 < 1e-4) return;
    this.wall('h', z0, x0, x1, y0, y1, -1);
    this.wall('h', z1, x0, x1, y0, y1, 1);
    this.wall('v', x0, z0, z1, y0, y1, -1);
    this.wall('v', x1, z0, z1, y0, y1, 1);
    top.flat(x0, z0, x1, z1, y1, 1);
    this.flat(x0, z0, x1, z1, y0, -1);
  }

  mesh(material, { cast = true, pick = null } = {}) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    const m = new Mesh(g, material);
    m.castShadow = cast;
    m.receiveShadow = true;
    if (pick) m.userData.pick = pick;
    return m;
  }
}

const facadeMat = (h) => mat(h.facadeColor, { map: FACADES[h.facade].texture, rough: 0.95 });
const uniq = (list) => [...new Set(list.map((v) => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);

/** Bir qavat devorlari. `cut` berilsa, shu balandlikda kesiladi. */
function buildWalls(plan, design, k, cut) {
  const { w: W, d: D } = plan.house;
  const { rooms } = plan.floors[k];
  const openings = design.openings.filter((o) => o.floor === k).map((o) => {
    const [w, d] = o.dir === 'h' ? [o.width, o.thick + 0.02] : [o.thick + 0.02, o.width];
    return { o, x0: o.x - w / 2, x1: o.x + w / 2, z0: o.y - d / 2, z1: o.y + d / 2 };
  });
  const edges = (lo, hi, max) => uniq([
    0, 0.4, max - 0.4, max,
    ...rooms.flatMap(lo), ...openings.flatMap(hi),
  ].map((v) => Math.min(max, Math.max(0, v))));
  const xs = edges((r) => [r.x, r.x + r.w], (o) => [o.x0, o.x1], W);
  const zs = edges((r) => [r.y, r.y + r.d], (o) => [o.z0, o.z1], D);

  const outer = new Faces();
  const inner = new Faces();
  const cap = new Faces();
  const full = k === plan.floors.length - 1 ? WALL_H + 0.25 : STOREY;
  const top = cut ?? full;

  // Har bir katak: xona (bo'sh), devor yoki teshik. Yonma-yon bir xil kataklar birlashadi.
  const kind = (x, z) => {
    if (rooms.some((r) => x > r.x && x < r.x + r.w && z > r.y && z < r.y + r.d)) return null;
    const hole = openings.find((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
    const edge = x < 0.4 || x > W - 0.4 || z < 0.4 || z > D - 0.4;
    return `${edge ? 'e' : 'i'}${hole ? hole.o.id : ''}`;
  };
  const byId = new Map(openings.map(({ o }) => [o.id, o]));
  let runs = [];
  const flush = ({ key, x0, x1, z0, z1 }) => {
    const faces = key[0] === 'e' ? outer : inner;
    const o = byId.get(key.slice(1));
    const put = (y0, y1) => faces.box(x0, z0, x1, z1, y0, Math.min(y1, top), cut ? cap : faces);
    if (!o) {
      put(0, full);
      return;
    }
    if (o.sill > 0) put(0, o.sill);
    if (o.sill + o.height < top) put(o.sill + o.height, full);
  };
  for (let j = 0; j < zs.length - 1; j++) {
    const row = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const key = kind((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
      if (!key) continue;
      const last = row.at(-1);
      if (last && last.key === key && last.x1 === xs[i]) last.x1 = xs[i + 1];
      else row.push({ key, x0: xs[i], x1: xs[i + 1], z0: zs[j], z1: zs[j + 1] });
    }
    const next = [];
    for (const r of row) {
      const above = runs.find((q) => q.key === r.key && q.x0 === r.x0 && q.x1 === r.x1);
      if (above) {
        above.z1 = r.z1;
        next.push(above);
        runs = runs.filter((q) => q !== above);
      } else next.push(r);
    }
    runs.forEach(flush);
    runs = next;
  }
  runs.forEach(flush);

  const group = new Group();
  group.add(outer.mesh(facadeMat(design.house)));
  group.add(inner.mesh(mat('#f4f1ea')));
  if (cut) group.add(cap.mesh(mat('#33496f'), { cast: false }));

  // Har bir xona devorining o'z rangi bor: devor ustidan yupqa qatlam.
  for (const room of rooms) {
    const material = mat(design.rooms[room.id].wall, { rough: 0.95 });
    const h = cut ?? WALL_H;
    for (const side of Object.keys(SIDES)) {
      const faces = new Faces();
      const { dir } = SIDES[side];
      const sign = side === 'n' || side === 'w' ? 1 : -1;
      const surface = { n: room.y, s: room.y + room.d, w: room.x, e: room.x + room.w }[side] + sign * SKIN;
      const [lo, hi] = sideSpan(room, side);
      const holes = openingsOn(design.openings, k, plan.house, room, side)
        .map((o) => ({ o, t: dir === 'h' ? o.x : o.y }))
        .sort((a, b) => a.t - b.t);
      let at = lo;
      for (const { o, t } of holes) {
        const a = Math.max(lo, t - o.width / 2);
        const b = Math.min(hi, t + o.width / 2);
        faces.wall(dir, surface, at, a, 0, h, sign);
        // 2 mm ustma-ust tushadi, choklar ko'rinmaydi.
        faces.wall(dir, surface, a - 0.002, b + 0.002, 0, Math.min(o.sill, h), sign);
        faces.wall(dir, surface, a - 0.002, b + 0.002, o.sill + o.height, h, sign);
        at = b;
      }
      faces.wall(dir, surface, at, hi, 0, h, sign);
      if (faces.pos.length) {
        group.add(faces.mesh(material, { cast: false, pick: { kind: 'wall', room: room.id, floor: k, side } }));
      }
    }
  }
  return group;
}

/** Zina: yo'lakdan ko'tariladi, maydonchada qayriladi va yonidan qaytadi. */
function buildStairs(plan) {
  const [low] = plan.floors;
  const room = low.rooms.find((r) => r.type === 'stairs');
  if (!room) return null;
  const door = low.doors.find((d) => d.b === room.id);
  const along = door.dir === 'h' ? room.d : room.w; // yo'lakdan ichkariga uzunligi
  const width = door.dir === 'h' ? room.w : room.d;
  const steps = 9; // bir marshda
  const rise = STOREY / (steps * 2);
  const landing = Math.min(1.1, along * 0.28);
  const tread = Math.min(0.3, (along - landing - 0.25) / steps);
  const fw = width / 2 - 0.05;
  const k = kit();
  const wood = mat('#a9794d', { map: 'wood', rough: 0.6 });
  for (let i = 0; i < steps; i++) {
    const z = 0.25 + tread * (i + 0.5);
    k.box(fw, rise * (i + 1), tread, -width / 4, 0, z, wood);
    const h = STOREY - rise * i;
    if (i > 0) k.box(fw, rise * 1.6, tread, width / 4, h - rise * 1.6, z, wood);
    k.box(0.03, 0.85, 0.03, -0.05, rise * (i + 1), z, mat(...CHROME));
    k.box(0.03, 0.85, 0.03, 0.05, h - (i ? 0 : rise), z, mat(...CHROME));
  }
  k.box(fw, rise, tread, width / 4, STOREY - rise, 0.25 + tread / 2, wood);
  k.box(width, rise, landing, 0, STOREY / 2 - rise, 0.25 + tread * steps + landing / 2, wood);
  const run = tread * steps;
  const tilt = Math.atan2(STOREY / 2, run);
  const rail = Math.hypot(run, STOREY / 2);
  k.box(0.05, 0.05, rail, -0.05, STOREY / 4 + 0.85, 0.25 + run / 2, wood).rotation.x = -tilt;
  k.box(0.05, 0.05, rail, 0.05, (STOREY * 3) / 4 + 0.85, 0.25 + run / 2, wood).rotation.x = tilt;
  merge(k.group);
  const cx = room.x + room.w / 2;
  const cz = room.y + room.d / 2;
  // Mahalliy +z yo'lakdan uzoqlashadi.
  if (door.dir === 'h') {
    const down = door.y < cz;
    k.group.position.set(cx, 0, down ? room.y : room.y + room.d);
    k.group.rotation.y = down ? 0 : Math.PI;
  } else {
    const right = door.x < cx;
    k.group.position.set(right ? room.x : room.x + room.w, 0, cz);
    k.group.rotation.y = right ? Math.PI / 2 : -Math.PI / 2;
  }
  return k.group;
}

function buildRoof(plan, design) {
  const { w, d } = plan.house;
  const { roof, roofColor } = design.house;
  const group = new Group();
  const y = 0;
  const over = 0.55;
  const cover = mat(roofColor, { map: 'roof', rough: 0.6 });
  const trim = mat('#f3efe6');

  if (roof === 'tekis') {
    const body = new Faces();
    body.box(-0.15, -0.15, w + 0.15, d + 0.15, y, y + 0.2);
    for (const [x0, z0, x1, z1] of [[-0.15, -0.15, w + 0.15, 0.05], [-0.15, d - 0.05, w + 0.15, d + 0.15], [-0.15, 0.05, 0.05, d - 0.05], [w - 0.05, 0.05, w + 0.15, d - 0.05]]) {
      body.box(x0, z0, x1, z1, y + 0.2, y + 0.65);
    }
    group.add(body.mesh(mat(roofColor, { map: 'plaster' })));
    return group;
  }

  // Tom uzun tomoni bo'ylab yasaladi: L - uzunligi, S - kengligi.
  const alongX = w >= d;
  const L = Math.max(w, d) + 2 * over;
  const S = Math.min(w, d) + 2 * over;
  const h = Math.min(3.4, S * 0.25);
  const at = (l, s, yy) => (alongX ? [l - over, yy, s - over] : [s - over, yy, l - over]);
  const vec = (l, s, yy) => (alongX ? [l, yy, s] : [s, yy, l]);
  const slope = Math.hypot(S / 2, h);
  const ny = S / 2 / slope;
  const nh = h / slope;
  const inset = roof === 'shatyor' ? S / 2 : 0;
  const y0 = y + 0.12;
  const cov = new Faces();
  for (const s of [0, 1]) {
    cov.poly(
      [at(0, s * S, y0), at(L, s * S, y0), at(L - inset, S / 2, y0 + h), at(inset, S / 2, y0 + h)],
      vec(0, s ? nh : -nh, ny),
      [[0, 0], [L, 0], [L - inset, slope], [inset, slope]],
    );
  }
  const ends = new Faces();
  for (const e of [0, 1]) {
    const l = e * L;
    if (roof === 'shatyor') {
      cov.poly([at(l, 0, y0), at(l, S, y0), at(e ? L - inset : inset, S / 2, y0 + h)], vec(e ? nh : -nh, 0, ny), [[0, 0], [S, 0], [S / 2, slope]]);
    } else {
      const g = e ? L - over : over;
      const drop = (over / (S / 2)) * h;
      ends.poly([at(g, over, y0), at(g, S - over, y0), at(g, S - over, y0 + drop), at(g, S / 2, y0 + h), at(g, over, y0 + drop)], vec(e ? 1 : -1, 0, 0),
        [[0, 0], [S - 2 * over, 0], [S - 2 * over, drop], [S / 2 - over, h], [0, drop]]);
    }
  }
  group.add(cov.mesh(roof === 'shatyor' ? cover : mat(roofColor, { map: 'roof', rough: 0.6, double: true })));
  if (ends.pos.length) group.add(ends.mesh(facadeMat(design.house)));
  const eave = new Faces();
  eave.box(-over, -over, w + over, d + over, y, y0 - 0.002);
  group.add(eave.mesh(trim));
  const k = kit(group);
  // Tepa qirra
  const ridge = L - 2 * inset;
  const c = at(L / 2, S / 2, 0);
  if (ridge > 0.3) k.box(alongX ? ridge : 0.22, 0.09, alongX ? 0.22 : ridge, c[0], y0 + h - 0.045, c[2], mat(roofColor, { rough: 0.6 }));
  // Mo'ri
  const m = at(L * 0.62, S * 0.36, 0);
  k.box(0.55, 1.5, 0.55, m[0], y0 + h * 0.6, m[2], mat('#b5694a', { map: 'brick' }));
  k.box(0.7, 0.1, 0.7, m[0], y0 + h * 0.6 + 1.5, m[2], trim);
  return group;
}

/** Yer, ko'cha, yo'laklar va devor. Koordinatalar yer burchagidan. */
export function buildLand(plan, input) {
  const { lotW: W, lotD: D } = input;
  const { house } = plan;
  const group = new Group();
  const ground = (w, d, x, z, y, m) => {
    const g = new PlaneGeometry(w, d);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    const mesh = new Mesh(g, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  ground(400, 400, W / 2, D / 2, -0.03, mat('#a9b98c', { map: 'grass', rough: 1 }));
  ground(W, D, W / 2, D / 2, 0, mat('#86ab5e', { map: 'grass', rough: 1 })).userData.pick = { kind: 'yard' };
  ground(400, 6, W / 2, D + 5, -0.012, mat('#6d7276', { map: 'asphalt', rough: 1 }));
  ground(400, 1.9, W / 2, D + 1.05, 0.004, mat('#cfc8bb', { map: 'paving', rough: 1 }));
  const k = kit(group);
  for (let x = -60; x < 60 + W; x += 4) k.box(1.8, 0.004, 0.12, x, -0.01, D + 5, '#f2f2ee');

  const { gates, paths } = yardPaths(plan, input);
  const stone = mat('#d9cfbd', { map: 'paving', rough: 1 });
  for (const p of paths) ground(p.w, p.d, house.x + p.x + p.w / 2, house.y + p.y + p.d / 2, 0.012, stone);
  // Uy atrofidagi beton yo'lak
  const rim = 0.5;
  ground(house.w + 2 * rim, house.d + 2 * rim, house.x + house.w / 2, house.y + house.d / 2, 0.008, mat('#c4c0b8', { map: 'asphalt', rough: 1 }));

  const entry = plan.floors[0].doors.find((d) => d.a === 'outside');
  const stepMat = mat('#bdb4a4', { map: 'plaster' });
  const ex = house.x + entry.x;
  const ez = house.y + entry.y;
  const out = entry.dir === 'h' ? [0, 1] : [entry.x < house.w / 2 ? -1 : 1, 0];
  for (const [i, h] of [[0, 0.28], [1, 0.15]]) {
    const deep = 0.45 + i * 0.32;
    const [sx, sz] = entry.dir === 'h' ? [1.7, deep] : [deep, 1.7];
    k.box(sx, h, sz, ex + out[0] * (0.2 + deep / 2), 0, ez + out[1] * (0.2 + deep / 2), stepMat);
  }

  // Devor va darvoza
  const wall = mat('#e3d8c3', { map: 'plaster' });
  const cap = mat('#8c5a44');
  const side = (x0, z0, x1, z1, h) => {
    const w = Math.max(0.14, x1 - x0);
    const d = Math.max(0.14, z1 - z0);
    if (Math.max(w, d) < 0.2) return;
    k.box(w, h, d, (x0 + x1) / 2, 0, (z0 + z1) / 2, wall);
    k.box(w + 0.1, 0.06, d + 0.1, (x0 + x1) / 2, h, (z0 + z1) / 2, cap);
  };
  side(0, 0, W, 0, 1.7);
  side(0, 0, 0, D, 1.7);
  side(W, 0, W, D, 1.7);
  const cuts = gates
    .map(([a, b]) => [Math.max(0.15, house.x + a), Math.min(W - 0.15, house.x + b)])
    .sort((a, b) => a[0] - b[0]);
  let x = 0;
  const iron = mat('#3f5a55', { rough: 0.5, metal: 0.3 });
  for (const [a, b] of cuts) {
    side(x, D, a, D, 1.2);
    for (const px of [a, b]) k.box(0.22, 1.75, 0.22, px, 0, D, cap);
    const n = Math.round((b - a) / 0.16);
    for (let i = 1; i < n; i++) k.box(0.03, 1.3, 0.03, a + ((b - a) * i) / n, 0.1, D, iron);
    for (const y of [0.12, 0.75, 1.36]) k.box(b - a, 0.05, 0.05, (a + b) / 2, y, D, iron);
    x = b;
  }
  side(x, D, W, D, 1.2);
  const land = new Group();
  const picks = group.children.filter((m) => m.userData.pick);
  picks.forEach((m) => group.remove(m));
  land.add(...picks, merge(group));
  return land;
}

/** Bitta buyumning 3D ko'rinishi, joyiga qo'yilgan. */
export function buildItem(item) {
  const g = buildModel(item.type, item.color);
  placeItem(g, item);
  g.userData.pick = { kind: 'item', id: item.id };
  g.userData.item = item;
  return g;
}

export function placeItem(g, item) {
  const def = ITEMS[item.type];
  const y = def.place === 'wall' ? def.z : def.place === 'ceiling' ? WALL_H - def.h : 0;
  g.position.set(item.x, item.floor < 0 ? 0 : floorY(item.floor) + y + 0.004, item.y);
  g.rotation.y = (item.rot * Math.PI) / 180;
}

function buildOpening(o, plan, design, clip) {
  const g = o.kind === 'window'
    ? buildWindow(o, design.house.frame, clip)
    : buildDoor(o, design.house.door, o.a === 'outside' ? 0 : 1.45, clip);
  g.position.set(o.x, o.sill, o.y);
  // Tavaqa qaysi xonaga ochiladi: garderob eshigi xona tomonga, qolganlari ichkariga.
  const { rooms } = plan.floors[o.floor];
  const inner = rooms.find((r) => r.id === o.b);
  const to = inner.type === 'closet' ? rooms.find((r) => r.id === o.a) ?? inner : inner;
  const forward = o.dir === 'h' ? to.y + to.d / 2 > o.y : to.x + to.w / 2 > o.x;
  if (o.dir === 'h') g.rotation.y = forward ? 0 : Math.PI;
  else g.rotation.y = forward ? Math.PI / 2 : -Math.PI / 2;
  g.userData.pick = { kind: 'opening', id: o.id };
  return g;
}

/** Uyning o'zi. Koordinatalar uy burchagidan. */
export function buildHouse(plan, design) {
  const { w, d } = plan.house;
  const group = new Group();
  const plinth = new Faces();
  plinth.box(-0.06, -0.06, w + 0.06, d + 0.06, 0, BASE - 0.01);
  group.add(plinth.mesh(mat('#8d8a84', { map: 'stone' })));

  const floors = plan.floors.map((f, k) => {
    const full = new Group();
    const cut = new Group();
    const ceilings = new Group();
    const base = new Group();
    full.add(buildWalls(plan, design, k, null));
    cut.add(buildWalls(plan, design, k, CUT));
    for (const o of design.openings.filter((v) => v.floor === k)) {
      const open = o.kind === 'door' && f.rooms.find((r) => r.id === o.b).type === 'stairs';
      if (!open) {
        full.add(buildOpening(o, plan, design, ''));
        cut.add(buildOpening(o, plan, design, 'clip'));
      }
      if (o.kind === 'door') {
        const sill = new Faces();
        const [ow, od] = o.dir === 'h' ? [o.width, o.thick + 0.02] : [o.thick + 0.02, o.width];
        sill.flat(o.x - ow / 2, o.y - od / 2, o.x + ow / 2, o.y + od / 2, 0.002, 1);
        base.add(sill.mesh(mat(FLOORS.eman.color, { map: 'wood' }), { cast: false }));
      }
    }
    for (const r of f.rooms) {
      const hole = r.type === 'stairs';
      if (!(hole && k > 0)) {
        const { color, texture } = FLOORS[design.rooms[r.id].floor];
        const faces = new Faces();
        faces.flat(r.x, r.y, r.x + r.w, r.y + r.d, 0, 1);
        base.add(faces.mesh(mat(color, { map: texture, rough: texture === 'tile' ? 0.35 : 0.65 }), { cast: false, pick: { kind: 'floor', room: r.id, floor: k } }));
      }
      if (!(hole && k < plan.floors.length - 1)) {
        const faces = new Faces();
        faces.flat(r.x, r.y, r.x + r.w, r.y + r.d, WALL_H, -1);
        ceilings.add(faces.mesh(mat('#fbfaf6', { glow: 0.16 }), { pick: { kind: 'ceiling', room: r.id, floor: k } }));
      }
    }
    const g = new Group();
    g.position.y = floorY(k);
    g.add(base, full, cut, ceilings);
    group.add(g);
    return { group: g, full, cut, ceilings };
  });
  const stairs = buildStairs(plan);
  if (stairs) {
    stairs.position.y = floorY(0);
    group.add(stairs);
  }
  const roof = buildRoof(plan, design);
  roof.position.y = floorY(plan.floors.length - 1) + WALL_H + 0.25;
  group.add(roof);
  return { group, floors, roof };
}

export function disposeTree(root) {
  root.traverse((o) => o.geometry?.dispose());
}
