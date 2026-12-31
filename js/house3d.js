// Reja va dizayndan 3D uy hamda hovlini yig'adi.
import {
  Group, Mesh, InstancedMesh, BufferGeometry, Float32BufferAttribute, PlaneGeometry, Vector3, Matrix4, Quaternion, Color, DoubleSide, TorusGeometry, CylinderGeometry,
} from '../vendor/three.js';
import { PHONE } from './device.js';
import { ITEMS, FLOORS, FACADES, ROOF_KINDS, STEPS, FINISHES, PATHS } from './catalog.js';
import { STOREY, WALL_H, SIDES, sideSpan, wallInfo, openingsOn, stairShape, footprint } from './geometry.js';
import { yardPaths } from './furnish.js';
import { mat, wood, chrome, glass, random, scanned } from './materials.js';
import { buildModel, buildWindow, buildDoor, kit, merge } from './models.js';
import { instance } from './assets.js';
import { tileMat, wallMat } from './tiles.js';
import { STEP } from './works.js';
import { STYLES } from './styles.js';
import { WALLS } from './blocks.js';
import { lightUv, sameLight, BASE } from './gi.js';
import { downlights, hasCove, COVE } from './spots.js';
import { raw, floorMat, tileOf, siteFloor, siteYard, rafters } from './site3d.js';

export { BASE };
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
    // Bo'laklar bir-biriga ozgina kiradi: oralig'idan yorug' chiziq ko'rinmasin
    [t0, t1, y0, y1] = [t0 - 0.0012, t1 + 0.0012, y0 - 0.0012, y1 + 0.0012];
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

  mesh(material, { cast = true, pick = null, light = null } = {}) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    if (light) g.setAttribute('lm', new Float32BufferAttribute(lightUv(...light, this.pos), 2));
    material.shadowSide = DoubleSide; // burchakdan quyosh sizmasin
    const m = new Mesh(g, material);
    m.castShadow = cast;
    m.receiveShadow = true;
    if (pick) m.userData.pick = pick;
    return m;
  }
}

const DONE = STEP.mebel; // uy bitgan
const facadeMat = (h, stage = DONE) => (stage < STEP.fasad ? wallMat(h.wallKind, true) : mat(h.facadeColor, { map: FACADES[h.facade].texture, yard: true }));
const uniq = (list) => [...new Set(list.map((v) => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b);

const membrane = () => mat('#4c7f99', { rough: 0.45 });
const putty = () => mat('#dedbd3', { map: 'boyoq' });
/** Namlangan devor: o'sha g'isht, faqat to'qroq. */
const wet = new Map();
function damp(m) {
  let c = wet.get(m);
  if (!c) {
    c = m.clone();
    c.onBeforeCompile = m.onBeforeCompile;
    if (Object.hasOwn(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey;
    sameLight(m, c);
    wet.set(m, c);
  }
  Object.assign(c, { map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap });
  c.color.copy(m.color).multiplyScalar(0.62);
  return c;
}

/** Xona devorining shu bosqichdagi ko'rinishi: [tayyor, hali tegilmagan]. Ikkinchisi faqat ish ketayotganda. */
function wallLook(room, style, stage, kind, step = null) {
  const bath = room.type === 'bathroom';
  const { texture, tile } = FINISHES[style.finish];
  const last = bath ? tileOf(room, style) : tile ? tileMat(tile, { tint: style.wall }) : mat(style.wall, { map: texture });
  if (stage < STEP.suvoq) return [wallMat(kind)];
  if (step === 'grunt') return [damp(wallMat(kind)), wallMat(kind), 'grunt'];
  if (step === 'mayoq') return [damp(wallMat(kind))];
  if (step === 'styajka') return [raw.plaster()];
  if (bath && stage === STEP.kafel && step) {
    if (step === 'gidro') return [membrane(), raw.plaster(), 'gidro'];
    return step === 'pol' ? [last] : [last, membrane(), step === 'past' ? 'qator' : 'kafel'];
  }
  if (!bath && stage === STEP.malyar && step) {
    if (step === 'shpak') return [putty(), raw.plaster(), 'malyar'];
    return step === 'rang' ? [last, putty(), 'malyar'] : [putty()];
  }
  if (stage === STEP.suvoq) return [raw.plaster(), wallMat(kind), 'suvoq'];
  if (bath) return stage === STEP.kafel ? [last, raw.plaster(), 'kafel'] : [last];
  if (stage < STEP.malyar) return [raw.plaster()];
  return stage === STEP.malyar ? [last, raw.plaster(), 'malyar'] : [last];
}
/** Ish ketayotgan devorning q ulushida qaysi balandliklar tayyor. */
function doneAt(kind, q, i, h) {
  if (kind === 'grunt') return q < 0.62 ? [((i * 5) % 3) * 0.05 - 0.1, h + 1] : [0, 0];
  if (kind === 'gidro') return q < 0.6 ? [-1, h + 1] : [-1, 0.35];
  if (kind === 'qator') return [-1, q < 0.65 ? 0.9 : 0.6];
  if (kind === 'suvoq') return q < 0.58 ? [-1, h + 1] : q < 0.8 ? [-1, h * 0.5] : [0, 0];
  if (kind === 'kafel') return q < 0.45 ? [-1, h + 1] : [-1, Math.max(0, Math.round((h * (1 - (q - 0.45) / 0.45)) / 0.3) * 0.3)];
  return q < 0.55 ? [-1, h + 1] : q < 0.85 ? [h * (q - 0.55) * 2.6 + ((i * 7) % 5) * 0.07, h + 1] : [0, 0];
}
const COLUMN = { grunt: 0.23, gidro: 0.4, qator: 0.3,  suvoq: 0.6, kafel: 0.3, malyar: 0.23 };

/** Fasad ishi: devorning pasti (low) va tepasi (high) qaysi balandlikdan ajraladi. */
function facadeSkin(plan, design, stage, step, k) {
  if (stage !== STEP.fasad || !step) return null;
  const h = design.house;
  const brick = wallMat(h.wallKind, true);
  const foam = mat('#e4dfcb', { map: 'suvoq', yard: true });
  const base = mat('#9a968d', { map: 'suvoq', yard: true });
  const under = WALLS[h.wallKind].lambda > 0.3 ? foam : brick;
  const height = STOREY * (plan.floors.length - 1) + WALL_H;
  const [low, high, share] = { havoza: [brick, brick, 0.5], penoplast: [foam, brick, 0.6], asos: [base, under, 0.62], pardoz: [base, facadeMat(h), 0.42] }[step];
  return { low, high, level: height * share - k * STOREY };
}

/** Bir qavat devorlari. `cut` berilsa, shu balandlikda kesiladi. */
function buildWalls(plan, design, k, cut, stage = DONE, step = null, rising = false) {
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

  // Fasad ikki qismga bo'linishi mumkin: pasti va tepasida har xil qatlam
  const skin = facadeSkin(plan, design, stage, step, k);
  const outer = new Faces();
  const upper = new Faces();
  if (skin) {
    const { wall } = outer;
    outer.wall = (dir, c, a, b, y0, y1, s) => {
      wall.call(outer, dir, c, a, b, y0, Math.min(y1, skin.level), s);
      upper.wall(dir, c, a, b, Math.max(y0, skin.level), y1, s);
    };
  }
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
  // Yonida yaxlit devor tursa, orasidagi yuz chizilmaydi: qirrasi xonaga ingichka chiziq bo'lib chiqadi.
  const at = (x, z) => (x > 0 && x < W && z > 0 && z < D && kind(x, z)) || '';
  const solid = (x, z) => at(x, z).length === 1;
  const gaps = (marks, a, b, blocked) => {
    const out = [];
    for (let i = 0; i < marks.length - 1; i++) {
      const [p, q] = [marks[i], marks[i + 1]];
      if (p < a - 1e-6 || q > b + 1e-6 || blocked((p + q) / 2)) continue;
      if (out.length && out.at(-1)[1] === p) out.at(-1)[1] = q;
      else out.push([p, q]);
    }
    return out;
  };
  const byId = new Map(openings.map(({ o }) => [o.id, o]));
  let runs = [];
  const flush = ({ key, x0, x1, z0, z1 }) => {
    const faces = key[0] === 'e' ? outer : inner;
    const o = byId.get(key.slice(1));
    const near = 1e-3;
    const around = (blocked) => ({
      n: gaps(xs, x0, x1, (t) => blocked(t, z0 - near)), s: gaps(xs, x0, x1, (t) => blocked(t, z1 + near)),
      w: gaps(zs, z0, z1, (t) => blocked(x0 - near, t)), e: gaps(zs, z0, z1, (t) => blocked(x1 + near, t)),
    });
    const open = around(o ? solid : (x, z) => at(x, z).length > 0);
    const put = (y0, y1, free = open, sides = false) => {
      const t = Math.min(y1, top);
      if (t - y0 < 1e-4) return;
      // Xona tomonga qaragan yuzlar ichki materialda, ko'cha tomoni fasadda.
      const face = (outward) => (outward || o ? faces : inner);
      for (const [a, b] of free.n) face(z0 < 1e-3).wall('h', z0, a, b, y0, t, -1);
      for (const [a, b] of free.s) face(z1 > D - 1e-3).wall('h', z1, a, b, y0, t, 1);
      for (const [a, b] of free.w) face(x0 < 1e-3).wall('v', x0, a, b, y0, t, -1);
      for (const [a, b] of free.e) face(x1 > W - 1e-3).wall('v', x1, a, b, y0, t, 1);
      if (sides) return;
      (cut ? cap : faces).flat(x0, z0, x1, z1, t, 1);
      faces.flat(x0, z0, x1, z1, y0, -1);
    };
    if (!o) {
      put(0, full);
      // Teshikning yon yuzi faqat teshik balandligida: tepasidagi devor ichida yashirin yuz qolmaydi
      for (const { o: hole } of openings) put(hole.sill, hole.sill + hole.height, around((x, z) => at(x, z).slice(1) !== hole.id), true);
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
  const bare = stage === STEP.poydevor;
  group.add(outer.mesh(bare ? raw.concrete(true) : skin?.low ?? facadeMat(design.house, stage)));
  if (upper.pos.length) group.add(upper.mesh(skin.high));
  group.add(inner.mesh(bare ? raw.concrete(true) : stage < STEP.suvoq ? wallMat(design.house.wallKind) : stage < STEP.malyar ? raw.plaster() : mat('#efece4', { map: 'boyoq' })));
  if (cut) group.add(cap.mesh(bare ? raw.concrete(true) : rising ? wallMat(design.house.wallKind, true) : mat('#3a3d42', { rough: 0.9 }), { cast: false }));
  if (bare) return group;
  const skirt = new Faces();

  // Har bir xona devorining o'z rangi bor: devor ustidan yupqa qatlam.
  for (const room of rooms) {
    const [material, before, kind] = wallLook(room, design.rooms[room.id], stage, design.house.wallKind, step);
    const h = cut ?? WALL_H;
    const over = cut ? 0 : 0.02; // choklardan yorug'lik sizmasin
    for (const side of Object.keys(SIDES)) {
      const faces = new Faces();
      const rest = new Faces(); // hali ishlov berilmagan qismi
      const { dir } = SIDES[side];
      const sign = side === 'n' || side === 'w' ? 1 : -1;
      const surface = { n: room.y, s: room.y + room.d, w: room.x, e: room.x + room.w }[side] + sign * SKIN;
      const [lo, hi] = sideSpan(room, side);
      const wall = (a, b, y0, y1) => {
        if (!kind) {
          faces.wall(dir, surface, a, b, y0, y1, sign);
          return;
        }
        rest.wall(dir, surface, a, b, y0, y1, sign); // tagida yaxlit turadi, choki ko'rinmaydi
        const step = COLUMN[kind];
        for (let i = Math.floor((a - lo) / step); lo + i * step < b; i++) {
          const [t0, t1] = [Math.max(a, lo + i * step), Math.min(b, lo + (i + 1) * step)];
          const [from, to] = doneAt(kind, ((i + 0.5) * step) / (hi - lo), i, h);
          const [d0, d1] = [Math.min(y1, Math.max(y0, from)), Math.min(y1, Math.max(y0, to))];
          if (d1 > d0) faces.wall(dir, surface + sign * 0.004, t0, t1, d0, d1, sign);
        }
      };
      const holes = openingsOn(design.openings, k, plan.house, room, side)
        .map((o) => ({ o, t: dir === 'h' ? o.x : o.y }))
        .sort((a, b) => a.t - b.t);
      let at = lo;
      // Pol bilan devor orasidagi plintus, eshik oldida uziladi.
      const plinth = (a, b) => {
        if (b - a < 0.02 || room.type === 'bathroom' || room.type === 'stairs') return;
        const [p, q] = sign > 0 ? [surface, surface + 0.014] : [surface - 0.014, surface];
        if (dir === 'h') skirt.box(a, p, b, q, 0, 0.075);
        else skirt.box(p, a, q, b, 0, 0.075);
      };
      let from = lo;
      for (const { o, t } of holes) {
        if (o.sill > 0.08) continue;
        const pad = o.kind === 'door' ? 0.06 : 0;
        plinth(from, t - o.width / 2 - pad);
        from = t + o.width / 2 + pad;
      }
      plinth(from, hi);
      for (const { o, t } of holes) {
        const a = Math.max(lo, t - o.width / 2);
        const b = Math.min(hi, t + o.width / 2);
        wall(at, a, -0.02, h + over);
        // 2 mm ustma-ust tushadi, choklar ko'rinmaydi.
        wall(a - 0.002, b + 0.002, o.sill > 0 ? -0.02 : 0, Math.min(o.sill, h));
        wall(a - 0.002, b + 0.002, o.sill + o.height, h + over);
        at = b;
      }
      wall(at, hi, -0.02, h + over);
      if (dressed(room, design, stage, step) && !cut) {
        const trim = new Faces();
        const strip = (to, a, b, y0, y1, out, back = 0) => {
          const [p, q] = sign > 0 ? [surface + back, surface + out] : [surface - out, surface - back];
          if (dir === 'h') to.box(a, p, b, q, y0, y1);
          else to.box(p, a, q, b, y0, y1);
        };
        if (side === woodSide(plan, design, k, room)) {
          const [panel, seams] = [new Faces(), new Faces()]; // yog'och panel va ortidagi qora choklar
          const top = hasCove(room) ? h - COVE.low : h;
          strip(seams, lo, hi, 0, top, 0.0155); // plintusni ham yopadi
          const n = Math.max(1, Math.round((hi - lo) / 0.9));
          for (let i = 0; i < n; i++) strip(panel, lo + ((hi - lo) * i) / n + 0.003, lo + ((hi - lo) * (i + 1)) / n - 0.003, 0, top, 0.02);
          for (const [f, m] of [[seams, mat('#191512', { rough: 0.9 })], [panel, wood(PANEL)]]) group.add(thin(f.mesh(m, { cast: false, pick: { kind: 'wall', room: room.id, floor: k, side }, light: [plan, k, room, side] })));
        } else {
          // Devor moldingi: eshik va derazalar orasidagi bo'sh joylarda to'rtburchak hoshiyalar
          let t0 = lo;
          for (const { o, t } of [...holes, { o: { width: 0 }, t: hi }]) {
            const [a, b] = [t0 + 0.16, t - o.width / 2 - (o.width ? 0.2 : 0.16)];
            t0 = t + o.width / 2 + 0.04;
            if (b - a < 0.35) continue;
            const n = Math.max(1, Math.round((b - a) / 1.35));
            const w = (b - a - (n - 1) * 0.14) / n;
            for (let i = 0; i < n; i++) {
              const x = a + i * (w + 0.14);
              for (const [y0, y1] of [[0.2, 0.86], [1, h - 0.36]]) {
                for (const [e, out] of [[0, 0.016], [0.018, 0.009]]) {
                  const s = e ? 0.012 : 0.018;
                  strip(trim, x + e, x + w - e, y0 + e, y0 + e + s, out);
                  strip(trim, x + e, x + w - e, y1 - e - s, y1 - e, out);
                  strip(trim, x + e, x + e + s, y0 + e + s, y1 - e - s, out);
                  strip(trim, x + w - e - s, x + w - e, y0 + e + s, y1 - e - s, out);
                }
              }
            }
          }
        }
        if (trim.pos.length) group.add(thin(trim.mesh(material, { cast: false, pick: { kind: 'wall', room: room.id, floor: k, side } }))); // qirralari bo'rtib ko'rinsin: nurni havodan oladi
      }
      const timber = dressed(room, design, stage, step) && !cut && side === woodSide(plan, design, k, room);
      for (const [f, m] of [[faces, timber ? wood(PANEL) : material], [rest, before]]) {
        if (f.pos.length) group.add(f.mesh(m, { cast: false, pick: { kind: 'wall', room: room.id, floor: k, side }, light: [plan, k, room, side] }));
      }
    }
  }
  if (skirt.pos.length && stage >= STEP.pol && !(stage === STEP.pol && step)) group.add(skirt.mesh(mat('#f0efeb', { rough: 0.4 }), { cast: false }));
  return group;
}

const PANEL = '#5a4637';
/** Devorga yopishgan yupqa qatlam: nurni devordan oladi, hisobda esa unga soya solmaydi. */
const thin = (mesh) => {
  mesh.userData.thin = true;
  return mesh;
};
/** Molding va panel faqat shu uslubning o'z devorida: odam boshqa rang yoki ashyo tanlasa, u qanday bo'lsa shunday qoladi. */
function dressed(room, design, stage, step) {
  if (design.style !== 'minimalizm' || (stage ?? 99) < STEP.malyar || (stage === STEP.malyar && step)) return false;
  if (['bathroom', 'kitchen', 'closet', 'boiler', 'laundry', 'stairs'].includes(room.type)) return false;
  const own = STYLES.minimalizm.rooms;
  const look = design.rooms[room.id];
  return look?.finish === 'boyoq' && look.wall === (own[room.type] ?? own.dry).wall;
}
/** Yog'och panelli devor: eshik-derazasiz devorlarning eng uzuni. */
function woodSide(plan, design, k, room) {
  const long = Object.keys(SIDES).filter((s) => !openingsOn(design.openings, k, plan.house, room, s).length).map((s) => [s, sideSpan(room, s)]);
  return long.sort((a, b) => b[1][1] - b[1][0] - (a[1][1] - a[1][0]))[0]?.[0];
}

/** Zina: yo'lakdan ko'tariladi, maydonchada qayriladi va yonidan qaytadi. */
function buildStairs(plan, design, stage, step2 = null) {
  const shape = stairShape(plan);
  if (!shape) return null;
  const { steps, start, landing, tread, width, run, rise } = shape;
  const rough = stage < STEP.eshik || ['quti', 'tavaqa'].includes(step2); // faqat beton zina
  const { step, rail, runner } = rough ? { step: 'beton', rail: 'temir', runner: 'yoq' } : design.stairs;
  const { color, texture, rough: shine = null } = STEPS[step];
  const k = kit();
  const body = mat(color, { map: texture, rough: shine, grain: texture !== 'marmar' });
  const riser = rough ? body : mat('#ece8df', { rough: 0.55 }); // poya old tomoni och
  const fw = width / 2 - 0.05;
  const carpet = { qizil: '#7d1f2b', kulrang: '#77756f', yashil: '#2f5147' }[runner];
  const pile = carpet && mat(carpet, { map: 'jun' });
  const rod = mat('#c79f58', { rough: 0.27, metal: 1 });

  /** Bitta zinapoya: u - o'rtasi, y - usti, z - o'rtasi, dir - qaysi tomonga ko'tariladi. */
  const stepAt = (u, y, z, dir, solid) => {
    if (solid) k.box(fw, y - 0.035, tread, u, 0, z, riser);
    else k.box(fw, rise * 1.6 - 0.035, tread, u, y - rise * 1.6, z, riser);
    k.slab(fw + 0.01, 0.035, tread + 0.025, u, y - 0.035, z - dir * 0.0125, body, 0.008);
    if (pile) {
      k.box(0.7, 0.009, tread + 0.03, u, y - 0.001, z - dir * 0.015, pile);
      k.box(0.7, rise + 0.004, 0.009, u, y - rise, z - dir * (tread / 2 + 0.028), pile);
      k.box(0.78, 0.012, 0.012, u, y - rise + 0.012, z - dir * (tread / 2 + 0.036), rod);
    }
  };
  for (let i = 0; i < steps; i++) {
    const z = start + tread * (i + 0.5);
    stepAt(-width / 4, rise * (i + 1), z, 1, true);
    stepAt(width / 4, STOREY - rise * i, z, -1, false);
  }
  const far = start + run + landing / 2;
  k.box(width, rise - 0.035, landing, 0, STOREY / 2 - rise, far, riser);
  k.slab(width, 0.035, landing, 0, STOREY / 2 - 0.035, far, body, 0.006);
  if (pile) k.box(width / 2 + 0.7, 0.009, 0.7, 0, STOREY / 2 - 0.001, far, pile);

  const set = () => {
    merge(k.group);
    const p = shape.at(0, 0);
    k.group.position.set(p.x, 0, p.y);
    k.group.rotation.y = shape.turn;
    k.group.userData.pick = { kind: 'stairs' };
    return k.group;
  };
  if (rough || step2 === 'zina') return set();

  // Panjara va tutqich
  const metal = { temir: mat('#17181a', { rough: 0.45, metal: 0.6 }), oltin: rod, shisha: chrome() }[rail];
  const bar = metal ?? wood('#8d6844');
  const grip = { yogoch: body, temir: wood('#5d402b'), oltin: rod, shisha: chrome() }[rail];
  const tilt = Math.atan2(STOREY / 2, run);
  const long = Math.hypot(run, STOREY / 2);
  const post = (x, y, z, h = 0.9) => {
    if (rail === 'yogoch') k.slab(0.034, h, 0.034, x, y, z, bar, 0.005);
    else k.cyl(rail === 'temir' ? 0.008 : 0.01, h, x, y, z, bar);
    if (rail === 'oltin') for (const [r, q] of [[0.024, 0.3], [0.032, 0.45], [0.024, 0.6]]) k.ball(r, x, y + q * h * 1.05, z, bar);
    if (rail === 'temir') k.slab(0.03, 0.03, 0.03, x, y + h * 0.5, z, bar, 0.004);
  };
  const newel = (x, y, z) => {
    if (rail === 'yogoch') {
      k.slab(0.085, 1.02, 0.085, x, y, z, bar, 0.01);
      k.ball(0.055, x, y + 1.06, z, bar);
    } else {
      k.cyl(0.02, 0.98, x, y, z, bar);
      k.ball(0.034, x, y + 1, z, bar);
    }
  };
  for (const s of [-1, 1]) {
    const x = s * 0.045;
    const at = (z) => (s < 0 ? ((z - start) / run) * (STOREY / 2) : STOREY - ((z - start) / run) * (STOREY / 2));
    if (rail === 'shisha') {
      // Qiya shisha: ikki uchi tik parallelogramm
      const g = new Faces();
      for (const n of [-1, 1]) {
        const xx = x + n * 0.006;
        const pts = [[xx, at(start) + 0.12, start], [xx, at(start + run) + 0.12, start + run], [xx, at(start + run) + 0.9, start + run], [xx, at(start) + 0.9, start]];
        g.poly(pts, [n, 0, 0], pts.map((p) => [p[2], p[1]]));
      }
      k.group.add(g.mesh(glass(), { cast: false }));
      for (const q of [0.12, 0.5, 0.88]) k.cyl(0.013, 0.86, x, at(start + run * q) + 0.02, start + run * q, chrome());
    } else {
      const count = steps * 2;
      for (let i = 0; i < count; i++) {
        const z = start + (run * (i + 0.5)) / count;
        const foot = s < 0 ? rise * (Math.floor(i / 2) + 1) : STOREY - rise * Math.floor(i / 2);
        post(x, foot, z, at(z) + 0.9 - foot);
      }
    }
    k.slab(0.06, 0.045, long + 0.04, x, (at(start) + at(start + run)) / 2 + 0.88, start + run / 2, grip, 0.016).rotation.x = s * tilt;
    // Devor tomondagi tutqich
    const wall = s * (width / 2 - 0.07);
    k.slab(0.045, 0.045, long, wall, (at(start) + at(start + run)) / 2 + 0.86, start + run / 2, grip, 0.016).rotation.x = s * tilt;
    for (const q of [0.1, 0.5, 0.9]) k.box(0.07, 0.014, 0.014, s * (width / 2 - 0.035), at(start + run * q) + 0.86, start + run * q, bar);
  }
  newel(-0.045, 0, start - 0.05);
  newel(0, STOREY / 2, start + run + 0.05);
  newel(0.045, STOREY, start - 0.05);
  // Ikkinchi qavatda zina bo'shlig'i oldidagi to'siq
  const w = width / 2 - 0.02;
  for (let i = 0; i < 7; i++) post(-0.12 - ((i + 0.5) / 7) * (w - 0.1), STOREY, start - 0.2, 0.88);
  k.slab(w, 0.045, 0.06, -w / 2, STOREY + 0.87, start - 0.2, grip, 0.016);
  return set();
}

const roofMat = ({ roofKind = 'profnastil', roofColor }, double = false) => {
  const { texture, metal = 0 } = ROOF_KINDS[roofKind];
  return mat(roofColor, { map: texture, metal, double, yard: true });
};
/** Tom teksturalarini oldindan yuklaydi: tur almashtirilganda tom bir lahza qorayib qolmasin. */
export const warmRoofs = () => { for (const [roofKind, { color }] of Object.entries(ROOF_KINDS)) roofMat({ roofKind, roofColor: color }); };
function buildRoof(plan, design, stage, step = null, chimney = true) {
  const { w, d } = plan.house;
  const { roof, roofColor } = design.house;
  const group = new Group();
  const y = 0;
  const over = 0.55;
  const cover = roofMat(design.house);
  const trim = mat('#e9e5dc', { rough: 0.7, yard: true });

  if (roof === 'tekis') {
    if (step) {
      // Tekis tom qatlamlari: bug' to'siq, issiq saqlagich, rulon qoplama
      const slab = new Faces();
      slab.box(-0.1, -0.1, w + 0.1, d + 0.1, y, y + 0.03);
      group.add(slab.mesh(mat('#26282b', { rough: 0.5, yard: true })));
      const rim = new Faces();
      for (const [x0, z0, x1, z1] of [[-0.15, -0.15, w + 0.15, 0.05], [-0.15, d - 0.05, w + 0.15, d + 0.15], [-0.15, 0.05, 0.05, d - 0.05], [w - 0.05, 0.05, w + 0.15, d - 0.05]]) rim.box(x0, z0, x1, z1, y, y + 0.5);
      group.add(rim.mesh(wallMat(design.house.wallKind, true)));
      const k = kit(group);
      if (step !== 'bug') {
        const foam = mat('#d9c98f', { rough: 0.9, yard: true });
        for (let z = 0.08, i = 0; z < d - 0.1; z += 0.6, i++) for (let x = 0.08 - (i % 2) * 0.6; x < w * (step === 'issiq' ? 0.68 : 1) - 0.08; x += 1.2) {
          const [a, b] = [Math.max(0.06, x), Math.min(w - 0.06, x + 1.19)];
          const deep = Math.min(0.59, d - 0.06 - z);
          if (b > a && deep > 0.05) k.box(b - a, 0.1, deep, (a + b) / 2, y + 0.03, z + deep / 2, foam);
        }
      }
      if (step === 'rulon') {
        for (let z = 0.06, i = 0; z < d * 0.62; z += 0.95, i++) k.box(w - 0.12, 0.012 + (i % 2) * 0.004, 1, w / 2, y + 0.13, z + 0.5, mat(roofColor, { map: 'beton', yard: true }));
      }
      return merge(group);
    }
    const body = new Faces();
    body.box(-0.15, -0.15, w + 0.15, d + 0.15, y, y + 0.2);
    for (const [x0, z0, x1, z1] of [[-0.15, -0.15, w + 0.15, 0.05], [-0.15, d - 0.05, w + 0.15, d + 0.15], [-0.15, 0.05, 0.05, d - 0.05], [w - 0.05, 0.05, w + 0.15, d - 0.05]]) {
      body.box(x0, z0, x1, z1, y + 0.2, y + 0.65);
    }
    group.add(body.mesh(mat(roofColor, { map: 'beton', yard: true })));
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
  if (step) {
    const frame = kit(group);
    const plate = new Faces();
    plate.box(-0.05, -0.05, w + 0.05, d + 0.05, y - 0.02, y);
    group.add(plate.mesh(raw.concrete(true)));
    for (const s of [0.55, S - 0.55]) {
      const [a, b] = [at(0.4, s, y0 - 0.06), at(L - 0.4, s, y0 - 0.06)];
      frame.box(Math.max(0.12, Math.abs(b[0] - a[0])), 0.1, Math.max(0.12, Math.abs(b[2] - a[2])), (a[0] + b[0]) / 2, y0 - 0.1, (a[2] + b[2]) / 2, raw.pine());
    }
    rafters(frame, { L, S, h, y0, hip: roof === 'shatyor', at, whole: true, battens: step !== 'stropila' });
    if (step !== 'stropila') {
      // Plyonka: orqa nishab to'liq, oldingisi yarmigacha
      const film = new Faces();
      const up = (s, l0, l1, q0, q1) => {
        const p = (l, q) => { const e = inset * q; return at(Math.min(L - e, Math.max(e, l)), s ? S - (S / 2) * q : (S / 2) * q, y0 + h * q - 0.012); };
        film.poly([p(l0, q0), p(l1, q0), p(l1, q1), p(l0, q1)], vec(0, s ? nh : -nh, ny), [[l0, q0], [l1, q0], [l1, q1], [l0, q1]]);
      };
      up(0, 0, L, 0, 1);
      up(1, 0, L, 0, step === 'qoplama' ? 1 : 0.55);
      if (step === 'qoplama') {
        // Qoplama pastdan tepaga: to'rt tomonda ham yarmigacha chiqqan
        const tin = new Faces();
        const top = 0.52;
        for (const s of [0, 1]) {
          const p = (l, q) => at(l, s ? S - (S / 2) * q : (S / 2) * q, y0 + h * q + 0.045);
          tin.poly([p(0, 0), p(L, 0), p(L - inset * top, top), p(inset * top, top)], vec(0, s ? nh : -nh, ny), [[0, 0], [L, 0], [L - inset * top, slope * top], [inset * top, slope * top]]);
        }
        if (inset) for (const e of [0, 1]) {
          const p = (s, q) => at(e ? L - inset * q : inset * q, s, y0 + h * q + 0.045);
          tin.poly([p(0, 0), p(S, 0), p(S - inset * top, top), p(inset * top, top)], vec(e ? nh : -nh, 0, ny), [[0, 0], [S, 0], [S - inset * top, slope * top], [inset * top, slope * top]]);
        }
        group.add(tin.mesh(roofMat(design.house, true)));
      }
      group.add(film.mesh(mat('#8ea3b5', { rough: 0.5, double: true, yard: true })));
    }
    return merge(group);
  }
  const cov = new Faces();
  for (const s of [0, 1]) {
    if (s && stage === STEP.tom) {
      // Old nishabning yarmi hali ochiq: yog'ochi ko'rinib turadi
      cov.poly([at(0, S, y0), at(L / 2, S, y0), at(L / 2, S / 2, y0 + h), at(inset, S / 2, y0 + h)], vec(0, nh, ny), [[0, 0], [L / 2, 0], [L / 2, slope], [inset, slope]]);
      continue;
    }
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
  group.add(cov.mesh(roof === 'shatyor' && stage !== STEP.tom ? cover : roofMat(design.house, true)));
  if (ends.pos.length) group.add(ends.mesh(facadeMat(design.house, stage)));
  const eave = new Faces();
  eave.box(-over, -over, w + over, d + over, y, y0 - 0.002);
  group.add(eave.mesh(trim));
  const k = kit(group);
  if (stage === STEP.tom) {
    const frame = kit();
    rafters(frame, { L, S, h, y0, hip: roof === 'shatyor', at });
    group.add(merge(frame.group));
  }
  // Tepa qirra
  const ridge = L - 2 * inset;
  const c = at(L / 2, S / 2, 0);
  if (ridge > 0.3) k.box(alongX ? ridge : 0.22, 0.09, alongX ? 0.22 : ridge, c[0], y0 + h - 0.045, c[2], mat(roofColor, { rough: 0.8, yard: true }));
  if (!chimney) return group;
  // Mo'ri
  const m = at(L * 0.62, S * 0.36, 0);
  k.box(0.55, 1.5, 0.55, m[0], y0 + h * 0.6, m[2], mat('#8a5542', { map: 'gisht', yard: true, grain: false }));
  k.box(0.7, 0.1, 0.7, m[0], y0 + h * 0.6 + 1.5, m[2], trim);
  return group;
}

/** Hovlidagi haqiqiy maysa: minglab mayda o't barglari. */
function grass({ lotW: W, lotD: D }, lawn) {
  const rnd = random(77);
  const pos = [];
  const nor = [];
  for (let i = 0; i < 9; i++) {
    const a = rnd() * 6.28;
    const [bx, bz] = [(rnd() - 0.5) * 0.24, (rnd() - 0.5) * 0.24];
    const [dx, dz] = [Math.cos(a) * 0.006, Math.sin(a) * 0.006];
    const h = 0.05 + rnd() * 0.05;
    pos.push(bx - dx, 0, bz - dz, bx + dx, 0, bz + dz, bx + Math.sin(a) * h * 0.5, h, bz - Math.cos(a) * h * 0.5);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); // yer bilan bir xil yoritiladi
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const want = Math.min(small ? 7000 : 24000, Math.round(W * D * (small ? 25 : 80)));
  const [hue, wide, light] = { rulon: [0.225, 0.05, 0.17], urug: [0.215, 0.07, 0.18], oddiy: [0.17, 0.09, 0.2] }[lawn];
  const mesh = new InstancedMesh(g, mat('#ffffff', { rough: 0.75, double: true, yard: true }), want);
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const c = new Color();
  let n = 0;
  for (let i = 0; i < want; i++) {
    const x = 0.12 + rnd() * (W - 0.24);
    const z = 0.12 + rnd() * (D - 0.24);
    const tall = 0.7 + rnd() * 0.7;
    m.compose(new Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * 6.28), new Vector3(1.2, tall, 1.2));
    mesh.setMatrixAt(n, m);
    c.setHSL(hue + rnd() * wide, 0.42 + rnd() * 0.15, light + rnd() * 0.12);
    mesh.setColorAt(n, c);
    n++;
  }
  mesh.count = n;
  mesh.name = 'grass';
  mesh.userData.grass = { all: mesh.instanceMatrix.array.slice(0, n * 16), colors: mesh.instanceColor.array.slice(0, n * 3), n };
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  return mesh;
}

// Tagida maysa o'smaydigan buyumlar: suv, pol yoki tosh yotadi
const HARD = ['garaj', 'ikkiGaraj', 'navis', 'kattaHovuz', 'hovuz', 'spa', 'favvora', 'pergola', 'issiqxona', 'tomorqa', 'toshBog', 'mangal', 'mashina', 'yashilDevor'];
/** Maysani uy, yo'lak va og'ir buyumlar o'rnidan olib tashlaydi. */
export function trimGrass(mesh, plan, input, items, { porch, roads }) {
  const { house } = plan;
  const cut = items.filter((i) => HARD.includes(i.type)).map(footprint);
  if (porch) cut.push({ x: -0.55, y: -0.55, w: house.w + 1.1, d: house.d + 1.1 });
  if (roads) cut.push(...yardPaths(plan, input).paths.map((p) => ({ x: p.x - 0.05, y: p.y - 0.05, w: p.w + 0.1, d: p.d + 0.1 })));
  const { all, colors, n } = mesh.userData.grass;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const [x, z] = [all[i * 16 + 12] - house.x, all[i * 16 + 14] - house.y];
    if (cut.some((b) => x > b.x && x < b.x + b.w && z > b.y && z < b.y + b.d)) continue;
    for (let q = 0; q < 16; q++) mesh.instanceMatrix.array[count * 16 + q] = all[i * 16 + q];
    for (let q = 0; q < 3; q++) mesh.instanceColor.array[count * 3 + q] = colors[i * 3 + q];
    count++;
  }
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
}

const LANE = 9; // ko'chaning eni: bir devordan ikkinchisigacha

/** x bo'ylab uzun buyum 16 metrdan bo'laklab qo'yiladi: juda cho'ziq uchburchak devor orasidan chiziq bo'lib ko'rinadi. */
function long(k, w, h, d, x, y, z, m) {
  const n = Math.ceil(w / 16);
  for (let i = 0; i < n; i++) k.box(w / n, h, d, x - w / 2 + (w * (i + 0.5)) / n, y, z, m);
}

/** Temir darvoza: pastida bo'rtma panellar, tepasida temirchi naqshi. z - ko'cha chizig'i, pillar - ustun, fine - yaqindan ko'rinadi. */
function darvoza(k, x, wide, z, iron, gold, pillar, h = 2.45, fine = false) {
  const stone = mat('#b9b2a5', { map: 'beton', yard: true });
  for (const px of [x - 0.13, x + wide + 0.13]) {
    k.box(0.34, h + 0.25, 0.4, px, 0, z, pillar);
    k.box(0.4, 0.36, 0.46, px, 0, z, stone);
    k.box(0.44, 0.07, 0.5, px, h + 0.25, z, stone);
    k.box(0.34, 0.05, 0.4, px, h + 0.32, z, stone);
  }
  const leaves = wide > 1.6 ? 2 : 1;
  const w = wide / leaves;
  const top = h - 0.12;
  for (let i = 0; i < leaves; i++) {
    const c = x + (i + 0.5) * w;
    const wid = w - 0.03;
    k.box(wid, top - 0.06, 0.012, c, 0.06, z, iron); // tunuka
    for (const y of [0.06, 0.92, 1.62, top - 0.05]) k.box(wid, 0.055, 0.06, c, y, z, iron);
    for (const e of [-1, 1]) k.box(0.055, top - 0.06, 0.06, c + e * (wid / 2 - 0.0275), 0.06, z, iron);
    // Pastki bo'rtma panellar
    const n = leaves === 2 ? 2 : 1;
    const pw = (wid - 0.11) / n;
    for (let j = 0; j < n; j++) {
      const px = c - wid / 2 + 0.055 + pw * (j + 0.5);
      for (const [y, ph] of [[0.16, 0.71], [1.02, 0.55]]) for (const e of fine ? [0, 1, 2] : [0]) k.box(pw - 0.12 - e * 0.07, ph - e * 0.07, 0.03 + e * 0.014, px, y + e * 0.035, z, iron);
    }
    if (!fine) continue;
    // Yuqorisi: tik chiviqlar, halqalar va nayza uchlari
    const [y0, y1] = [1.675, top - 0.05];
    const bars = Math.round((wid - 0.1) / 0.125);
    for (let j = 1; j < bars; j++) {
      const bx = c - wid / 2 + 0.05 + ((wid - 0.1) * j) / bars;
      k.box(0.014, y1 - y0, 0.014, bx, y0, z + 0.022, iron);
      k.box(0.012, 0.1, 0.012, bx, top, z, iron);
      k.add(new CylinderGeometry(0.001, 0.017, 0.07, 4), gold, bx, top + 0.13, z);
    }
    for (let j = 0; j < bars; j++) k.add(new TorusGeometry(0.048, 0.007, 6, 20), j % 2 ? iron : gold, c - wid / 2 + 0.05 + ((wid - 0.1) * (j + 0.5)) / bars, (y0 + y1) / 2, z + 0.03);
    // Tutqich va qulf
    const hx = c + (leaves === 2 ? (i ? -1 : 1) : 1) * (wid / 2 - 0.1);
    k.box(0.05, 0.24, 0.012, hx, 0.96, z + 0.036, gold);
    k.box(0.022, 0.022, 0.05, hx, 1.12, z + 0.06, gold);
    k.box(0.13, 0.02, 0.02, hx - Math.sign(hx - c) * 0.045, 1.121, z + 0.085, gold);
  }
}

/** Suvoqli fasad bezagi: burchak toshlari, karniz, deraza va eshik hoshiyasi. Bitta qavat uchun, y qavat polidan. */
function fasadBezak(plan, design, floor) {
  const { w, d } = plan.house;
  const k = kit();
  const stone = mat('#ddd5c6', { map: 'suvoq', yard: true });
  const last = floor === plan.floors.length - 1;
  const top = WALL_H + (last ? 0.22 : 0.2);
  const ring = (y, h, out) => {
    for (const z of [0, d]) k.box(w + out * 2, h, out * 2, w / 2, y, z, stone);
    for (const x of [0, w]) k.box(out * 2, h, d - out * 2, x, y, d / 2, stone);
  };
  if (last) {
    ring(top - 0.3, 0.07, 0.035);
    ring(top - 0.14, 0.14, 0.07);
  } else ring(top - 0.06, 0.16, 0.05);
  // Burchak toshlari: uzun va kaltasi navbat bilan
  for (let i = 0, y = 0.01; y < top - 0.55; i++, y += 0.31) {
    const [a, b] = i % 2 ? [0.5, 0.32] : [0.32, 0.5];
    for (const [x, sx] of [[0, 1], [w, -1]]) for (const [z, sz] of [[0, 1], [d, -1]]) {
      k.box(a, 0.285, 0.05, x + sx * (a / 2 - 0.025), y, z, stone);
      k.box(0.05, 0.285, b, x, y, z + sz * (b / 2 - 0.025), stone);
    }
  }
  for (const o of design.openings) {
    if (o.floor !== floor || (o.a !== 'outside' && o.b !== 'outside')) continue;
    const flat = o.dir === 'h';
    const face = flat ? (o.y < d / 2 ? 0 : d) : o.x < w / 2 ? 0 : w;
    const t = flat ? o.x : o.y;
    const bar = (bw, bh, out, c, y) => (flat ? k.box(bw, bh, out * 2, c, y, face, stone) : k.box(out * 2, bh, bw, face, y, c, stone));
    const f = 0.13;
    const up = o.sill + o.height;
    for (const e of [-1, 1]) bar(f, o.height, 0.03, t + e * (o.width / 2 + f / 2), o.sill);
    bar(o.width + f * 2, f, 0.03, t, up);
    bar(o.width + f * 2 + 0.1, 0.05, 0.075, t, up + f);
    bar(0.17, f + 0.08, 0.055, t, up - 0.02); // qulf tosh
    if (o.sill > 0.2) bar(o.width + f * 2 + 0.08, 0.07, 0.085, t, o.sill - 0.075);
  }
  return merge(k.group);
}

/** Atrofdagi mahalla: qo'shni uylar, devorlar va daraxtlar. Ko'cha narigi tomoni faqat ichkaridan ko'rinadi. */
function around({ lotW: W, lotD: D }) {
  const rnd = random(5);
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const spots = {}; // tomon va tur bo'yicha: kamera orqasidagilar umuman chizilmaydi
  const plant = (part, x, z, size = 1) => {
    if (small && rnd() < 0.5) return;
    const m = new Matrix4().makeRotationY(rnd() * 6.28);
    const s = size * (1 + rnd() * 0.6);
    m.scale(new Vector3(s * 1.15, s, s * 1.15)).setPosition(x, -0.03, z);
    const name = ['daraxtUzoq', 'daraxt2Uzoq', 'daraxt2Uzoq', 'archaUzoq'][Math.floor(rnd() * 4)];
    (spots[`${name}|${part}`] ??= []).push(m);
  };
  const blocks = {}; // tomonlar bo'yicha: ko'rinmaydigani chizilmaydi
  const block = (part) => (blocks[part] ??= kit());
  const glassy = mat('#26323a', { rough: 0.06, metal: 0.55, yard: true });
  const wall = mat('#cfc5b1', { map: 'suvoq', yard: true });
  const cap = mat('#7d5140', { map: 'gisht', yard: true });
  const beton = mat('#9a968d', { map: 'beton', yard: true });
  const hedge = (k, w, d, x, z) => {
    long(k, w, 2, d, x, 0, z, wall);
    long(k, w + 0.05, 0.4, d + 0.05, x, 0, z, beton);
    long(k, w + 0.1, 0.06, d + 0.1, x, 2, z, cap);
  };
  const gateMats = ['#3b2a20', '#24382f', '#2c3f55', '#4a2a24'].map((c) => mat(c, { rough: 0.45, metal: 0.45, yard: true }));
  const gold = mat('#a5824a', { rough: 0.4, metal: 0.6, yard: true });
  const post = mat('#6b4a30', { map: 'yogoch', yard: true });
  const soil = mat('#6d5641', { map: 'suvoq', yard: true, grain: false });
  const rows = mat('#465a2c', { map: 'maysa', yard: true });
  const paints = ['#c9b694', '#d8cfbe', '#cdbfae', '#b98f63', '#d9d2c3', '#c2a37a'];
  const kinds = ['profnastil', 'profnastil', 'profnastil', 'shifer', 'shifer', 'metcher'];
  /**
   * O'zbekcha hovli: uy ko'cha chizig'iga taqalgan, yonida baland devor va temir darvoza,
   * ichkarida ayvon, yon qanot va bog'. face: ko'cha qaysi tomonda (1 yoki -1), left: uy hovlining chap chetida.
   */
  const home = (part, x0, z0, face, left, near = true) => {
    const k = block(part);
    const at = (t) => (face > 0 ? z0 + D - t : z0 + t); // t - ko'chadan ichkariga, metr
    const slab = (x, w, t0, t1, y, h, m) => k.box(w, h, t1 - t0, x + w / 2, y, (at(t0) + at(t1)) / 2, m);
    const w = Math.min(W * 0.62, 8 + rnd() * 3.5);
    const deep = Math.min(D * 0.36, 6 + rnd() * 1.5);
    const x = left ? x0 + 0.05 : x0 + W - w - 0.05;
    const two = rnd() < 0.16;
    const h = two ? 6.2 : 3.3 + rnd() * 0.3;
    const paint = mat(pick(paints), { map: rnd() < 0.25 ? 'gisht' : 'suvoq', yard: true });
    const frame = mat(pick(['#e4e2dc', '#e4e2dc', '#4a3222']), { rough: 0.5, yard: true });
    const window = (cx, y, t, out) => {
      slab(cx - 0.7, 1.4, t - 0.05, t + 0.05, y, 1.5, frame);
      for (const e of [-0.33, 0.33]) slab(cx + e - 0.28, 0.56, t - 0.06 * out - 0.01, t + 0.06 * out + 0.01, y + 0.1, 1.3, glassy);
    };
    slab(x, w, 0, deep, 0, h, paint);
    slab(x - 0.03, w + 0.06, -0.04, deep + 0.04, 0, 0.45, beton);
    const n = Math.max(2, Math.floor(w / 3));
    for (let y = 1.25; y < h - 1; y += 3) for (let i = 0; i < n; i++) for (const t of [0, deep]) window(x + ((i + 0.5) * w) / n, y, t, 1);
    const kind = pick(kinds);
    const roofColor = kind === 'shifer' ? pick(['#8b8d8a', '#7d7f7b']) : pick(['#5b3426', '#5a2f24', '#2f4a39', '#24507a', '#55595d']);
    const lid = (rx, rw, t0, t1, y, shape) => {
      const roof = buildRoof({ house: { w: rw, d: t1 - t0 } }, { house: { roof: shape, roofKind: kind, roofColor, facade: 'suvoq', facadeColor: '#c9b694' } }, DONE, null, false);
      roof.position.set(rx, y, Math.min(at(t0), at(t1)));
      k.group.add(roof);
    };
    lid(x, w, 0, deep, h, pick(['ikkiNishab', 'ikkiNishab', 'shatyor']));
    // Ayvon: hovli tomonda ustunli soyabon
    const eave = roofMat({ roofKind: kind, roofColor }, true);
    slab(x, w, deep, deep + 2, 2.75, 0.09, eave);
    if (near) for (let i = 0; i < 4; i++) slab(x + 0.15 + (i * (w - 0.42)) / 3, 0.12, deep + 1.8, deep + 1.92, 0, 2.75, post);
    // Yon qanot: oshxona va xo'jalik xonalari devor bo'ylab ichkariga ketadi
    const wing = 3.6 + rnd() * 0.8;
    const wx = left ? x0 + 0.05 : x0 + W - wing - 0.05;
    const end = Math.min(D - 1, deep + 2 + D * (0.24 + rnd() * 0.16));
    slab(wx, wing, deep + 2, end, 0, 2.8, paint);
    lid(wx, wing, deep + 2, end, 2.8, 'ikkiNishab');
    // Ko'cha devori va darvoza
    const [g0, g1] = left ? [x + w, x0 + W] : [x0, x];
    const gate = 3.3;
    const gx = left ? g0 + 0.25 : g1 - gate - 0.25;
    const iron = pick(gateMats);
    slab(left ? gx + gate : g0, left ? g1 - gx - gate : gx - g0, -0.08, 0.08, 0, 2.2, wall);
    slab(left ? gx + gate : g0, left ? g1 - gx - gate : gx - g0, -0.13, 0.13, 2.2, 0.06, cap);
    darvoza(k, gx, gate, at(0), iron, gold, paint);
    slab(gx - 0.2, gate + 0.4, -0.55, 0.45, 2.75, 0.07, eave);
    // Hovlining o'rtasi beton, ichkarisi ekin yeri
    slab(x0 + 0.1, W - 0.2, 0.1, deep + 7, -0.02, 0.035, beton);
    slab(x0 + 0.1, W - 0.2, deep + 7, D - 0.1, -0.02, 0.03, soil);
    if (near) for (let t = deep + 7.6; t < D - 0.8; t += 0.9) slab(left ? wx + wing + 0.4 : x0 + 0.5, W - wing - 0.9, t, t + 0.45, 0, 0.09, rows);
    // Bog': o'rik, gilos, tok
    for (let i = 0; i < (part[0] === 'o' ? 1 : 3); i++) plant(part, (left ? x0 + W * 0.55 : x0 + 1.5) + rnd() * (W * 0.45 - 1.5), Math.min(at(deep + 3.5), at(D - 1.5)) + rnd() * Math.max(0, D - deep - 5), 0.55 + rnd() * 0.3);
  };
  const reach = Math.ceil((PHONE ? 30 : small ? 45 : 70) / W);
  for (let i = -reach; i <= reach; i++) {
    const x0 = i * W;
    const far = Math.abs(i) > 2; // uzoqdagilari ichkaridan ko'rinmaydi
    const side = i < 0 ? 'l' : 'r';
    const part = far ? `c${side}` : side;
    const back = far ? part : `b${side}`;
    if (i) {
      home(part, x0, 0, 1, Math.abs(i) === 1 ? i < 0 : rnd() < 0.5, !far); // yonimizdagi uy bizdan narigi chetda
      hedge(block(part), 0.14, D, x0 + (i < 0 ? 0 : W), D / 2);
    }
    home(back, x0, -D, -1, rnd() < 0.5, false);
    hedge(block(back), 0.14, D, x0, -D / 2);
    // Orqadagi ko'chaning narigi tomoni
    if (!small) home(`c${side}`, x0 + W * 0.3, -2 * D - 7, 1, rnd() < 0.5, false);
    if (!far) home(`o${side}`, x0, D + LANE, -1, rnd() < 0.5);
    if (Math.abs(i) < 4) home('ofar', x0 + W * 0.4, 2 * D + LANE + 4, -1, rnd() < 0.5, false);
  }
  // Ko'cha bo'ylab daraxt, simyog'och va sariq gaz quvuri. O'z uyimiz oldi ochiq qoladi.
  const pole = mat('#a3a097', { map: 'beton', yard: true });
  const wire = mat('#1d1f20', { rough: 0.7, yard: true });
  const gas = mat('#d3a62a', { rough: 0.5, yard: true });
  for (const s of [-1, 1]) {
    const part = s < 0 ? 'l' : 'r';
    const from = s < 0 ? -1.5 : W + 1.5;
    for (let i = 0; i < (small ? 5 : 9); i++) {
      const [x, size] = [from + s * (1.2 + i * 5.2), 0.62 + rnd() * 0.25];
      for (let n = 0; n < (small ? 1 : 2); n++) plant(part, x, D + 1.75, size); // ikki shox-shabba ustma-ust: quyuq bo'ladi
    }
    const k = block(part);
    long(k, 48, 0.055, 0.055, from + s * 24, 2.42, D + 0.16, gas);
    for (let i = 0; i <= 8; i++) k.box(0.04, 2.42, 0.04, from + s * i * 6, 0, D + 0.16, gas);
    for (let i = 0; i < 2; i++) {
      const px = from + s * (4 + i * 26);
      block('ol').box(0.2, 7.5, 0.2, px, 0, D + LANE - 0.7, pole);
      block('ol').box(0.08, 0.08, 1.3, px, 6.9, D + LANE - 0.7, pole);
    }
  }
  const span = W + 11;
  for (const z of [-0.5, 0.5]) {
    // Sim ozgina osilib turadi
    const n = 10;
    for (let i = 0; i < n; i++) {
      const sag = (t) => 6.95 - 0.55 * 4 * t * (1 - t);
      const [a, b] = [i / n, (i + 1) / n];
      block('ol').box(span / n + 0.02, 0.018, 0.018, -5.5 + span * ((a + b) / 2), (sag(a) + sag(b)) / 2, D + LANE - 0.7 + z, wire);
    }
  }
  const wide = (2 * reach + 1) * W;
  hedge(block('bl'), wide, 0.14, W / 2, -D);
  // Olisda daraxtzor: ufq yalang bo'lib qolmaydi
  for (let i = 0; i < (small ? 24 : 70); i++) {
    const a = Math.PI * (0.96 + 1.08 * (i / 70) * (small ? 70 / 24 : 1));
    const r = 82 + rnd() * 45;
    plant(a < Math.PI * 1.5 ? 'f1' : 'f2', W / 2 + Math.cos(a) * r, D / 2 + Math.sin(a) * r, 1.5 + rnd());
  }
  for (let i = 0; i < (small ? 12 : 34); i++) {
    const a = Math.PI * (0.06 + (0.88 * i) / (small ? 12 : 34));
    plant('ofar', W / 2 + Math.cos(a) * (88 + rnd() * 35), D / 2 + Math.sin(a) * (88 + rnd() * 35), 1.5 + rnd());
  }
  const inside = { o: 'walk', c: 'outside', f: 'outside' }; // qaysi ko'rinishda kerak
  const list = Object.entries(blocks).map(([part, k]) => {
    const g = merge(k.group);
    Object.assign(g.userData, { far: true, only: inside[part[0]] });
    return g;
  });
  for (const [key, places] of Object.entries(spots)) {
    const [name, part] = key.split('|');
    const g = instance(name, (m) => scanned(m, { yard: true }));
    if (!g || !places.length) continue;
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!o.isMesh) return;
      const mesh = new InstancedMesh(o.geometry, o.material, places.length);
      places.forEach((m, i) => mesh.setMatrixAt(i, m.clone().multiply(o.matrixWorld)));
      mesh.raycast = () => {};
      mesh.castShadow = part.length < 3 && part[0] !== 'f' && part[0] !== 'c';
      mesh.receiveShadow = true;
      mesh.userData.only = inside[part[0]];
      list.push(mesh);
    });
  }
  return list;
}

/** Yer, ko'cha, yo'laklar va devor. Koordinatalar yer burchagidan. */
export function buildLand(plan, input, { path = 'tosh', lawn = 'rulon' } = {}) {
  const { lotW: W, lotD: D } = input;
  const { house } = plan;
  const group = new Group();
  const ground = (w, d, x, z, y, m) => {
    const g = new PlaneGeometry(w, d, Math.ceil(w / 16), Math.ceil(d / 16)); // uzun yuzada chuqurlik xatosi bo'lmasin
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    const mesh = new Mesh(g, m);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  ground(400, 400, W / 2, D / 2, -0.03, mat('#4f5a35', { map: 'maysa', yard: true, vary: true }));
  ground(W, D, W / 2, D / 2, 0, mat({ rulon: '#43592a', urug: '#4b6030', oddiy: '#5d6236' }[lawn], { map: 'maysa', yard: true, vary: true })).userData.pick = { kind: 'yard' };
  const soil = ground(W, D, W / 2, D / 2, 0.004, mat('#6d5641', { map: 'suvoq', yard: true, grain: false })); // gazondan oldingi yer
  soil.name = 'soil';
  soil.visible = false;
  ground(400, 6, W / 2, D + 5, -0.012, mat('#5c5e60', { map: 'asfalt', yard: true }));
  ground(400, 1.6, W / 2, D + LANE - 0.8, 0.002, mat('#a39c90', { map: 'trotuar', yard: true }));
  ground(400, 1.9, W / 2, D + 1.05, 0.004, mat('#a39c90', { map: 'trotuar', yard: true }));
  const k = kit(group);
  // Ariq: ko'cha chetidagi beton nov
  long(k, 400, 0.012, 0.34, W / 2, -0.012, D + 2.32, mat('#2e3230', { rough: 0.25, yard: true }));
  long(k, 400, 0.09, 0.08, W / 2, -0.03, D + 2.53, mat('#a5a19a', { map: 'beton', yard: true }));
  // Bordyur
  long(k, 400, 0.13, 0.15, W / 2, -0.03, D + 2.05, mat('#a5a19a', { map: 'beton', yard: true }));

  const { gates, paths } = yardPaths(plan, input);
  const stone = mat(PATHS[path].color, { map: PATHS[path].texture, yard: true });
  const roads = new Group(); // hovli bosqichigacha ko'rinmaydi
  roads.name = 'roads';
  for (const p of paths) roads.add(ground(p.w, p.d, house.x + p.x + p.w / 2, house.y + p.y + p.d / 2, 0.012, stone));
  // Uy atrofidagi beton yo'lak
  const rim = 0.5;
  const porch = new Group(); // bo'sh yerda bo'lmaydi
  porch.name = 'porch';
  porch.add(ground(house.w + 2 * rim, house.d + 2 * rim, house.x + house.w / 2, house.y + house.d / 2, 0.008, mat('#8f8b83', { map: 'beton', yard: true })));
  const step = kit();

  const entry = plan.floors[0].doors.find((d) => d.a === 'outside');
  const stepMat = mat('#b3aca0', { map: 'beton', yard: true });
  const ex = house.x + entry.x;
  const ez = house.y + entry.y;
  const out = entry.dir === 'h' ? [0, 1] : [entry.x < house.w / 2 ? -1 : 1, 0];
  for (const [i, h] of [[0, 0.28], [1, 0.15]]) {
    const deep = 0.45 + i * 0.32;
    const [sx, sz] = entry.dir === 'h' ? [1.7, deep] : [deep, 1.7];
    step.box(sx, h, sz, ex + out[0] * (0.2 + deep / 2), 0, ez + out[1] * (0.2 + deep / 2), stepMat);
  }

  // Devor va darvoza
  const wall = mat('#cfc5b1', { map: 'suvoq', yard: true });
  const cap = mat('#7d5140', { map: 'gisht', yard: true });
  const side = (x0, z0, x1, z1, h) => {
    const w = Math.max(0.14, x1 - x0);
    const d = Math.max(0.14, z1 - z0);
    if (Math.max(w, d) < 0.2) return;
    k.box(w, h, d, (x0 + x1) / 2, 0, (z0 + z1) / 2, wall);
    k.box(w + 0.1, 0.06, d + 0.1, (x0 + x1) / 2, h, (z0 + z1) / 2, cap);
  };
  // Ko'cha devori: beton tsokol va har uch metrda g'isht ustun
  const base = mat('#8f8a80', { map: 'beton', yard: true });
  const street = (x0, x1) => {
    side(x0, D, x1, D, 2);
    const len = x1 - x0;
    if (len < 0.4) return;
    k.box(len, 0.42, 0.22, (x0 + x1) / 2, 0, D, base);
    const n = Math.max(1, Math.round(len / 3));
    for (let i = 1; i < n; i++) {
      const px = x0 + (len * i) / n;
      k.box(0.36, 2.12, 0.3, px, 0, D, cap);
      k.box(0.44, 0.06, 0.38, px, 2.12, D, base);
    }
  };
  side(0, 0, W, 0, 2);
  side(0, 0, 0, D, 2);
  side(W, 0, W, D, 2);
  const cuts = gates
    .map(([a, b]) => [Math.max(0.15, house.x + a), Math.min(W - 0.15, house.x + b)])
    .sort((a, b) => a[0] - b[0]);
  let x = 0;
  const iron = mat('#33261e', { rough: 0.45, metal: 0.45, yard: true });
  const gold = mat('#a5824a', { rough: 0.4, metal: 0.6, yard: true });
  for (const [a, b] of cuts) {
    street(x, a);
    darvoza(k, a, b - a, D, iron, gold, cap, 2.2, true);
    x = b;
  }
  street(x, W);
  const land = new Group();
  const picks = group.children.filter((m) => m.userData.pick);
  picks.forEach((m) => group.remove(m));
  group.remove(soil); // alohida yonib-o'chadi
  porch.add(merge(step.group));
  land.add(...picks, soil, merge(group), porch, roads, grass(input, lawn), ...around(input));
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
  g.scale.x = item.wide ? item.wide / def.w : 1; // parda rom eniga moslanadi
}

function buildOpening(o, plan, design, cut) {
  const g = o.kind === 'window'
    ? buildWindow(cut ? { ...o, height: Math.min(o.height, CUT - o.sill) } : o, design.house.frame)
    : buildDoor(o, design.house.door, o.a === 'outside' ? 0 : 1.45, cut ? CUT : null);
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

/** Devor terilayotganda k-qavat qancha ko'tarilgan: metr, 0 - hali yo'q, null - to'liq. */
function grown(plan, step, k) {
  const table = plan.floors.length > 1
    ? { qator: [0.45, 0], tokcha: [1.2, 0], tosin: [2.4, 0], plita: [null, 1.2] }
    : { qator: [0.45], tokcha: [1.2], tosin: [2.4], plita: [null] };
  return Object.hasOwn(table, step ?? '') ? table[step][k] : null;
}

/** Uyning o'zi. Koordinatalar uy burchagidan. */
export function buildHouse(plan, design, work = null) {
  const stage = work?.stage ?? DONE;
  const step = work?.step ?? null; // ish ichidagi qadam
  const { w, d } = plan.house;
  const group = new Group();
  const plinth = new Faces();
  plinth.box(-0.06, -0.06, w + 0.06, d + 0.06, 0, BASE - 0.01);
  if (stage > STEP.poydevor) group.add(plinth.mesh(stage < STEP.fasad ? raw.concrete(true) : mat('#8a857c', { map: 'tosh', yard: true })));
  else if (stage === STEP.poydevor && !['belgi', 'xandaq', 'armatura'].includes(step)) group.add(buildWalls(plan, { ...design, openings: [] }, 0, step === 'beton' ? BASE * 0.55 : BASE, stage));
  if (stage < DONE || step) group.add(siteYard(plan, design, stage, work.lot, step));
  if (step === 'qator') {
    const tar = new Faces(); // gidroizolyatsiya
    tar.box(-0.075, -0.075, w + 0.075, d + 0.075, BASE - 0.05, BASE - 0.004);
    group.add(tar.mesh(mat('#17181a', { rough: 0.6, yard: true })));
  }

  const floors = plan.floors.map((f, k) => {
    const full = new Group();
    const cut = new Group();
    const ceilings = new Group();
    const base = new Group();
    const high = grown(plan, step, k); // devor hozircha qancha ko'tarilgan, null - to'liq
    if (stage <= STEP.poydevor || high === 0) return { group: new Group(), full, cut, ceilings };
    full.add(buildWalls(plan, design, k, high, stage, step, high !== null));
    cut.add(buildWalls(plan, design, k, Math.min(CUT, high ?? CUT), stage, step));
    if (stage < DONE || (step && stage === STEP.mebel)) base.add(siteFloor(plan, design, k, stage, step));
    for (const [n, o] of design.openings.filter((v) => v.floor === k).entries()) {
      const wait = step === 'olchash' && stage === STEP.akfa ? o.kind === 'window' : step === 'ornatish' && n % 2 === 1 && o.kind === 'window';
      const open = o.kind === 'door' && f.rooms.find((r) => r.id === o.b).type === 'stairs';
      if (!open && !wait && stage >= (o.kind === 'window' ? STEP.akfa : STEP.eshik)) {
        const seen = step === 'quti' && o.kind === 'door' ? { ...o, type: 'arka' } : o; // hali faqat qutisi
        full.add(buildOpening(seen, plan, design, false));
        if (o.sill < CUT) cut.add(buildOpening(seen, plan, design, true));
      }
      if (o.kind === 'door' && high === null) {
        const sill = new Faces();
        const [ow, od] = o.dir === 'h' ? [o.width, o.thick + 0.02] : [o.thick + 0.02, o.width];
        sill.flat(o.x - ow / 2, o.y - od / 2, o.x + ow / 2, o.y + od / 2, 0.002, 1);
        base.add(sill.mesh(stage < STEP.eshik ? raw.screed() : wood('#6b4c33'), { cast: false }));
      }
    }
    for (const r of f.rooms) {
      const hole = r.type === 'stairs';
      if (!(hole && k > 0)) {
        const { floor } = design.rooms[r.id];
        const turn = FLOORS[floor].wet ? STEP.kafel : STEP.pol;
        const faces = new Faces();
        const rest = new Faces();
        let [top, below] = [floorMat(design.rooms[r.id]), raw.screed()];
        const tiled = FLOORS[floor].wet;
        if (stage === STEP.suvoq && step && !hole) {
          below = raw.concrete();
          if (step === 'styajka') {
            top = raw.screed();
            for (let i = 0; i * 0.4 < r.d; i++) faces.flat(r.x, r.y + i * 0.4, r.x + r.w * (0.55 + ((i * 0.37) % 1) * 0.12), Math.min(r.y + r.d, r.y + (i + 1) * 0.4), 0.05, 1);
          }
          rest.flat(r.x, r.y, r.x + r.w, r.y + r.d, 0, 1);
        } else if (stage === turn && !hole && tiled && ['gidro', 'past', 'devor'].includes(step)) {
          below = membrane();
          rest.flat(r.x, r.y, r.x + r.w, r.y + r.d, 0, 1);
        } else if (stage === turn && !hole && step === 'podlojka') {
          top = mat('#b9cbbd', { rough: 0.95 });
          for (let i = 0; i < r.w; i++) faces.flat(r.x + i, r.y, Math.min(r.x + r.w, r.x + i + 0.985), r.y + r.d * (i < r.w * 0.6 ? 1 : 0.45), 0.004, 1);
          rest.flat(r.x, r.y, r.x + r.w, r.y + r.d, 0, 1);
        } else if (stage === turn && !hole) {
          const share = { lam1: 0.22, lam2: 0.8 }[step] ?? 0.55;
          if (step) below = tiled ? membrane() : mat('#b9cbbd', { rough: 0.95 });
          // Ish ketyapti: qatorlar zinapoyadek uzun-qisqa
          const row = FLOORS[floor].wet ? 0.6 : 0.2;
          for (let i = 0; i * row < r.d; i++) {
            const [z0, z1] = [r.y + i * row, Math.min(r.y + r.d, r.y + (i + 1) * row)];
            const x = r.x + Math.min(r.w, r.w * share + (FLOORS[floor].wet ? (i % 2) * 0.6 : ((i * 0.43) % 1) * 0.9));
            faces.flat(r.x, z0, x, z1, 0.008, 1);
          }
          rest.flat(r.x, r.y, r.x + r.w, r.y + r.d, 0, 1);
        } else (stage > turn ? faces : rest).flat(r.x, r.y, r.x + r.w, r.y + r.d, 0, 1);
        for (const [f, m] of [[faces, top], [rest, below]]) {
          if (f.pos.length) base.add(f.mesh(m, { cast: false, pick: { kind: 'floor', room: r.id, floor: k }, light: [plan, k, r, 'floor'] }));
        }
      }
      if (!(hole && k < plan.floors.length - 1) && high === null && !(step === 'tosin')) {
        const faces = new Faces();
        faces.flat(r.x, r.y, r.x + r.w, r.y + r.d, WALL_H, -1);
        ceilings.add(faces.mesh(stage < STEP.suvoq || ['grunt', 'mayoq'].includes(step) ? raw.concrete() : stage < STEP.malyar || step === 'shpak' ? raw.plaster() : step === 'jilvir' ? putty() : mat('#fbfaf7', { map: 'boyoq' }), { pick: { kind: 'ceiling', room: r.id, floor: k }, light: [plan, k, r, 'top'] }));
        if (stage > STEP.malyar) {
          // Shiftga botirilgan mayda chiroqlar
          const light = kit();
          for (const { x, y } of downlights(r)) {
            light.cyl(0.046, 0.012, x, WALL_H - 0.012, y, mat('#1b1a19', { rough: 0.5 }));
            light.cyl(0.032, 0.004, x, WALL_H - 0.0155, y, mat('#fff1dc', { glow: 6 }));
          }
          if (hasCove(r)) {
            // Shift chetidagi karniz va ichiga yashirilgan LED tasma: nur shiftga tushadi
            const gips = mat('#f6f4ef', { map: 'boyoq' });
            const led = mat('#ffdcae', { glow: 5 });
            const y = WALL_H - COVE.low;
            const [a, t] = [COVE.wide, 0.018];
            const [x0, z0, x1, z1] = [r.x, r.y, r.x + r.w, r.y + r.d];
            for (const [w, d, x, z] of [[r.w, a, (x0 + x1) / 2, z0 + a / 2], [r.w, a, (x0 + x1) / 2, z1 - a / 2], [a, r.d - 2 * a, x0 + a / 2, (z0 + z1) / 2], [a, r.d - 2 * a, x1 - a / 2, (z0 + z1) / 2]]) light.box(w, t, d, x, y, z, gips);
            const [iw, id] = [r.w - 2 * a, r.d - 2 * a];
            for (const [w, d, x, z] of [[iw + t, t, (x0 + x1) / 2, z0 + a], [iw + t, t, (x0 + x1) / 2, z1 - a], [t, id, x0 + a, (z0 + z1) / 2], [t, id, x1 - a, (z0 + z1) / 2]]) light.box(w, 0.05, d, x, y, z, gips);
            const s = a - 0.1;
            for (const [w, d, x, z] of [[r.w - 2 * s, 0.012, (x0 + x1) / 2, z0 + s], [r.w - 2 * s, 0.012, (x0 + x1) / 2, z1 - s], [0.012, r.d - 2 * s, x0 + s, (z0 + z1) / 2], [0.012, r.d - 2 * s, x1 - s, (z0 + z1) / 2]]) light.box(w, 0.006, d, x, y + t, z, led);
          }
          const spots = merge(light.group);
          spots.traverse((o) => { o.castShadow = false; });
          ceilings.add(spots);
        }
      }
    }
    if (stage >= DONE && !step && design.house.facade === 'suvoq') full.add(fasadBezak(plan, design, k));
    const g = new Group();
    g.position.y = floorY(k);
    g.add(base, full, cut, ceilings);
    group.add(g);
    return { group: g, full, cut, ceilings };
  });
  const stairs = stage > STEP.poydevor && !(grown(plan, step, 0) ?? 0) && step !== 'tosin' && buildStairs(plan, design, stage, step);
  if (stairs) {
    stairs.position.y = floorY(0);
    group.add(stairs);
  }
  const roof = stage < STEP.tom ? new Group() : buildRoof(plan, design, stage, stage === STEP.tom ? step : null);
  roof.position.y = floorY(plan.floors.length - 1) + WALL_H + 0.25;
  group.add(roof);
  return { group, floors, roof };
}

export function disposeTree(root) {
  root.traverse((o) => {
    if (!o.geometry?.userData.shared) o.geometry?.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
}
