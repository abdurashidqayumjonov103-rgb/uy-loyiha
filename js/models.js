// Buyumlarning 3D ko'rinishi. Ko'pi skaner qilingan haqiqiy mebel, qolgani suratli materiallardan yig'iladi.
// Har bir model polda (y = 0), orqasi -z tomonda turadi.
import {
  Group, Mesh, MeshBasicMaterial, Vector3, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, PlaneGeometry, LatheGeometry,
  ExtrudeGeometry, Shape, Path, Vector2, RoundedBoxGeometry, Color, BufferAttribute, mergeGeometries,
} from '../vendor/three.js';
import { ITEMS } from './catalog.js';
import { frameMat,
  mat, wood, cloth, chrome, tap, mirror, ceramic, glass, random, scanned, rugMat,
} from './materials.js';
import { instance } from './assets.js';
import { trend } from './trend.js';
import { bathModels } from './bath.js';
import { yardModels } from './yard.js';
import { serviceModels } from './service.js';

const SOON = new MeshBasicMaterial({ color: '#00a2ad', transparent: true, opacity: 0.35, depthWrite: false });
const DARK = '#1d1f22';
const OAK = '#8d6844';
const shade = (hex, k) => `#${new Color(hex).multiplyScalar(k).getHexString()}`;

/** UV ni metrda qayta hisoblaydi: tekstura hamma joyda bir xil o'lchamda, tolasi uzun tomoni bo'ylab. */
function project(g, material, seed) {
  g.computeBoundingBox();
  const size = g.boundingBox.getSize(new Vector3()).toArray();
  const { position: p, normal: n } = g.attributes;
  const uv = new Float32Array(p.count * 2);
  const rnd = random(seed);
  const [ou, ov] = material.userData.flat ? [0, 0] : [rnd() * 7, rnd() * 7];
  for (let i = 0; i < p.count; i += 3) {
    const a = [0, 0, 0];
    for (let k = 0; k < 3; k++) [n.getX(i + k), n.getY(i + k), n.getZ(i + k)].forEach((v, q) => { a[q] += Math.abs(v); });
    const axis = a[1] >= a[0] && a[1] >= a[2] ? 1 : a[0] > a[2] ? 0 : 2;
    let [u, v] = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
    if (material.userData.grain && size[u] > size[v]) [u, v] = [v, u];
    for (let k = 0; k < 3; k++) {
      const at = [p.getX(i + k), p.getY(i + k), p.getZ(i + k)];
      uv[(i + k) * 2] = at[u] + ou;
      uv[(i + k) * 2 + 1] = at[v] + ov;
    }
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
}

/** Bir xil materialli bo'laklarni bittaga birlashtiradi. Skaner qilingan bo'laklar o'z holicha qoladi. */
export function merge(group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const byMat = new Map();
  const keep = [];
  let seed = 1;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const local = o.matrixWorld.clone().premultiply(inverse);
    if (o.geometry.userData.shared) {
      keep.push([o, local]);
      return;
    }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (o.material.userData.metres && !o.userData.uvReady) project(g, o.material, seed++);
    g.applyMatrix4(local);
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(g);
    o.geometry.dispose();
  });
  group.clear();
  for (const [material, list] of byMat) {
    const mesh = new Mesh(mergeGeometries(list), material);
    list.forEach((g) => g.dispose());
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  for (const [o, local] of keep) {
    local.decompose(o.position, o.quaternion, o.scale);
    group.add(o);
  }
  return group;
}

let missing = false; // skaneri hali yuklanmagan bo'lagi bor

/** Shakl yig'uvchi: y har doim bo'lakning pastki nuqtasi. */
export function kit(group = new Group()) {
  const add = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new Mesh(geometry, typeof material === 'string' ? mat(material) : material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    group.add(m);
    return m;
  };
  return {
    group,
    add,
    box: (w, h, d, x, y, z, m) => add(new BoxGeometry(w, h, d), m, x, y + h / 2, z),
    /** Qirrasi salgina yumaloqlangan taxta: haqiqiy mebelda o'tkir burchak bo'lmaydi. */
    slab: (w, h, d, x, y, z, m, r = 0.004) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y + h / 2, z),
    soft: (w, h, d, x, y, z, m, r = 0.06) => add(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y + h / 2, z),
    cyl: (r, h, x, y, z, m, r2 = r) => add(new CylinderGeometry(r2, r, h, 32), m, x, y + h / 2, z),
    ball: (r, x, y, z, m) => add(new SphereGeometry(r, 24, 16), m, x, y, z),
    lathe: (points, x, y, z, m) => add(new LatheGeometry(points.map(([a, b]) => new Vector2(a, b)), 40), m, x, y, z),
    legs(w, d, h, m, r = 0.025, r2 = r) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.cyl(r2, h, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), m, r);
    },
    /** Skaner qilingan modelni qo'shadi. */
    scan(name, x = 0, y = 0, z = 0, turn = 0, { tint = null, yard = false, scale = 1 } = {}) {
      const g = instance(name, (m) => scanned(m, { tint, yard }));
      if (!g) {
        missing = true;
        return null;
      }
      g.position.set(x, y, z);
      g.rotation.y = turn;
      if (Array.isArray(scale)) g.scale.set(...scale);
      else g.scale.setScalar(scale);
      group.add(g);
      return g;
    },
  };
}

// ---------- Yumshoq shakllar ----------

const wave = (x, z, s) => Math.sin(x * 9 + z * 4 + s) * 0.5 + Math.sin(x * 21 - z * 13 + s * 2.3) * 0.28 + Math.sin(z * 31 + x * 5 + s * 1.7) * 0.22;

/** Shishirilgan yostiq: o'rtasi qalin, chetlari yupqa, salgina g'ijim. */
function pillow(w, h, d, seed = 1) {
  const g = new BoxGeometry(1, 1, 1, 16, 4, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getZ(i) * 2;
    const t = p.getY(i) * 2;
    const puff = (1 - Math.abs(u) ** 3.2) ** 0.55 * (1 - Math.abs(v) ** 3.2) ** 0.55;
    const pinch = 1 - 0.05 * (1 - v * v) * Math.abs(u) - 0.02;
    const pinch2 = 1 - 0.06 * (1 - u * u) * Math.abs(v);
    p.setXYZ(i, (u / 2) * w * pinch, (t * h * (0.06 + 0.94 * puff)) / 2 + wave(u, v, seed) * 0.006 * puff, (v / 2) * d * pinch2);
  }
  g.computeVertexNormals();
  return g;
}

/** Karavotga yopilgan ko'rpa: usti yumshoq, yon tomoni osilib turadi. */
/** Matoning ezilgan burmalari: har xil yo'nalishdagi yumshoq qirralar, 0-1. */
function creases(x, z) {
  let sum = 0;
  for (const [ax, az, f, p] of [[0.92, 0.38, 7, 0.4], [-0.5, 0.86, 9, 2.1], [0.2, -0.98, 13, 4]]) {
    const t = (x * ax + z * az) * f + Math.sin((x * az - z * ax) * 3.1 + p) * 1.3 + p;
    const here = 0.5 + 0.5 * Math.sin((x * az - z * ax) * 4.3 + p * 2.7); // burma uzluksiz emas
    sum += (1 - Math.abs(Math.sin(t))) ** 3 * here;
  }
  return sum / 2;
}
function duvet(w, d, thick, hang) {
  const g = new PlaneGeometry(1, 1, 100, 100);
  const p = g.attributes.position;
  const half = w / 2;
  const round = 0.07;
  const over = (s, edge) => {
    // Chetidan o'tgach pastga egiladi.
    const out = Math.abs(s) - (edge - round);
    if (out <= 0) return [s, 0];
    const arc = (round * Math.PI) / 2;
    const a = Math.min(out / arc, 1) * (Math.PI / 2);
    const rest = Math.max(0, out - arc);
    return [Math.sign(s) * (edge - round + Math.sin(a) * round), -(1 - Math.cos(a)) * round - rest];
  };
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2 * (half + hang);
    const v = (p.getY(i) + 0.5) * (d + hang); // 0 - bosh tomon
    const [x, y1] = over(u, half);
    const [z, y2] = over(v - d / 2, d / 2);
    const zz = v < d / 2 ? v - d / 2 : z;
    const fall = Math.min(y1, v < d / 2 ? 0 : y2);
    const side = Math.min(1, -fall / 0.12);
    const fold = Math.sin((Math.abs(y1) > Math.abs(y2) ? zz : x) * 17 + Math.sin(zz * 5) * 1.4) * 0.016 * side;
    const top = wave(x * 0.55, zz * 0.55, 2) * 0.014 * (1 - side) + (1 - side) * (thick * 0.35 * Math.cos((x / half) * 1.2) + creases(x, zz) * 0.024);
    p.setXYZ(i, x + (Math.abs(y1) > Math.abs(y2) ? Math.sign(x) * fold : 0), fall + top, zz + (Math.abs(y1) > Math.abs(y2) ? 0 : fold));
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  if (n.getY(Math.floor(p.count / 2)) < 0) {
    g.index.array.reverse();
    g.computeVertexNormals();
  }
  return g;
}

let veil;
const tulle = () => (veil ??= Object.assign(mat('#fdfcf8', { rough: 1, double: true, glow: 0.12 }).clone(), { transparent: true, opacity: 0.42, depthWrite: false }));
/** Osilib turgan parda bo'lagi. */
function drape(w, h, folds, depth, seed) {
  const g = new PlaneGeometry(w, h, folds * 14, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i) / h + 0.5; // 0 past, 1 tepa
    const a = ((x / w) + 0.5) * folds * Math.PI * 2;
    const z = Math.sin(a + Math.sin(y * 3 + seed) * 0.35) * depth * (0.75 + 0.25 * (1 - y)) + Math.sin(a * 0.5 + seed) * depth * 0.3;
    p.setXYZ(i, x + Math.sin(a * 2) * 0.006, y * h, z);
  }
  g.computeVertexNormals();
  return g;
}

const oval = (rx, rz, Type = Shape) => new Type().absellipse(0, 0, rx, rz, 0, Math.PI * 2);
function rounded(w, d, r, Type = Shape) {
  const s = new Type();
  const [x, y] = [w / 2, d / 2];
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
/** Yassi shaklni tik ko'taradi (y bo'ylab). */
function prism(k, shape, h, x, y, z, m, bevel = 0) {
  const g = new ExtrudeGeometry(shape, { depth: h - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 28 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return k.add(g, m, x, y, z);
}

// ---------- Umumiy bo'laklar ----------

function chairs(k, w, d, perSide, ends) {
  for (let i = 0; i < perSide; i++) {
    const x = ((i + 0.5) / perSide - 0.5) * w * 0.95;
    k.scan('stul', x, 0, -d / 2 - 0.17);
    k.scan('stul', x, 0, d / 2 + 0.17, Math.PI);
  }
  if (ends) for (const s of [-1, 1]) k.scan('stul', s * (w / 2 + 0.03), 0, 0, -s * (Math.PI / 2));
}

function table(k, w, d, c) {
  const m = wood(c);
  k.slab(w, 0.04, d, 0, 0.72, 0, m, 0.01);
  for (const z of [-1, 1]) k.slab(w - 0.2, 0.07, 0.022, 0, 0.65, z * (d / 2 - 0.08), m);
  for (const x of [-1, 1]) k.slab(0.022, 0.07, d - 0.2, x * (w / 2 - 0.08), 0.65, 0, m);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.slab(0.06, 0.72, 0.06, x * (w / 2 - 0.07), 0, z * (d / 2 - 0.07), m, 0.008);
}

function sofa(k, w, d, c, z0 = 0) {
  const arm = 0.17;
  const m = cloth(c);
  k.soft(w, 0.26, d, 0, 0.1, z0, m, 0.04);
  k.soft(w, 0.66, 0.2, 0, 0.12, z0 - d / 2 + 0.1, m, 0.07);
  for (const s of [-1, 1]) k.soft(arm, 0.48, d, s * (w / 2 - arm / 2), 0.1, z0, m, 0.06);
  const seats = Math.max(1, Math.round((w - 0.36) / 0.75));
  const sw = (w - 2 * arm) / seats;
  for (let i = 0; i < seats; i++) {
    const x = -w / 2 + arm + sw * (i + 0.5);
    k.soft(sw - 0.012, 0.17, d - 0.22, x, 0.33, z0 + 0.1, m, 0.05);
    k.add(pillow(sw - 0.02, 0.24, 0.5, i + 1), m, x, 0.7, z0 - d / 2 + 0.3, Math.PI / 2 - 0.22);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(0.014, 0.1, sx * (w / 2 - 0.08), 0, z0 + sz * (d / 2 - 0.08), wood(shade(OAK, 0.5)), 0.022);
}

function bed(k, w, d, c) {
  const frame = cloth(shade(c, 0.62));
  const linen = cloth('#e9e6df');
  const cover = cloth(c);
  // Bosh tomoni: tikilgan yumshoq bo'laklar
  const n = Math.max(3, Math.round(w / 0.3));
  k.soft(w, 1.08, 0.07, 0, 0.02, -d / 2 + 0.035, frame, 0.02);
  for (let i = 0; i < n; i++) k.soft(w / n - 0.004, 0.72, 0.07, ((i + 0.5) / n - 0.5) * w, 0.37, -d / 2 + 0.09, frame, 0.03);
  k.soft(w, 0.27, d - 0.1, 0, 0.06, 0.05, frame, 0.03);
  k.soft(w - 0.05, 0.22, d - 0.17, 0, 0.3, 0.045, linen, 0.07);
  const sheet = k.add(duvet(w + 0.05, d * 0.7, 0.09, 0.26), cover, 0, 0.55, d * 0.15 + 0.03);
  sheet.castShadow = true;
  // Choyshabning qaytarilgan cheti
  k.soft(w - 0.01, 0.1, 0.28, 0, 0.515, -d * 0.2 + 0.08, linen, 0.045);
  const count = w > 1.3 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * (w / count);
    k.add(pillow(w / count - 0.08, 0.2, 0.48, i + 3), linen, x, 0.64, -d / 2 + 0.33, 0.42);
    k.add(pillow(Math.min(0.5, w / count - 0.16), 0.17, 0.4, i + 7), cloth(shade(c, 0.8)), x * 0.92, 0.7, -d / 2 + 0.5, 0.75);
  }
}

/** Shkaf qutisi: fasadlar orasida ingichka tirqish bor. */
function cabinet(k, w, h, d, doors, m, y = 0, z = 0, { rows = 1, handle = 'bar', inside = '#3a2d22' } = {}) {
  k.box(w - 0.004, h - 0.004, d - 0.02, 0, y + 0.002, z - 0.01, mat(inside, { rough: 0.9 }));
  for (const s of [-1, 1]) k.slab(0.018, h, d, s * (w / 2 - 0.009), y, z, m, 0.002);
  k.slab(w, 0.018, d, 0, y + h - 0.018, z, m, 0.002);
  k.slab(w, 0.018, d, 0, y, z, m, 0.002);
  const dw = (w - 0.006) / doors;
  const dh = (h - 0.006) / rows;
  for (let i = 0; i < doors; i++) {
    for (let r = 0; r < rows; r++) {
      const x = -w / 2 + 0.003 + dw * (i + 0.5);
      const at = y + 0.003 + dh * r;
      k.slab(dw - 0.004, dh - 0.004, 0.019, x, at + 0.002, z + d / 2 + 0.01, m, 0.003);
      if (handle === 'bar') {
        if (rows > 1 || dw > dh) k.slab(Math.min(0.16, dw * 0.4), 0.01, 0.022, x, at + dh - 0.06, z + d / 2 + 0.028, chrome(), 0.004);
        else k.slab(0.01, Math.min(0.32, dh * 0.4), 0.022, x + (i % 2 ? -1 : 1) * (dw / 2 - 0.035), at + dh / 2 - Math.min(0.16, dh * 0.2), z + d / 2 + 0.028, chrome(), 0.004);
      }
    }
  }
}

function tv(k, w, h, y, z) {
  k.slab(w, h, 0.03, 0, y, z, mat('#0b0c0d', { rough: 0.35 }), 0.006);
  k.box(w - 0.014, h - 0.02, 0.002, 0, y + 0.013, z + 0.0155, mat('#050608', { rough: 0.06 }));
}

/** Matodan qilingan chiroq qalpog'i. */
function lampShade(k, x, y, z, r, c, h = r * 1.3) {
  k.add(new CylinderGeometry(r * 0.72, r, h, 40, 1, true), mat(c, { map: 'mato', glow: 0.28, double: true, grain: false }), x, y + h / 2, z);
  k.ball(0.03, x, y + h * 0.45, z, mat('#fff1d2', { glow: 1.5 }));
}

function books(k, x0, x1, y, z, seed) {
  // Bitta to'plam 0.5 m, joyga qarab siqiladi.
  const n = Math.max(1, Math.round((x1 - x0) / 0.42));
  const w = (x1 - x0) / n;
  const rnd = random(seed);
  for (let i = 0; i < n; i++) if (rnd() > 0.18) k.scan('kitoblar', x0 + w * (i + 0.5), y, z, 0, { scale: [(w * 0.92) / 0.5, 1, 1] });
}

const faucet = (k, x, y, z, reach = 0.13, h = 0.16) => {
  k.cyl(0.02, 0.02, x, y, z, tap());
  k.cyl(0.011, h, x, y, z, tap());
  const arc = k.add(new TorusGeometry(reach / 2, 0.011, 12, 24, Math.PI), tap(), x, y + h, z + reach / 2);
  arc.rotation.y = Math.PI / 2;
  k.cyl(0.011, 0.03, x, y + h - 0.03, z + reach, tap());
  k.slab(0.012, 0.012, 0.06, x + 0.035, y + 0.03, z, tap());
};

const yard = { yard: true };

const MODELS = {
  divan: (k, c, t) => k.scan('divan', 0, 0, 0, 0, { tint: c !== t.color && { color: c, light: true, mean: 0.5 } }),
  charmDivan: (k) => k.scan('charmDivan'),
  burchakDivan(k, c, t) {
    sofa(k, t.w, 0.95, c, -t.d / 2 + 0.475);
    const m = cloth(c);
    k.soft(0.93, 0.26, t.d - 0.8, t.w / 2 - 0.475, 0.1, 0.4, m, 0.04);
    k.soft(0.9, 0.17, t.d - 0.9, t.w / 2 - 0.475, 0.33, 0.44, m, 0.05);
    k.scan('yostiq', -t.w / 2 + 0.62, 0.5, -t.d / 2 + 0.52, 0.25, { scale: 0.8 });
  },
  kreslo: (k, c, t) => k.scan('kreslo', 0, 0, 0, 0, { tint: c !== t.color && { color: c, light: true, mean: 0.5 } }),
  zamonaviyKreslo: (k) => k.scan('zamonaviyKreslo'),
  jurnalStoli(k) {
    k.scan('jurnalStoli');
    k.scan('kaktus', 0.28, 0.36, 0.05, 1, { scale: 0.75 });
  },
  tvTumba(k) {
    k.scan('tumbaPast');
    tv(k, 1.36, 0.78, 0.56, -0.02);
    k.slab(0.5, 0.012, 0.22, 0, 0.5, 0, mat(DARK, { rough: 0.4 }));
    k.slab(0.08, 0.08, 0.03, 0, 0.5, -0.03, mat(DARK, { rough: 0.4 }));
    k.scan('uzunVaza', 0.79, 0.5, 0, 0, { scale: 0.85 });
  },
  stenka(k, c, t) {
    const m = wood(c);
    cabinet(k, t.w, 0.42, t.d - 0.03, 4, m, 0, 0, { handle: null });
    for (const s of [-1, 1]) {
      const g = kit(new Group());
      cabinet(g, 0.55, t.h - 0.42, t.d - 0.08, 1, m, 0.42);
      g.group.position.set(s * (t.w / 2 - 0.275), 0, -0.02);
      k.group.add(g.group);
    }
    const w = t.w - 1.1;
    k.slab(w, 1.45, 0.02, 0, 0.42, -t.d / 2 + 0.012, wood(shade(c, 0.72)));
    k.slab(w, 0.025, 0.28, 0, 1.72, -t.d / 2 + 0.15, m);
    books(k, -w / 2 + 0.05, 0.1, 1.745, -t.d / 2 + 0.14, 4);
    k.scan('vaza', 0.45, 1.745, -t.d / 2 + 0.15, 0, { scale: 0.9 });
    tv(k, 1.36, 0.78, 0.68, -t.d / 2 + 0.05);
  },
  kitobJavon(k, c, t) {
    const m = wood(c);
    for (const s of [-1, 1]) k.slab(0.024, t.h, t.d, s * (t.w / 2 - 0.012), 0, 0, m);
    k.box(t.w - 0.03, t.h, 0.008, 0, 0, -t.d / 2 + 0.005, wood(shade(c, 0.8)));
    for (let i = 0; i < 6; i++) {
      const y = 0.06 + (i * (t.h - 0.084)) / 5;
      k.slab(t.w - 0.05, 0.024, t.d - 0.01, 0, y, 0, m);
      if (i === 5) break;
      if (i === 2) {
        k.scan('vaza', -0.25, y + 0.024, 0);
        books(k, 0.02, t.w / 2 - 0.05, y + 0.024, 0, 2);
      } else if (i === 4) k.scan('kaktus', 0.24, y + 0.024, 0);
      else books(k, -t.w / 2 + 0.04, t.w / 2 - 0.04, y + 0.024, 0, i + 5);
    }
  },
  tortma(k) {
    k.scan('tortma');
    k.scan('bargliGul', -0.2, 1.42, 0, 0, { scale: 0.36 });
  },
  ovqatStoli(k, c) {
    table(k, 1.5, 0.95, c);
    chairs(k, 1.5, 0.95, 2, true);
    k.scan('vaza', 0.1, 0.76, 0, 0, { scale: 0.8 });
  },
  davraStol(k) {
    k.scan('davraStol');
    for (let i = 0; i < 4; i++) k.scan('stul', Math.sin((i * Math.PI) / 2) * 0.6, 0, Math.cos((i * Math.PI) / 2) * 0.6, (i * Math.PI) / 2 + Math.PI);
  },
  xontaxta(k, c) {
    k.slab(1.3, 0.045, 0.8, 0, 0.3, 0, wood(OAK), 0.01);
    k.legs(1.25, 0.75, 0.3, wood(shade(OAK, 0.7)), 0.035, 0.022);
    const pad = mat(c, { map: 'baxmal' });
    const back = mat(shade(c, 0.7), { map: 'baxmal' });
    for (const s of [-1, 1]) {
      k.soft(2.4, 0.09, 0.55, 0, 0, s * 0.72, pad, 0.04);
      k.soft(0.5, 0.09, 0.85, s * 0.95, 0, 0, pad, 0.04);
      for (const x of [-0.75, 0, 0.75]) k.add(pillow(0.62, 0.17, 0.32, x + 3), back, x, 0.2, s * 0.92, s * -1.1);
    }
    const blue = ceramic('#1f4b94');
    k.lathe([[0, 0], [0.045, 0], [0.075, 0.05], [0.07, 0.1], [0.035, 0.13], [0, 0.135]], 0.2, 0.345, 0, blue);
    k.lathe([[0, 0.008], [0.09, 0.01], [0.17, 0.045], [0.175, 0.045], [0.1, 0], [0, 0]], -0.25, 0.345, 0, blue);
    for (const [x, z] of [[0.42, 0.22], [0.4, -0.2], [-0.02, 0.25]]) k.lathe([[0.02, 0], [0.045, 0.04], [0.048, 0.04], [0.024, 0], [0, 0]], x, 0.345, z, ceramic());
  },

  kravat: (k, c, t) => bed(k, t.w, t.d, c),
  birKravat: (k, c, t) => bed(k, t.w, t.d, c),
  tumba(k) {
    k.scan('tungiStol');
    k.scan('vaza', 0, 0.5, 0, 0, { scale: 0.62 });
    lampShade(k, 0, 0.67, 0, 0.14, '#e9dcc0');
  },
  shkaf(k, c, t) {
    k.slab(t.w - 0.04, 0.06, t.d - 0.08, 0, 0, -0.02, wood(shade(c, 0.6)));
    cabinet(k, t.w, t.h - 0.06, t.d - 0.06, 4, wood(c), 0.06, -0.02);
  },
  tryumo(k, c, t) {
    const m = wood(c);
    cabinet(k, t.w, 0.2, t.d - 0.05, 2, m, 0.55);
    k.legs(t.w, t.d - 0.05, 0.55, m, 0.02, 0.012);
    for (const [r, mm, z, h] of [[0.36, m, 0.025, 0.02], [0.34, mirror(), 0.04, 0.012]]) k.add(new CylinderGeometry(r, r, h, 64), mm, 0, 1.2, -t.d / 2 + z, Math.PI / 2);
    k.scan('vaza', -0.34, 0.75, -0.04, 0, { scale: 0.65 });
  },
  ishStoli(k, c, t) {
    const z = -t.d / 2 + 0.3;
    const m = wood(c);
    k.slab(t.w, 0.03, 0.6, 0, 0.72, z, m, 0.006);
    const g = kit(new Group());
    cabinet(g, 0.4, 0.55, 0.5, 1, m, 0.12, 0, { rows: 3 });
    g.group.position.set(t.w / 2 - 0.24, 0, z);
    k.group.add(g.group);
    for (const x of [-1, 1]) for (const q of [-1, 1]) k.slab(0.035, 0.72, 0.035, x * (t.w / 2 - 0.02), 0, z + q * 0.27, mat(DARK, { rough: 0.45, metal: 0.6 }));
    k.slab(0.62, 0.37, 0.02, -0.12, 0.87, z - 0.15, mat('#0b0c0d', { rough: 0.4 }));
    k.box(0.605, 0.35, 0.002, -0.12, 0.882, z - 0.139, mat('#050608', { rough: 0.07 }));
    k.slab(0.05, 0.14, 0.03, -0.12, 0.75, z - 0.17, chrome());
    k.slab(0.22, 0.01, 0.17, -0.12, 0.75, z - 0.16, chrome());
    k.slab(0.42, 0.014, 0.13, -0.12, 0.75, z + 0.1, mat('#c9ccce', { rough: 0.5 }));
    k.slab(0.06, 0.02, 0.1, 0.17, 0.75, z + 0.1, mat('#c9ccce', { rough: 0.4 }), 0.01);
    k.scan('zamonaviyKreslo', -0.12, 0, 0.18, Math.PI, { scale: [0.75, 0.85, 0.75] });
  },

  garnitur(k, c, t) {
    const m = mat(c, { rough: 0.38 });
    const stone = mat('#8f8a82', { map: 'marmar', rough: 0.35, grain: false });
    k.box(t.w - 0.02, 0.1, 0.5, 0, 0, -0.04, mat('#2a2b2d', { rough: 0.5 }));
    cabinet(k, t.w, 0.76, 0.56, 4, m, 0.1, -0.03);
    k.slab(t.w + 0.01, 0.035, t.d, 0, 0.865, 0, stone, 0.004);
    k.box(t.w, 0.6, 0.012, 0, 0.9, -t.d / 2 + 0.008, mat('#e4e1d8', { map: 'koshin', rough: 0.35, grain: false }));
    k.slab(0.58, 0.008, 0.5, 0.62, 0.9, 0, mat('#08090a', { rough: 0.05 }));
    for (const x of [-0.14, 0.14]) for (const z of [-0.12, 0.11]) k.add(new TorusGeometry(z > 0 ? 0.085 : 0.07, 0.0015, 6, 40), mat('#6d7174', { rough: 0.4 }), 0.62 + x, 0.9085, z, Math.PI / 2);
    // Duxovka
    k.slab(0.585, 0.58, 0.02, 0.62, 0.2, 0.265, mat('#0c0d0e', { rough: 0.12 }), 0.004);
    k.slab(0.46, 0.014, 0.03, 0.62, 0.66, 0.295, chrome(), 0.006);
    // Moyka
    prism(k, (() => { const s = rounded(0.56, 0.42, 0.05); s.holes.push(rounded(0.5, 0.36, 0.05, Path)); return s; })(), 0.006, -0.6, 0.899, 0.02, chrome());
    prism(k, rounded(0.5, 0.36, 0.05), 0.002, -0.6, 0.9, 0.02, mat('#6f7376', { rough: 0.35, metal: 0.9 }));
    k.cyl(0.03, 0.002, -0.6, 0.902, 0.02, mat('#2b2d2f', { metal: 0.8, rough: 0.4 }));
    faucet(k, -0.6, 0.9, -0.23, 0.17, 0.22);
    const up = kit(new Group());
    cabinet(up, t.w, 0.72, 0.32, 4, m, 1.5);
    up.group.position.z = -t.d / 2 + 0.17;
    k.group.add(up.group);
    k.slab(0.58, 0.05, 0.3, 0.62, 1.45, -t.d / 2 + 0.17, chrome());
    k.scan('uzunVaza', -1.05, 0.9, -0.1, 0, { scale: 0.8 });
    k.scan('kaktus', -0.12, 0.9, -0.15, 0, { scale: 0.8 });
  },
  plita: (k) => k.scan('plita'),
  muzlatgich(k, c, t) {
    const m = mat(c, { rough: 0.32, metal: 0.85 });
    const z = -0.02;
    k.slab(t.w, t.h, t.d - 0.09, 0, 0, z - 0.02, mat('#4a4d50', { rough: 0.5 }));
    k.slab(t.w, 1.18, 0.05, 0, 0.04, t.d / 2 - 0.055, m, 0.008);
    k.slab(t.w, t.h - 1.235, 0.05, 0, 1.235, t.d / 2 - 0.055, m, 0.008);
    for (const y of [0.72, 1.3]) k.slab(0.016, 0.42, 0.018, -t.w / 2 + 0.06, y, t.d / 2 - 0.012, chrome(), 0.006);
  },
  orolcha(k, c, t) {
    const g = kit(new Group());
    cabinet(g, t.w - 0.1, 0.87, 0.58, 3, mat(c, { rough: 0.4 }));
    g.slab(t.w, 0.04, 0.88, 0, 0.87, 0.1, mat('#d8d4cb', { map: 'marmar', rough: 0.3, grain: false }), 0.005);
    g.group.position.z = -t.d / 2 + 0.33;
    k.group.add(g.group);
    for (const x of [-0.5, 0, 0.5]) k.scan('kursi', x, 0, 0.36, Math.PI);
    k.scan('vaza', 0.55, 0.91, -0.2);
  },
  kichikStol(k, c) {
    table(k, 1.15, 0.8, c);
    chairs(k, 1.15, 0.8, 2, false);
    k.scan('kaktus', 0, 0.76, 0);
  },

  vanna(k, c, t) {
    const m = ceramic(c);
    const outer = rounded(t.w, t.d, 0.1);
    outer.holes.push(rounded(t.w - 0.16, t.d - 0.15, 0.24, Path));
    prism(k, outer, 0.58, 0, 0, 0, m, 0.018);
    prism(k, rounded(t.w - 0.1, t.d - 0.1, 0.2), 0.03, 0, 0.12, 0, m);
    prism(k, rounded(t.w - 0.16, t.d - 0.15, 0.24), 0.004, 0, 0.4, 0, mat('#b9d3d6', { rough: 0.02 }));
    faucet(k, -t.w / 2 + 0.3, 0.57, -t.d / 2 + 0.045, 0.14, 0.1);
  },
  dush(k, c, t) {
    prism(k, rounded(t.w, t.d, 0.06), 0.09, 0, 0, 0, ceramic(), 0.015);
    const h = 1.92;
    k.box(t.w - 0.03, h, 0.008, 0, 0.09, t.d / 2 - 0.02, glass());
    for (const s of [-1, 1]) k.box(0.008, h, t.d - 0.03, s * (t.w / 2 - 0.02), 0.09, 0, glass());
    for (const x of [-1, 1]) k.slab(0.022, h + 0.02, 0.022, x * (t.w / 2 - 0.02), 0.09, t.d / 2 - 0.02, tap());
    k.slab(t.w - 0.02, 0.02, 0.022, 0, h + 0.09, t.d / 2 - 0.02, tap());
    k.slab(0.012, 0.3, 0.04, 0.12, 0.95, t.d / 2, tap());
    k.cyl(0.011, 1.15, 0, 0.95, -t.d / 2 + 0.05, tap());
    k.slab(0.2, 0.05, 0.05, 0, 1.0, -t.d / 2 + 0.05, tap(), 0.02);
    k.slab(0.02, 0.02, 0.2, 0, 2.08, -t.d / 2 + 0.14, tap());
    k.cyl(0.12, 0.012, 0, 2.05, -t.d / 2 + 0.24, tap());
  },
  unitaz(k, c, t) {
    const m = ceramic(c);
    const back = -t.d / 2;
    k.soft(0.37, 0.36, 0.16, 0, 0.42, back + 0.09, m, 0.035);
    k.soft(0.38, 0.03, 0.175, 0, 0.775, back + 0.09, m, 0.014);
    k.cyl(0.02, 0.008, 0, 0.805, back + 0.09, tap());
    const bowl = k.lathe([[0, 0], [0.115, 0], [0.11, 0.1], [0.12, 0.2], [0.165, 0.32], [0.18, 0.39], [0.17, 0.4], [0, 0.4]], 0, 0, 0.09, m);
    bowl.scale.set(1, 1, 1.3);
    k.soft(0.23, 0.4, 0.3, 0, 0, back + 0.19, m, 0.05);
    prism(k, oval(0.182, 0.232), 0.035, 0, 0.402, 0.09, m, 0.012);
  },
  rakovina(k, c, t) {
    cabinet(k, t.w - 0.03, 0.5, t.d - 0.05, 1, wood(c), 0.3, -0.015, { rows: 2 });
    const top = rounded(t.w, t.d, 0.03);
    top.holes.push(oval(0.2, 0.14, Path));
    prism(k, top, 0.05, 0, 0.8, 0, ceramic(), 0.008);
    const basin = k.lathe([[0, 0], [0.12, 0.015], [0.185, 0.07], [0.2, 0.118]], 0, 0.735, 0, mat('#ffffff', { rough: 0.08, double: true }));
    basin.scale.z = 0.7;
    k.cyl(0.018, 0.004, 0, 0.737, 0, chrome());
    faucet(k, 0, 0.85, -0.18, 0.12, 0.1);
    k.slab(t.w - 0.02, 0.74, 0.02, 0, 1.1, -t.d / 2 + 0.012, wood(c));
    k.box(t.w - 0.05, 0.71, 0.004, 0, 1.115, -t.d / 2 + 0.024, mirror());
  },
  kirMashina(k, c, t) {
    const face = t.d / 2 - 0.03;
    k.slab(t.w, t.h, t.d - 0.04, 0, 0, -0.012, mat(c, { rough: 0.3 }), 0.012);
    k.add(new TorusGeometry(0.17, 0.028, 16, 48), chrome(), 0, 0.41, face);
    k.add(new SphereGeometry(0.16, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#0e1114', { rough: 0.05 }), 0, 0.41, face - 0.01, Math.PI / 2).scale.y = 0.35;
    k.slab(t.w - 0.06, 0.09, 0.006, 0, 0.73, face, mat('#dfe1e2', { rough: 0.3 }));
    k.box(0.14, 0.05, 0.002, 0.13, 0.75, face + 0.004, mat('#07090b', { rough: 0.1 }));
    k.add(new CylinderGeometry(0.03, 0.03, 0.025, 32), chrome(), -0.02, 0.775, face + 0.01, Math.PI / 2);
  },

  gilam: (k, c, t) => k.slab(t.w, 0.014, t.d, 0, 0.002, 0, rugMat(t.w, t.d, c), 0.005),
  kichikGilam: (k, c, t) => k.slab(t.w, 0.014, t.d, 0, 0.002, 0, rugMat(t.w, t.d, c), 0.005),
  gul: (k) => k.scan('gul'),
  bargliGul: (k) => k.scan('bargliGul'),
  torsher(k, c) {
    k.cyl(0.14, 0.02, 0, 0, 0, mat(DARK, { rough: 0.35, metal: 0.8 }));
    k.cyl(0.011, 1.3, 0, 0.02, 0, mat(DARK, { rough: 0.35, metal: 0.8 }));
    lampShade(k, 0, 1.26, 0, 0.21, c, 0.3);
  },
  lyustra: (k) => k.scan('lyustra'),
  osmaChiroq: (k) => k.scan('osmaChiroq'),
  ventilyator: (k) => k.scan('ventilyator'),
  poyabzal(k, c, t) {
    cabinet(k, t.w, 0.85, t.d - 0.04, 2, wood(c), 0.03, -0.01, { rows: 2 });
    k.scan('uzunVaza', 0.28, 0.88, 0, 0, { scale: 0.8 });
  },

  oyna: (k) => k.scan('oyna'),
  yumaloqOyna(k, c, t) {
    for (const [r, m, z] of [[t.w / 2, mat(c, { rough: 0.35, metal: 0.7 }), -0.01], [t.w / 2 - 0.018, mirror(), 0.002]]) {
      k.add(new CylinderGeometry(r, r, 0.03, 72), m, 0, t.h / 2, z, Math.PI / 2);
    }
  },
  rasm: (k) => k.scan('rasm'),
  soat: (k) => k.scan('soat'),
  devorTv: (k, c, t) => tv(k, t.w, t.h, 0, 0),
  parda(k, c, t) {
    const m = mat(c, { map: 'mato', double: true, grain: false });
    const z = 0.07; // deraza tokchasidan oldinda
    k.add(drape(t.w * 0.72, t.h - 0.03, 15, 0.016, 5), tulle(), 0, 0.01, z - 0.05); // oq tyul
    k.cyl(0.013, t.w, 0, 0, 0, chrome()).rotation.z = Math.PI / 2;
    k.group.children.at(-1).position.set(0, t.h - 0.02, z);
    for (const s of [-1, 1]) {
      k.ball(0.028, (s * t.w) / 2, t.h - 0.02, z, chrome());
      k.add(drape(t.w * 0.22, t.h - 0.03, 5, 0.032, s + 2), m, s * t.w * 0.38, 0.01, z);
    }
  },
  javon(k, c, t) {
    k.slab(t.w, 0.03, t.d, 0, 0, 0, wood(c));
    books(k, -0.46, 0, 0.03, 0, 9);
    k.scan('kaktus', 0.22, 0.03, 0, 0, { scale: 0.9 });
  },
  konditsioner(k, c, t) {
    const m = mat(c, { rough: 0.3 });
    k.soft(t.w, t.h, t.d, 0, 0, 0, m, 0.04);
    k.slab(t.w - 0.08, 0.05, 0.012, 0, 0.03, t.d / 2 - 0.014, mat('#d9dcdd', { rough: 0.4 })).rotation.x = -0.5;
    k.box(t.w - 0.09, 0.006, 0.004, 0, 0.1, t.d / 2, mat('#6c7072'));
  },
  bra(k, c, t) {
    k.slab(0.07, 0.16, 0.02, 0, 0.05, -t.d / 2 + 0.012, chrome());
    k.slab(0.012, 0.012, 0.1, 0, 0.12, -0.04, chrome());
    lampShade(k, 0, 0.13, 0.01, 0.09, c, 0.15);
  },

  daraxt: (k) => k.scan('daraxt', 0, 0, 0, 0, yard),
  keksaDaraxt: (k) => k.scan('daraxt2', 0, 0, 0, 0, yard),
  archa: (k) => k.scan('archa', 0, 0, 0, 0, yard),
  buta: (k) => k.scan('buta', 0, 0, 0, 0, yard),
  gulzor(k) {
    for (const s of [-1, 1]) {
      k.scan('yashik', s * 0.5, 0, 0, 0, yard);
      for (let i = 0; i < 3; i++) {
        const x = s * 0.5 + (i - 1) * 0.28;
        if (s < 0) k.scan('binafsha', x, 0.34, i % 2 ? 0.05 : -0.04, i * 2.1, { ...yard, scale: 0.75 });
        else k.scan('gazaniya', s * 0.5, 0.34, (i - 1) * 0.07, 0, { ...yard, scale: [0.27, 1.1, 0.24] });
      }
    }
  },
  sori(k, c, t) {
    const m = wood(c, yard);
    for (let i = 0; i < 12; i++) k.slab(t.w / 12 - 0.008, 0.03, t.d, ((i + 0.5) / 12 - 0.5) * t.w, 0.44, 0, m);
    for (const z of [-1, 1]) k.slab(t.w, 0.1, 0.05, 0, 0.34, z * (t.d / 2 - 0.03), m);
    for (const x of [-1, 1]) k.slab(0.05, 0.1, t.d, x * (t.w / 2 - 0.03), 0.34, 0, m);
    for (const x of [-1, 0, 1]) for (const z of [-1, 1]) k.slab(0.09, 0.44, 0.09, x * (t.w / 2 - 0.06), 0, z * (t.d / 2 - 0.06), m, 0.01);
    for (const [w, d, x, z] of [[t.w, 0.045, 0, -t.d / 2 + 0.03], [0.045, t.d, -t.w / 2 + 0.03, 0], [0.045, t.d, t.w / 2 - 0.03, 0]]) {
      k.slab(w, 0.05, d, x, 0.93, z, m, 0.012);
      k.slab(w, 0.035, d, x, 0.56, z, m);
      const long = Math.max(w, d);
      const n = Math.round(long / 0.13);
      for (let i = 0; i <= n; i++) k.slab(0.024, 0.46, 0.024, w > d ? (i / n - 0.5) * (long - 0.05) : x, 0.47, w > d ? z : (i / n - 0.5) * (long - 0.05), m);
    }
    const pad = mat('#8e2231', { map: 'baxmal', yard: true });
    k.soft(t.w - 0.16, 0.08, t.d - 0.14, 0, 0.47, 0, pad, 0.035);
    k.slab(0.95, 0.035, 0.6, 0, 0.76, 0.1, m, 0.008);
    k.group.children.at(-1).position.y = 0.8;
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.slab(0.045, 0.26, 0.045, x * 0.42, 0.54, 0.1 + z * 0.24, m);
    for (const x of [-0.75, 0, 0.75]) k.add(pillow(0.62, 0.17, 0.36, x + 2), mat('#b98a3a', { map: 'baxmal', yard: true }), x, 0.7, -t.d / 2 + 0.2, 1.15);
  },
  ishkom(k, c, t) {
    const metal = mat('#4c5450', { metal: 0.6, rough: 0.5, yard: true });
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) k.box(0.05, 2.25, 0.05, sx * (t.w / 2 - 0.05), 0, sz * (t.d / 2 - 0.05), metal);
    for (let i = 0; i <= 8; i++) k.box(0.025, 0.025, t.d, (i / 8 - 0.5) * (t.w - 0.1), 2.25, 0, metal);
    for (let i = 0; i <= 4; i++) k.box(t.w, 0.025, 0.025, 0, 2.275, (i / 4 - 0.5) * (t.d - 0.1), metal);
    const bark = wood('#4a3626', yard);
    for (const s of [-1, 1]) k.cyl(0.045, 2.3, s * (t.w / 2 - 0.14), 0, -t.d / 2 + 0.1, bark, 0.025);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.scan('buta', ((i + 0.5) / 4 - 0.5) * t.w, 2.12, ((j + 0.5) / 3 - 0.5) * t.d, i * 2.1 + j * 1.3, { ...yard, scale: [1.05, 0.38, 1.05] });
    const grape = mat('#3a2140', { rough: 0.35, yard: true });
    const rnd = random(21);
    for (let i = 0; i < 12; i++) {
      const [x, z] = [(rnd() - 0.5) * t.w * 0.85, (rnd() - 0.5) * t.d * 0.8];
      for (let q = 0; q < 16; q++) {
        const f = q / 16;
        k.add(new SphereGeometry(0.016, 8, 6), grape, x + Math.cos(q * 2.4) * 0.05 * (1 - f), 2.12 - f * 0.18, z + Math.sin(q * 2.4) * 0.05 * (1 - f));
      }
    }
  },
  mashina: (k) => k.scan('mashina', 0, 0, 0, 0, yard),
  bogStoli: (k) => k.scan('bogStoli', 0, 0, 0, 0, yard),
  skameyka: (k, c, t) => k.scan('skameyka', 0, 0, 0, 0, { ...yard, tint: c !== t.color && { color: c, mean: 0.1 } }),
  hovliChiroq(k, c) {
    const m = mat(c, { rough: 0.45, metal: 0.7, yard: true });
    k.lathe([[0, 0], [0.12, 0], [0.12, 0.03], [0.06, 0.08], [0.035, 0.16], [0, 0.16]], 0, 0, 0, m);
    k.cyl(0.03, 2.0, 0, 0.1, 0, m, 0.024);
    k.ball(0.15, 0, 2.2, 0, mat('#fff3da', { glow: 0.5, rough: 0.3, yard: true }));
    k.cyl(0.07, 0.03, 0, 2.05, 0, m, 0.09);
  },
};

const TOOLS = { kit, pillow, cabinet, prism, rounded, oval, tv, lampShade, books, shade, faucet, duvet };
Object.assign(MODELS, bathModels(TOOLS), yardModels(TOOLS), serviceModels(TOOLS), trend(TOOLS));

// Bir marta yig'ilgan buyum eslab qolinadi, keyin faqat nusxasi olinadi.
const ready = new Map();
function remember(key, build) {
  if (ready.has(key)) return ready.get(key).clone();
  missing = false;
  const g = build();
  if (missing) {
    g.userData.partial = true; // yuklangach qayta yig'iladi
    return g;
  }
  g.traverse((o) => { if (o.geometry) o.geometry.userData.shared = true; });
  ready.set(key, g);
  if (ready.size > 240) ready.delete(ready.keys().next().value);
  return g.clone();
}

export const buildModel = (type, color) => remember(`${type}|${color}`, () => makeModel(type, color));
export const buildWindow = (o, color) => remember(`rom|${o.type}|${o.width}|${o.height}|${o.thick}|${color}`, () => makeWindow(o, color));
export const buildDoor = (o, color, open, cutAt = null) => remember(`eshik|${o.type}|${o.width}|${o.height}|${o.thick}|${o.a === 'outside'}|${color}|${open}|${cutAt}`, () => makeDoor(o, color, open, cutAt));

function makeModel(type, color) {
  const k = kit();
  MODELS[type](k, color, ITEMS[type]);
  // Skaner hali yuklanmagan bo'lsa, o'rnida shaffof quti turadi: tanlasa, sursa bo'ladi.
  if (!k.group.children.length) {
    const { w, d, h } = ITEMS[type];
    k.box(w, h, d, 0, 0, 0, SOON);
    return k.group;
  }
  return merge(k.group);
}

/** Dizaynga kerakli modellarni yuklashni boshlaydi. */
const asked = new Set();
export function preload(types) {
  for (const type of new Set(types)) {
    if (asked.has(type)) continue;
    asked.add(type);
    const g = kit();
    MODELS[type]?.(g, ITEMS[type].color, ITEMS[type]);
    g.group.traverse((o) => !o.geometry?.userData.shared && o.geometry?.dispose());
  }
}

/** Rom: akfa ramka, tavaqalar va oyna. O'rtasi (0, 0, 0) da, pasti y = 0. */
function makeWindow({ width: w, height: h, thick, type }, color) {
  const k = kit();
  const m = frameMat(color);
  const seal = mat('#17191b', { rough: 0.8, yard: true });
  const f = 0.055;
  const depth = 0.07;
  const bar = (bw, bh, bd, x, y, z = 0) => k.slab(bw, bh, bd, x, y, z, m, 0.006);
  bar(w, f, depth, 0, 0);
  bar(w, f, depth, 0, h - f);
  for (const s of [-1, 1]) bar(f, h, depth, s * (w / 2 - f / 2), 0);
  if (type === 'panorama' || type === 'surmaRom') {
    // Katta oynalar: panorama ochilmaydi, surma romning tavaqalari ikki yo'lakda yuradi
    const slide = type === 'surmaRom';
    const n = Math.max(slide ? 2 : 1, Math.round(w / (slide ? 1.15 : 1.5)));
    const one = (w - 2 * f) / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + f + one * (i + 0.5);
      const z = slide ? (i % 2 ? 0.02 : -0.02) : 0;
      const s = slide ? 0.05 : 0.018;
      const [lw, lh] = [one + (slide ? 0.03 : 0), h - 2 * f];
      for (const y of [f, h - f - s]) bar(lw, s, 0.034, x, y, z);
      for (const q of [-1, 1]) bar(s, lh, 0.034, x + q * (lw / 2 - s / 2), f, z);
      k.box(lw - 2 * s, lh - 2 * s, 0.014, x, f + s, z, glass());
      if (slide && h > 1) k.slab(0.018, 0.32, 0.03, x + (i % 2 ? -1 : 1) * (lw / 2 - 0.026), h * 0.42, z + 0.03, chrome(true), 0.006);
    }
    if (slide) bar(w, 0.018, 0.13, 0, 0);
    return merge(k.group);
  }
  const panes = type === 'vitraj' ? Math.max(2, Math.round(w / 0.8)) : type === 'tepaRom' ? Math.max(1, Math.round(w / 0.9)) : w < 1 ? 1 : w < 1.75 ? 2 : Math.max(3, Math.round(w / 0.8));
  const pw = (w - 2 * f) / panes;
  const levels = type === 'vitraj' ? [[f, h * 0.28], [h * 0.28 + 0.03, h - f]] : [[f, h - f]];
  for (let i = 0; i < panes; i++) {
    const x = -w / 2 + f + pw * (i + 0.5);
    if (i) bar(0.03, h - 2 * f, depth, x - pw / 2, f);
    for (const [y0, y1] of levels) {
      // Har bir tavaqaning o'z ramkasi va qora rezinasi bor.
      const s = 0.048;
      const [sw, sh] = [pw - 0.02, y1 - y0 - 0.004];
      bar(sw, s, 0.06, x, y0 + 0.002, 0.012);
      bar(sw, s, 0.06, x, y1 - s - 0.002, 0.012);
      for (const q of [-1, 1]) bar(s, sh, 0.06, x + q * (sw / 2 - s / 2), y0 + 0.002, 0.012);
      for (const q of [-1, 1]) k.box(0.006, sh - 2 * s, 0.03, x + q * (sw / 2 - s - 0.002), y0 + s, 0.01, seal);
      k.box(sw - 2 * s, sh - 2 * s, 0.012, x, y0 + s, 0.01, glass());
      if (type === 'shprosRom') {
        const [gw, gh] = [sw - 2 * s, sh - 2 * s];
        const [nx, ny] = [Math.max(2, Math.round(gw / 0.3)), Math.max(2, Math.round(gh / 0.36))];
        for (let q = 1; q < nx; q++) k.box(0.02, gh, 0.026, x - gw / 2 + (gw * q) / nx, y0 + s, 0.01, m);
        for (let q = 1; q < ny; q++) k.box(gw, 0.02, 0.026, x, y0 + s - 0.01 + (gh * q) / ny, 0.01, m);
      }
    }
  }
  if (type !== 'vitraj') {
    if (h > 0.5) k.slab(0.022, 0.12, 0.03, -w / 2 + f + 0.035, h / 2 - 0.06, 0.055, chrome(true), 0.008);
    k.slab(w + 0.1, 0.025, thick + 0.12, 0, -0.026, 0, mat('#f1f0ec', { rough: 0.35, yard: true }), 0.006);
  } else for (let i = 1; i < 2; i++) bar(w - 2 * f, 0.03, depth, 0, h * 0.28);
  return merge(k.group);
}

const LEAVES = ['tekisEshik', 'klassikEshik', 'shishaEshik', 'loftEshik', 'surmaEshik', 'temirEshik', 'balkonEshik'];
/** Turli eshiklarning tavaqasi. x - tavaqa o'rtasi, s - oshiq qaysi tomonda. */
function leafOf(type, k, { x, lw, lh, s, m, dark, out, cut }) {
  if (!LEAVES.includes(type)) return;
  const handle = (metal, long = 0) => {
    if (lh < 1.1) return;
    for (const z of [-1, 1]) {
      if (long) {
        k.slab(0.02, long, 0.02, x + s * (lw / 2 - 0.07), 1.05 - long / 2, z * 0.06, metal, 0.008);
        for (const y of [-1, 1]) k.slab(0.014, 0.014, 0.05, x + s * (lw / 2 - 0.07), 1.05 + y * long * 0.4, z * 0.04, metal, 0.005);
      } else {
        k.slab(0.045, 0.045, 0.008, x + s * (lw / 2 - 0.06), 1, z * 0.024, metal);
        k.slab(0.12, 0.016, 0.016, x + s * (lw / 2 - 0.1), 1.015, z * 0.056, metal, 0.007);
        k.slab(0.016, 0.016, 0.04, x + s * (lw / 2 - 0.055), 1.015, z * 0.038, metal, 0.007);
      }
    }
  };
  const black = mat('#1b1c1e', { rough: 0.4, metal: 0.6, yard: out });
  /** Tavaqa ramkasi: rail - eni. */
  const frame = (rail, deep, low = rail) => {
    for (const q of [-1, 1]) k.slab(rail, lh, deep, x + q * (lw / 2 - rail / 2 - 0.003), 0.005, 0, m, 0.004);
    k.slab(lw - 2 * rail, low, deep, x, 0.005, 0, m, 0.004);
    if (!cut) k.slab(lw - 2 * rail, rail, deep, x, lh - rail, 0, m, 0.004);
  };
  if (type === 'tekisEshik') {
    k.slab(lw - 0.006, lh, 0.042, x, 0.005, 0, m, 0.003);
    for (const z of [-1, 1]) k.box(0.006, lh, 0.002, x - s * (lw / 2 - 0.12), 0.005, z * 0.0215, black);
    handle(black);
  } else if (type === 'klassikEshik') {
    k.slab(lw - 0.006, lh, 0.04, x, 0.005, 0, m, 0.003);
    // Bo'rtma ramkalar: pastda kichik, tepada baland
    const panel = (y0, y1) => {
      if (y1 - y0 < 0.15) return;
      const [pw, ph] = [lw - 0.24, y1 - y0];
      for (const z of [-1, 1]) {
        for (const q of [-1, 1]) k.slab(0.028, ph, 0.02, x + q * (pw / 2 - 0.014), y0, z * 0.024, dark, 0.008);
        for (const y of [y0, y1 - 0.028]) k.slab(pw, 0.028, 0.02, x, y, z * 0.024, dark, 0.008);
        k.slab(pw - 0.12, ph - 0.12, 0.014, x, y0 + 0.06, z * 0.022, m, 0.006);
      }
    };
    panel(0.14, Math.min(lh - 0.05, 0.78));
    panel(0.92, lh - 0.13);
    handle(mat('#b08d45', { rough: 0.3, metal: 1, yard: out }));
  } else if (type === 'shishaEshik') {
    frame(0.11, 0.04, 0.24);
    k.box(lw - 0.22, lh - (cut ? 0.24 : 0.35), 0.01, x, 0.24, 0, glass());
    for (let y = 0.72; y < lh - 0.2; y += 0.48) k.slab(lw - 0.22, 0.022, 0.03, x, y, 0, m, 0.004);
    handle(chrome(out));
  } else if (type === 'loftEshik') {
    frame(0.035, 0.035);
    k.box(lw - 0.07, lh - 0.05, 0.008, x, 0.03, 0, glass());
    k.box(0.018, lh - 0.05, 0.026, x, 0.03, 0, m);
    for (let i = 1; i < 5; i++) if (0.42 * i < lh - 0.1) k.box(lw - 0.07, 0.018, 0.026, x, 0.42 * i, 0, m);
    handle(black, 0.4);
  } else if (type === 'surmaEshik') {
    // Tik taxtalar, ustidan Z shaklidagi reyka
    const n = Math.max(4, Math.round(lw / 0.14));
    for (let i = 0; i < n; i++) k.slab(lw / n - 0.004, lh, 0.03, x - lw / 2 + (lw * (i + 0.5)) / n, 0.02, 0, i % 2 ? m : dark, 0.003);
    for (const y of [0.1, 0.98, lh - 0.18]) if (y + 0.12 < lh) k.slab(lw, 0.12, 0.018, x, y, 0.022, dark, 0.003);
    handle(black, 0.3);
  } else if (type === 'temirEshik') {
    k.slab(lw - 0.006, lh, 0.06, x, 0.005, 0, m, 0.005);
    for (const z of [-1, 1]) for (let i = 0; i < 6; i++) if (0.3 + i * 0.3 < lh - 0.1) k.slab(lw - 0.2, 0.012, 0.008, x, 0.3 + i * 0.3, z * 0.032, black, 0.003);
    if (lh > 1.6) k.ball(0.012, x, 1.55, 0.034, chrome(out));
    if (lh > 1.3) for (const z of [-1, 1]) k.slab(0.05, 0.05, 0.01, x + s * (lw / 2 - 0.06), 1.22, z * 0.033, chrome(out), 0.004);
    handle(chrome(out));
  } else {
    frame(0.075, 0.06);
    k.box(lw - 0.15, lh - 0.12, 0.014, x, 0.07, 0, glass());
    if (lh > 0.9) k.slab(lw - 0.15, 0.06, 0.05, x, 0.78, 0, m, 0.004);
    handle(chrome(out));
  }
}

/** Eshik: kesaki va tavaqa. `open` ochilish burchagi, +z tomonga ochiladi. */
function makeDoor({ width: w, height: h, thick, a, type = 'eshik' }, color, open, cutAt = null) {
  const k = kit();
  const out = a === 'outside';
  const steel = { loftEshik: ['#1b1c1e', 0.45, 0.5], temirEshik: ['#3a3029', 0.5, 0.35], balkonEshik: ['#efefec', 0.32, 0] }[type];
  const m = steel ? mat(steel[0], { rough: steel[1], metal: steel[2], yard: out }) : type === 'tekisEshik' ? mat(shade(color, 1), { rough: 0.42, yard: out }) : wood(color, { yard: out });
  const dark = steel ? m : wood(shade(color, 0.86), { yard: out });
  const f = 0.045;
  const top = cutAt ?? h;
  for (const s of [-1, 1]) {
    k.slab(f, top, thick + 0.02, s * (w / 2 - f / 2), 0, 0, m);
    for (const z of [-1, 1]) k.slab(0.07, top + (cutAt ? 0 : 0.05), 0.014, s * (w / 2 + 0.025), 0, z * (thick / 2 + 0.013), m);
  }
  if (!cutAt) {
    k.slab(w, f, thick + 0.02, 0, h - f, 0, m);
    for (const z of [-1, 1]) k.slab(w + 0.12, 0.07, 0.014, 0, h - 0.02, z * (thick / 2 + 0.013), m);
  }
  if (type === 'arka') return merge(k.group); // faqat atrofi bezatilgan
  const count = w > 1.25 ? 2 : 1;
  const lw = (w - 2 * f) / count;
  const lh = cutAt ? cutAt - 0.005 : h - f - 0.01;
  for (let i = 0; i < count; i++) {
    const s = i === 0 ? 1 : -1;
    const hinge = new Group();
    const slide = type === 'surmaEshik' && !out;
    hinge.position.set(-s * (w / 2 - f), 0, thick / 2 - 0.02);
    if (slide) hinge.position.set(-s * (w / 2 - f) - s * lw * (open ? 0.8 : 0), 0, thick / 2 + 0.05);
    else hinge.rotation.y = -s * open;
    const leaf = kit(hinge);
    const x = (s * lw) / 2;
    const rail = 0.12;
    leafOf(type, leaf, { x, lw, lh, s, m, dark, out, cut: Boolean(cutAt) });
    if (slide && !cutAt && i === 0) {
      const steelRail = mat('#1b1c1e', { rough: 0.45, metal: 0.6 });
      k.slab(w * 1.95, 0.045, 0.012, -s * w * 0.45, h + 0.09, thick / 2 + 0.035, steelRail);
      for (const q of [0.2, 0.8]) leaf.slab(0.035, 0.24, 0.012, x - lw / 2 + lw * q, h - 0.12, 0.028, steelRail);
    }
    if (LEAVES.includes(type)) {
      k.group.add(hinge);
      continue;
    }
    // Ramka va ichiga botgan ikkita panel
    for (const q of [-1, 1]) leaf.slab(rail, lh, 0.04, x + q * (lw / 2 - rail / 2 - 0.003), 0.005, 0, m);
    leaf.box(lw - 2 * rail, lh - 0.04, 0.018, x, 0.02, 0, dark);
    for (const [y, rh] of [[0.005, 0.2], [0.86, 0.13], [lh - 0.12, 0.125]]) if (y + rh <= lh + 0.01) leaf.slab(lw - 2 * rail, rh, 0.04, x, y, 0, m);
    if (lh > 1.05) {
      for (const z of [-1, 1]) {
        leaf.slab(0.035, 0.16, 0.006, s * (lw - 0.06), 0.93, z * 0.023, chrome(out));
        leaf.slab(0.11, 0.016, 0.016, s * (lw - 0.1), 1.02, z * 0.058, chrome(out), 0.007);
        leaf.slab(0.016, 0.016, 0.05, s * (lw - 0.055), 1.02, z * 0.04, chrome(out), 0.007);
      }
    }
    k.group.add(hinge);
  }
  return merge(k.group);
}
