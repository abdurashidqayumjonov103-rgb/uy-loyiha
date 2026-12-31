// Xonaga tushgan nurning taqsimoti. gi-worker.js hisoblaydi, bu yerda natija ikki joyga yoziladi:
// devor, pol va shiftga - yorug'lik xaritasi (har 6 sm da bitta nuqta), mebelga - havodagi nuqtalar to'ri.
import {
  DataTexture, Data3DTexture, DataUtils, RGBAFormat, HalfFloatType, LinearFilter, ClampToEdgeWrapping, Vector3, Vector4, Color, ShaderChunk,
} from '../vendor/three.js';
import { PHONE } from './device.js';
import { WALL_H, STOREY } from './geometry.js';

export const BASE = 0.3; // birinchi qavat poli yerdan shuncha baland
const SIZE = 1024;
const PAD = 2;
const FACES = ['floor', 'top', 'n', 's', 'w', 'e'];

// ---------- Joylashuv ----------

const layouts = new WeakMap();
/** Har xonaning olti yuzasi xaritaning qayerida turadi. */
export function layout(plan) {
  if (layouts.has(plan)) return layouts.get(plan);
  const all = [];
  plan.floors.forEach((f, floor) => f.rooms.forEach((room) => {
    const y = BASE + floor * STOREY;
    const { x, y: z, w, d } = room;
    const shape = {
      floor: { origin: [x, y, z], ax: [1, 0, 0], ay: [0, 0, 1], n: [0, 1, 0], size: [w, d] },
      top: { origin: [x, y + WALL_H, z], ax: [1, 0, 0], ay: [0, 0, 1], n: [0, -1, 0], size: [w, d] },
      n: { origin: [x, y, z], ax: [1, 0, 0], ay: [0, 1, 0], n: [0, 0, 1], size: [w, WALL_H] },
      s: { origin: [x, y, z + d], ax: [1, 0, 0], ay: [0, 1, 0], n: [0, 0, -1], size: [w, WALL_H] },
      w: { origin: [x, y, z], ax: [0, 0, 1], ay: [0, 1, 0], n: [1, 0, 0], size: [d, WALL_H] },
      e: { origin: [x + w, y, z], ax: [0, 0, 1], ay: [0, 1, 0], n: [-1, 0, 0], size: [d, WALL_H] },
    };
    all.push({ floor, room, faces: FACES.map((id) => ({ id, ...shape[id] })) });
  }));
  let cell = 0.06;
  for (;;) {
    const list = all.flatMap((r) => r.faces);
    for (const f of list) {
      f.cols = Math.max(2, Math.ceil(f.size[0] / cell));
      f.rows = Math.max(2, Math.ceil(f.size[1] / cell));
    }
    list.sort((a, b) => b.rows - a.rows);
    let [x, y, tall] = [0, 0, 0];
    for (const f of list) {
      if (x + f.cols + PAD * 2 > SIZE) {
        x = 0;
        y += tall;
        tall = 0;
      }
      f.px = x + PAD;
      f.py = y + PAD;
      x += f.cols + PAD * 2;
      tall = Math.max(tall, f.rows + PAD * 2);
    }
    if (y + tall <= SIZE) break;
    cell *= 1.12;
  }
  const result = { cell, rooms: all, byId: new Map(all.map((r) => [`${r.floor}|${r.room.id}`, r])) };
  layouts.set(plan, result);
  return result;
}

/** Devor nuqtasining xaritadagi o'rni. pos: qavat koordinatasida [x, y, z, ...]. */
export function lightUv(plan, floor, room, face, pos) {
  const { cell, byId } = layout(plan);
  const f = byId.get(`${floor}|${room.id}`).faces.find((v) => v.id === face);
  const uv = [];
  const y0 = BASE + floor * STOREY;
  for (let i = 0; i < pos.length; i += 3) {
    const p = [pos[i] - f.origin[0], pos[i + 1] + y0 - f.origin[1], pos[i + 2] - f.origin[2]];
    const at = (a, size, n) => Math.min(n - 0.5, Math.max(0.5, Math.min(size, Math.max(0, p[0] * a[0] + p[1] * a[1] + p[2] * a[2])) / cell));
    uv.push((f.px + at(f.ax, f.size[0], f.cols)) / SIZE, (f.py + at(f.ay, f.size[1], f.rows)) / SIZE);
  }
  return uv;
}

// ---------- Shader ----------

const half = () => new Uint16Array(SIZE * SIZE * 4);
const plate = new DataTexture(half(), SIZE, SIZE, RGBAFormat, HalfFloatType);
plate.minFilter = LinearFilter;
plate.magFilter = LinearFilter;
const cube = () => {
  const t = new Data3DTexture(new Uint16Array(4), 1, 1, 1);
  t.format = RGBAFormat;
  t.type = HalfFloatType;
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  t.wrapS = ClampToEdgeWrapping;
  t.wrapT = ClampToEdgeWrapping;
  t.wrapR = ClampToEdgeWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
};
export const giUniforms = {
  giMap: { value: plate },
  giA: { value: cube() }, // o'rtacha rang, a - tayyor
  giB: { value: cube() }, // qayerdan ko'proq kelishi
  giAt: { value: new Vector3() },
  giSize: { value: new Vector3(1, 1, 1) },
  giOn: { value: 0 },
  giGain: { value: 1 },
  giMean: { value: 1 },
  giKnown: { value: 0 }, // turgan xona hisoblangan: hali hisoblanmagan qo'shni xona ham shunga yaqin yoritiladi
  giSoft: { value: 0.3 }, // fotograflar qo'yadigan yumshoq qo'shimcha nur: derazali devor qop-qorong'i bo'lmaydi
  giLo: { value: new Vector3() }, // turgan xonaning burchaklari: akslar to'g'ri joyida ko'rinsin
  giHi: { value: new Vector3() },
  giEye: { value: new Vector4() }, // xona surati olingan nuqta, w - yoqilgan
};

const HEAD = `
  varying vec2 vLm;
  varying vec3 vGi;
  uniform sampler2D giMap;
  uniform highp sampler3D giA, giB;
  uniform vec3 giAt, giSize, giLo, giHi;
  uniform vec4 giEye;
  uniform float giOn, giGain, giMean, giSoft, giKnown;
  /** Aks nuri xona devoriga yetib borgan nuqtadan olinadi. */
  vec3 giRay(vec3 r) {
    vec3 p = clamp(vGi, giLo, giHi); // devor qalinligidagi yuzalar ham shu xonaniki
    if (giEye.w < 0.5 || distance(p, vGi) > 0.6) return r;
    vec3 t = max((giHi - p) / r, (giLo - p) / r);
    return normalize(p + r * max(0.0, min(t.x, min(t.y, t.z))) - giEye.xyz);
  }`;
const envChunk = ShaderChunk.envmap_physical_pars_fragment.replace(
  'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',
  'reflectVec = giRay( transformDirectionByInverseViewMatrix( reflectVec, viewMatrix ) );',
);

const done = new WeakSet();
/** Nusxa olingan materialga nur ikkinchi marta o'rgatilmaydi. */
export const sameLight = (from, to) => { if (done.has(from)) done.add(to); };
/** Ichkaridagi materialga xona nurini o'qishni o'rgatadi. */
export function lit(m) {
  if (done.has(m) || !m.isMeshStandardMaterial) return;
  done.add(m);
  const before = m.onBeforeCompile;
  const key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : before.toString();
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, giUniforms);
    s.vertexShader = s.vertexShader
      .replace('void main() {', 'attribute vec2 lm;\nvarying vec2 vLm;\nvarying vec3 vGi;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vLm = lm;\n vGi = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', `${HEAD}\n${envChunk}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        {
          vec3 wn = transformNormalByInverseViewMatrix(geometryNormal, viewMatrix);
          vec3 fn = transformNormalByInverseViewMatrix(nonPerturbedNormal, viewMatrix);
          vec3 q = (vGi + fn * 0.14 - giAt) / giSize;
          vec4 a = texture(giA, q);
          vec3 b = texture(giB, q).xyz / max(a.a, 0.001);
          float to = max(0.06, 1.0 + dot(b, wn));
          vec4 e = vec4(a.rgb * to, a.a);
          if (vLm.x > 0.0) {
            e = texture2D(giMap, vLm);
            e.rgb *= clamp(to / max(0.06, 1.0 + dot(b, fn)), 0.5, 1.6);
          }
          e.rgb = e.rgb / max(e.a, 0.001) * giGain;
          e.rgb = mix(e.rgb, vec3(giMean) * clamp(0.55 + 0.6 * dot(e.rgb, vec3(0.2126, 0.7152, 0.0722)) / giMean, 0.0, 1.0), giSoft);
          float on = smoothstep(0.02, 0.5, e.a);
          e.rgb = mix(vec3(giMean) * 0.75, e.rgb, on);
          on = giOn * max(on, giKnown);
          float shade = clamp(dot(e.rgb, vec3(0.2126, 0.7152, 0.0722)) / giMean, 0.0, 1.3);
          irradiance = mix(irradiance, e.rgb, on);
          radiance *= mix(1.0, mix(shade, 1.0, 0.15), on);
          // Deraza aksi polni oqartirib yubormasin
          radiance /= 1.0 + on * dot(radiance, vec3(0.2126, 0.7152, 0.0722)) / 0.55;
        }`);
  };
  m.customProgramCacheKey = () => `gi|${key}`;
  m.needsUpdate = true;
}

// ---------- Sirtlarning rangi ----------

const tones = new WeakMap();
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
pen.canvas.width = 8;
pen.canvas.height = 8;
/** Sirt nurning qancha qismini qaytaradi (chiziqli RGB). */
function tone(m) {
  if (tones.has(m)) return tones.get(m);
  const c = m.userData.tone ? new Color(m.userData.tone) : m.color.clone();
  const image = !m.userData.tone && m.map?.image;
  if (image) {
    pen.drawImage(image, 0, 0, 8, 8);
    const px = pen.getImageData(0, 0, 8, 8).data;
    const avg = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 99) continue;
      for (let a = 0; a < 3; a++) avg[a] += (px[i + a] / 255) ** 2.2;
      n++;
    }
    if (n) c.multiply(new Color(avg[0] / n, avg[1] / n, avg[2] / n));
  }
  const k = m.metalness > 0.5 && !m.metalnessMap ? 0.7 : 1;
  const t = [c.r, c.g, c.b].map((v) => Math.min(0.86, Math.max(0.02, v * k)));
  if (!m.map || image) tones.set(m, t);
  return t;
}

const solid = (o) => o.isMesh && !o.userData.thin && !o.isInstancedMesh && !o.material.transparent && !o.material.alphaTest && o.geometry.attributes.position;
const point = new Vector3();
/** Uchburchaklar ro'yxati: har biriga 9 son. */
function triangles(geometry, matrix, out) {
  const { position } = geometry.attributes;
  const { index } = geometry;
  const n = index ? index.count : position.count;
  for (let i = 0; i < n; i++) {
    point.fromBufferAttribute(position, index ? index.getX(i) : i);
    if (matrix) point.applyMatrix4(matrix);
    out.push(point.x, point.y, point.z);
  }
}

// ---------- Hisoblash navbati ----------

const ROUNDS = PHONE ? [12, 40] : (navigator.hardwareConcurrency || 4) >= 6 ? [12, 36, 80, 160] : [12, 36, 90]; // har nuqtaga nechta nur: avval tez va taxminiy, keyin aniqroq
const DEPTH = 4;
const GRID = 0.32;
const LAYERS = 8;

/**
 * onReady(xona kaliti) - xona nuri yangilandi.
 */
export function createLight(onReady) {
  const cores = navigator.hardwareConcurrency || 4;
  const count = Math.max(1, Math.min(PHONE ? 2 : 4, cores - 1));
  let team = [];
  try {
    team = Array.from({ length: count }, () => {
      const w = new Worker(new URL('./gi-worker.js', import.meta.url), { type: 'module' });
      w.known = new Set();
      w.onmessage = ({ data }) => finish(w, data);
      w.onerror = () => { team = team.filter((v) => v !== w); };
      return w;
    });
  } catch { /* eski brauzer: avvalgi yorug'lik qoladi */ }

  let plan;
  let map; // layout(plan)
  let epoch = 0;
  let queue = [];
  let jobs = new Map();
  let state = new Map(); // xona kaliti -> yig'ilgan natija
  let ids = 0;
  let order = [];
  let grid; // {nx, ny, nz}
  let points = new Map();
  let paused = false;

  function reset(next) {
    plan = next;
    map = layout(plan);
    const { w, d } = plan.house;
    grid = { nx: Math.ceil(w / GRID), ny: LAYERS * plan.floors.length, nz: Math.ceil(d / GRID), w, d, h: STOREY * plan.floors.length };
    const n = grid.nx * grid.ny * grid.nz * 4;
    for (const k of ['giA', 'giB']) {
      giUniforms[k].value.dispose();
      const t = cube();
      t.image = { data: new Uint16Array(n), width: grid.nx, height: grid.ny, depth: grid.nz };
      t.needsUpdate = true;
      giUniforms[k].value = t;
    }
    giUniforms.giSize.value.set(w, grid.h, d);
    plate.image.data.fill(0);
    plate.needsUpdate = true;
    points = new Map(map.rooms.map((r) => {
      const { room, floor } = r;
      const list = [];
      const cells = [];
      for (let k = 0; k < grid.nz; k++) {
        const z = ((k + 0.5) / grid.nz) * d;
        if (z < room.y - GRID || z > room.y + room.d + GRID) continue;
        for (let i = 0; i < grid.nx; i++) {
          const x = ((i + 0.5) / grid.nx) * w;
          if (x < room.x - GRID || x > room.x + room.w + GRID) continue;
          for (let j = 0; j < LAYERS; j++) {
            const y = ((j + 0.5) / LAYERS) * STOREY;
            const own = x > room.x + 0.02 && x < room.x + room.w - 0.02 && z > room.y + 0.02 && z < room.y + room.d - 0.02 && y < WALL_H - 0.02;
            cells.push({ at: k * grid.nx * grid.ny + (j + floor * LAYERS) * grid.nx + i, i, j, k, p: own ? list.length / 3 : -1 });
            if (own) list.push(x, BASE + floor * STOREY + y, z);
          }
        }
      }
      return [`${floor}|${room.id}`, { cells, list: new Float32Array(list) }];
    }));
    state = new Map();
  }

  /** Uy yoki mebel o'zgardi. walls: qo'zg'almas qismlar, items: buyumlar, lamps: xona -> chiroqlar. */
  function update({ plan: next, walls, items, env, lamps }) {
    if (!team.length) return;
    if (next !== plan) reset(next);
    epoch++;
    jobs.clear();
    queue = [];
    const colors = [];
    const known = new Map();
    const colorOf = (m) => {
      if (!known.has(m)) {
        known.set(m, colors.length / 3);
        colors.push(...tone(m));
      }
      return known.get(m);
    };
    let world = null;
    if (walls) {
      const pos = [];
      const mats = [];
      for (const o of walls) {
        if (!solid(o)) continue;
        const from = pos.length;
        triangles(o.geometry, o.userData.home, pos);
        const c = colorOf(o.material);
        for (let i = from; i < pos.length; i += 9) mats.push(c);
      }
      world = { pos: new Float32Array(pos), mats: new Uint16Array(mats), used: [...known.keys()] };
      update.used = world.used;
    } else update.used.forEach(colorOf); // devorlar ranglarining tartibi o'zgarmaydi
    const things = [];
    const shapes = new Map();
    for (const o of items) {
      if (!solid(o)) continue;
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const box = g.boundingBox.clone().applyMatrix4(o.userData.home);
      things.push({ shape: g.uuid, mat: colorOf(o.material), inv: [...o.userData.home.clone().invert().elements], lo: box.min.toArray(), hi: box.max.toArray() });
      shapes.set(g.uuid, g);
    }
    const flat = new Map();
    const shapeOf = (id) => {
      if (!flat.has(id)) {
        const pos = [];
        triangles(shapes.get(id), null, pos);
        flat.set(id, new Float32Array(pos));
      }
      return flat.get(id);
    };
    const rooms = map.rooms.map(({ floor, room }) => ({ floor, x: room.x, y: room.y, w: room.w, d: room.d, windows: env.windows.get(`${floor}|${room.id}`) ?? [], lamps: [] }));
    const lampList = map.rooms.map(({ floor, room }) => lamps.get(`${floor}|${room.id}`) ?? []);
    for (const w of team) {
      if (world) w.postMessage({ type: 'world', pos: world.pos, mats: world.mats, env: { ...env, windows: null, rooms, W: plan.house.w, D: plan.house.d, floors: plan.floors.length, storey: STOREY, base: BASE } });
      const fresh = [...shapes.keys()].filter((id) => !w.known.has(id));
      fresh.forEach((id) => w.known.add(id));
      w.postMessage({ type: 'things', colors: new Float32Array(colors), things, lamps: lampList, shapes: fresh.map((id) => ({ id, pos: shapeOf(id) })) });
      w.load ??= 0;
    }
    ROUNDS.forEach((samples, round) => {
      map.rooms.forEach((r, i) => {
        const key = `${r.floor}|${r.room.id}`;
        for (const face of r.faces) {
          const step = round ? 12 : 24;
          for (let from = 0; from < face.rows; from += step) queue.push({ key, round, type: 'face', room: i, face, from, to: Math.min(face.rows, from + step), samples, depth: DEPTH, cell: map.cell });
        }
        const { list } = points.get(key);
        const step = round ? 180 : 420;
        for (let from = 0; from < list.length; from += step) queue.push({ key, round, type: 'air', room: i, start: from / 3, points: list.slice(from, from + step), samples: samples + 6, depth: DEPTH });
      });
    });
    next = new Map();
    for (const job of queue) {
      const k = `${job.key}|${job.round}`;
      next.set(k, (next.get(k) ?? 0) + 1);
    }
    update.left = next;
    update.sum = new Map();
    sort();
    pump();
  }

  /** Qaysi xona avval hisoblanadi: turgan xona, keyin qo'shnilari. */
  function sort(keys = order) {
    order = keys;
    const rank = (j) => {
      const i = order.indexOf(j.key);
      // Turgan xona oxirigacha, qo'shnilar avval taxminiy, uzoqdagilar keyin.
      return (i === 0 ? j.round * 1.1 : i > 0 ? 1 + j.round * 2 : 1.5 + j.round * 2.5);
    };
    queue.sort((a, b) => rank(b) - rank(a)); // oxiridan olinadi
    pump();
  }
  function pump() {
    if (paused) return;
    for (const w of team) {
      while ((w.load ?? 0) < 2 && queue.length) {
        const { key, round, face, ...job } = queue.pop();
        const id = ++ids;
        jobs.set(id, { key, round, face, ...job });
        w.load = (w.load ?? 0) + 1;
        w.postMessage({ id, epoch, round, ...job, face });
      }
    }
  }

  function finish(w, result) {
    w.load--;
    const job = result.epoch === epoch && jobs.get(result.id);
    if (!job) {
      pump();
      return;
    }
    jobs.delete(result.id);
    const all = (update.sum.has(job.key) ? update.sum : update.sum.set(job.key, { faces: new Map(), air: null, weight: 0 })).get(job.key);
    if (job.type === 'face') {
      const { face } = job;
      if (!all.faces.has(face)) {
        const [c2, r2] = [Math.ceil(face.cols / 2), Math.ceil(face.rows / 2)];
        all.faces.set(face, { direct: new Float32Array(face.cols * face.rows * 3), soft: new Float32Array(c2 * r2 * 3), dw: new Float32Array(face.rows), sw: new Float32Array(r2), c2, r2 });
      }
      const f = all.faces.get(face);
      const add = (to, weights, from, row, data) => {
        const n = data.length / row;
        for (let j = 0; j < n; j++) {
          const old = weights[from + j];
          const k = job.samples / (old + job.samples);
          weights[from + j] = old + job.samples;
          for (let i = 0; i < row; i++) to[(from + j) * row + i] += (data[j * row + i] - to[(from + j) * row + i]) * k;
        }
      };
      add(f.direct, f.dw, job.from, face.cols * 3, result.direct);
      add(f.soft, f.sw, Math.ceil(job.from / 2), f.c2 * 3, result.soft);
    } else {
      const n = points.get(job.key).list.length / 3;
      all.air ??= { data: new Float32Array(n * 7), w: new Float32Array(n) };
      for (let p = 0; p < result.data.length / 7; p++) {
        const q = job.start + p;
        const k = job.samples / (all.air.w[q] + job.samples);
        all.air.w[q] += job.samples;
        for (let i = 0; i < 7; i++) all.air.data[q * 7 + i] += (result.data[p * 7 + i] - all.air.data[q * 7 + i]) * k;
      }
    }
    const key = `${job.key}|${job.round}`;
    const left = update.left.get(key) - 1;
    update.left.set(key, left);
    if (!left) {
      write(job.key, all, job.round);
      onReady(job.key, job.round);
    }
    pump();
  }

  /** Shovqinni yumshatadi: bir yuza ichida, soya chegarasini saqlab. */
  function smooth(data, w, h, r, keep) {
    let mean = 0;
    for (const v of data) mean += v / w / h;
    const pass = (src, dx, dy) => {
      const out = new Float32Array(src.length);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const c = (y * w + x) * 3;
          const lum = src[c] + src[c + 1] + src[c + 2];
          let [a, b, d, n] = [0, 0, 0, 0];
          for (let i = -r; i <= r; i++) {
            const [u, v] = [x + dx * i, y + dy * i];
            if (u < 0 || v < 0 || u >= w || v >= h) continue;
            const s = (v * w + u) * 3;
            const e = (src[s] + src[s + 1] + src[s + 2] - lum) / (lum + mean * 0.4 + 1e-5);
            const k = Math.exp((-2 * i * i) / (r * r)) / (1 + e * e * keep);
            a += src[s] * k;
            b += src[s + 1] * k;
            d += src[s + 2] * k;
            n += k;
          }
          out[c] = a / n;
          out[c + 1] = b / n;
          out[c + 2] = d / n;
        }
      }
      return out;
    };
    return pass(pass(data, 1, 0), 0, 1);
  }

  const toHalf = (v) => DataUtils.toHalfFloat(Math.min(60000, v));
  function write(key, all, round) {
    const px = plate.image.data;
    let mean = 0;
    let area = 0;
    for (const [f, v] of all.faces) {
      const { cols, rows } = f;
      const soft = smooth(v.soft, v.c2, v.r2, [9, 7, 6, 4][round], [0.3, 0.45, 0.55, 0.9][round]);
      const direct = smooth(v.direct, cols, rows, [5, 3, 2, 2][round], [1, 4, 8, 10][round]);
      const get = (x, y, a) => soft[(Math.min(v.r2 - 1, Math.max(0, y)) * v.c2 + Math.min(v.c2 - 1, Math.max(0, x))) * 3 + a];
      for (let y = -PAD; y < rows + PAD; y++) {
        for (let x = -PAD; x < cols + PAD; x++) {
          const [cx, cy] = [Math.min(cols - 1, Math.max(0, x)), Math.min(rows - 1, Math.max(0, y))];
          const [sx, sy] = [(cx + 0.5) / 2 - 0.5, (cy + 0.5) / 2 - 0.5];
          const [ix, iy] = [Math.floor(sx), Math.floor(sy)];
          const [fx, fy] = [sx - ix, sy - iy];
          const o = ((f.py + y) * SIZE + f.px + x) * 4;
          for (let a = 0; a < 3; a++) {
            const s = (get(ix, iy, a) * (1 - fx) + get(ix + 1, iy, a) * fx) * (1 - fy) + (get(ix, iy + 1, a) * (1 - fx) + get(ix + 1, iy + 1, a) * fx) * fy;
            const e = direct[(cy * cols + cx) * 3 + a] + s;
            px[o + a] = toHalf(e);
            if (a === 1 && x === cx && y === cy) {
              mean += e;
              area++;
            }
          }
          px[o + 3] = 15360; // 1.0
        }
      }
    }
    plate.needsUpdate = true;

    // Havodagi nuqtalar: devor va mebel ichidagilari yaqin qo'shnisidan to'ldiriladi.
    const { cells } = points.get(key);
    const at = new Map(cells.map((c) => [`${c.i}|${c.j}|${c.k}`, c]));
    for (const c of cells) {
      c.v = c.p >= 0 && all.air.data[c.p * 7 + 6] > 0.5 ? all.air.data.subarray(c.p * 7, c.p * 7 + 6) : null;
    }
    for (let turn = 0; turn < 5; turn++) {
      const add = [];
      for (const c of cells) {
        if (c.v) continue;
        const sum = new Float32Array(6);
        let n = 0;
        for (const [a, b, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
          const q = at.get(`${c.i + a}|${c.j + b}|${c.k + d}`)?.v;
          if (!q) continue;
          for (let i = 0; i < 6; i++) sum[i] += q[i];
          n++;
        }
        if (n) add.push([c, sum.map((v) => v / n)]);
      }
      add.forEach(([c, v]) => { c.v = v; });
    }
    const [A, B] = [giUniforms.giA.value, giUniforms.giB.value];
    for (const c of cells) {
      if (!c.v) continue;
      const own = c.p >= 0;
      if (!own && A.image.data[c.at * 4 + 3] && !(state.get(key)?.edge.has(c.at) ?? false)) continue; // qo'shni xonaniki
      for (let i = 0; i < 3; i++) {
        A.image.data[c.at * 4 + i] = toHalf(c.v[i]);
        B.image.data[c.at * 4 + i] = DataUtils.toHalfFloat(c.v[3 + i]);
      }
      A.image.data[c.at * 4 + 3] = 15360;
    }
    A.needsUpdate = true;
    B.needsUpdate = true;
    const edge = state.get(key)?.edge ?? new Set(cells.filter((c) => c.p < 0 && c.v).map((c) => c.at));
    state.set(key, { mean: mean / area, edge, round, epoch });
  }

  return {
    works: () => team.length > 0,
    update,
    sort,
    /** Xona nuri: {mean} yoki undefined. */
    get: (key) => state.get(key),
    pause(on) {
      paused = on;
      if (!on) pump();
    },
    busy: () => queue.length + jobs.size,
  };
}
