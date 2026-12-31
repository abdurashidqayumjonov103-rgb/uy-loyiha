// Nur yo'lini hisoblaydi: osmon va quyosh nuri derazadan kiradi, devor, pol va mebeldan qaytadi.
// Alohida oqimda ishlaydi, ekran qotmaydi. Hamma o'lchov metrda, uy koordinatasida.

// ---------- Uchburchaklar daraxti (BVH) ----------

const LEAF = 4;
const BINS = 12;

/** tri: har uchburchakka 9 son. boxes berilsa, uchburchak o'rniga qutilar daraxti quriladi. */
function build(count, boxOf) {
  const lo = new Float32Array(count * 3);
  const hi = new Float32Array(count * 3);
  const mid = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) boxOf(i, lo, hi, i * 3);
  for (let i = 0; i < count * 3; i++) mid[i] = (lo[i] + hi[i]) / 2;
  const order = new Uint32Array(count);
  for (let i = 0; i < count; i++) order[i] = i;
  const bounds = new Float32Array(Math.max(2, count * 2) * 6);
  const info = new Int32Array(Math.max(2, count * 2) * 2); // [chap bola yoki birinchi uchburchak, soni (0 - tugun)]
  let used = 1;
  const work = [[0, 0, count]];
  const bin = { n: new Int32Array(BINS), lo: new Float32Array(BINS * 3), hi: new Float32Array(BINS * 3) };
  const area = (a, b, i) => {
    const [x, y, z] = [b[i] - a[i], b[i + 1] - a[i + 1], b[i + 2] - a[i + 2]];
    return x * y + y * z + z * x;
  };
  const right = new Float32Array(BINS);
  while (work.length) {
    const [node, from, to] = work.pop();
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const c = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) {
      const p = order[i] * 3;
      for (let a = 0; a < 3; a++) {
        if (lo[p + a] < b[a]) b[a] = lo[p + a];
        if (hi[p + a] > b[a + 3]) b[a + 3] = hi[p + a];
        if (mid[p + a] < c[a]) c[a] = mid[p + a];
        if (mid[p + a] > c[a + 3]) c[a + 3] = mid[p + a];
      }
    }
    bounds.set(b, node * 6);
    const n = to - from;
    let split = -1;
    if (n > LEAF) {
      let best = Infinity;
      let axis = 0;
      let at = 0;
      for (let a = 0; a < 3; a++) {
        const wide = c[a + 3] - c[a];
        if (wide < 1e-6) continue;
        bin.n.fill(0);
        bin.lo.fill(Infinity);
        bin.hi.fill(-Infinity);
        const k = (BINS * 0.9999) / wide;
        for (let i = from; i < to; i++) {
          const p = order[i] * 3;
          const q = ((mid[p + a] - c[a]) * k) | 0;
          bin.n[q]++;
          for (let e = 0; e < 3; e++) {
            if (lo[p + e] < bin.lo[q * 3 + e]) bin.lo[q * 3 + e] = lo[p + e];
            if (hi[p + e] > bin.hi[q * 3 + e]) bin.hi[q * 3 + e] = hi[p + e];
          }
        }
        const l = [Infinity, Infinity, Infinity];
        const h = [-Infinity, -Infinity, -Infinity];
        let m = 0;
        for (let q = BINS - 1; q > 0; q--) {
          m += bin.n[q];
          for (let e = 0; e < 3; e++) {
            l[e] = Math.min(l[e], bin.lo[q * 3 + e]);
            h[e] = Math.max(h[e], bin.hi[q * 3 + e]);
          }
          right[q] = m ? m * area(l, h, 0) : 0;
        }
        l.fill(Infinity);
        h.fill(-Infinity);
        m = 0;
        for (let q = 0; q < BINS - 1; q++) {
          m += bin.n[q];
          for (let e = 0; e < 3; e++) {
            l[e] = Math.min(l[e], bin.lo[q * 3 + e]);
            h[e] = Math.max(h[e], bin.hi[q * 3 + e]);
          }
          if (!m || m === n) continue;
          const cost = m * area(l, h, 0) + right[q + 1];
          if (cost < best) {
            best = cost;
            axis = a;
            at = c[a] + (q + 1) / k;
          }
        }
      }
      if (best < Infinity) {
        let [i, j] = [from, to - 1];
        while (i <= j) {
          if (mid[order[i] * 3 + axis] < at) i++;
          else {
            const t = order[i];
            order[i] = order[j];
            order[j--] = t;
          }
        }
        split = i;
      }
      if (split <= from || split >= to) split = (from + to) >> 1;
    }
    if (split < 0) {
      info[node * 2] = from;
      info[node * 2 + 1] = n;
    } else {
      info[node * 2] = used;
      info[node * 2 + 1] = 0;
      work.push([used, from, split], [used + 1, split, to]);
      used += 2;
    }
  }
  return { bounds: bounds.slice(0, used * 6), info: info.slice(0, used * 2), order };
}

/** pos: har uchburchakka 9 son, mats: har uchburchakning materiali (bo'lmasa 0). */
function meshOf(pos, mats) {
  const count = pos.length / 9;
  const tree = build(count, (i, lo, hi, o) => {
    for (let a = 0; a < 3; a++) {
      const [p, q, r] = [pos[i * 9 + a], pos[i * 9 + 3 + a], pos[i * 9 + 6 + a]];
      lo[o + a] = Math.min(p, q, r);
      hi[o + a] = Math.max(p, q, r);
    }
  });
  const tri = new Float32Array(count * 9); // uch va ikki qirra
  const mat = new Uint16Array(count);
  for (let i = 0; i < count; i++) {
    const s = tree.order[i] * 9;
    for (let a = 0; a < 3; a++) {
      tri[i * 9 + a] = pos[s + a];
      tri[i * 9 + 3 + a] = pos[s + 3 + a] - pos[s + a];
      tri[i * 9 + 6 + a] = pos[s + 6 + a] - pos[s + a];
    }
    if (mats) mat[i] = mats[tree.order[i]];
  }
  return { ...tree, tri, mat };
}

const far = new Float64Array(1); // eng yaqin to'siqqacha masofa
const hit = { tri: -1, mesh: null, inst: -1, back: false, nx: 0, ny: 0, nz: 0, mat: 0 };
const stack = new Int32Array(256);

/** Bitta daraxt bo'ylab. any: birinchi to'siq yetarli. hit.t dan yaqini qidiriladi. */
function walk(mesh, ox, oy, oz, dx, dy, dz, any) {
  const { bounds, info, tri } = mesh;
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
  let top = 0;
  let node = 0;
  let found = false;
  for (;;) {
    const count = info[node * 2 + 1];
    const first = info[node * 2];
    if (count) {
      for (let i = first; i < first + count; i++) {
        const o = i * 9;
        const e1x = tri[o + 3], e1y = tri[o + 4], e1z = tri[o + 5], e2x = tri[o + 6], e2y = tri[o + 7], e2z = tri[o + 8];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-12 && det < 1e-12) continue;
        const inv = 1 / det;
        const sx = ox - tri[o], sy = oy - tri[o + 1], sz = oz - tri[o + 2];
        const u = (sx * px + sy * py + sz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > 1e-4 && t < far[0]) {
          far[0] = t;
          hit.tri = i;
          hit.mesh = mesh;
          hit.back = det < 0;
          found = true;
          if (any) return true;
        }
      }
    } else {
      // Yaqinroq bola avval ko'riladi
      let near = first;
      let other = first + 1;
      let tn = Infinity;
      let tf = Infinity;
      for (let c = 0, b = first * 6; c < 2; c++, b += 6) {
        const x0 = (bounds[b] - ox) * ix, x1 = (bounds[b + 3] - ox) * ix;
        const y0 = (bounds[b + 1] - oy) * iy, y1 = (bounds[b + 4] - oy) * iy;
        const z0 = (bounds[b + 2] - oz) * iz, z1 = (bounds[b + 5] - oz) * iz;
        const a = Math.max(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, z0 < z1 ? z0 : z1, 0);
        const e = Math.min(x0 < x1 ? x1 : x0, y0 < y1 ? y1 : y0, z0 < z1 ? z1 : z0, far[0]);
        const t = a <= e ? a : Infinity;
        if (c) tf = t; else tn = t;
      }
      if (tf < tn) {
        near = first + 1;
        other = first;
        const t = tn;
        tn = tf;
        tf = t;
      }
      if (tn < Infinity) {
        if (tf < Infinity) stack[top++] = other;
        node = near;
        continue;
      }
    }
    if (!top) return found;
    node = stack[--top];
  }
}

// ---------- Sahna ----------

let world = null; // devor, tom, hovli
const shapes = new Map(); // mebel shakllari, qayta yuborilmaydi
let things = []; // {mesh, inv, lo, hi, mat}
let crowd = null; // ularning daraxti
const pile = new Int32Array(128);
let colors = new Float32Array(3);
let env = null; // {rooms, windows, sun, sky, ...}

function trace(ox, oy, oz, dx, dy, dz, max, any) {
  far[0] = max;
  hit.tri = -1;
  hit.inst = -1;
  if (dx === 0) dx = 1e-9;
  if (dy === 0) dy = 1e-9;
  if (dz === 0) dz = 1e-9;
  if (walk(world, ox, oy, oz, dx, dy, dz, any) && any) return true;
  // Mebellar qutilari ham daraxtga yig'ilgan
  if (things.length) {
    const { bounds, info, order } = crowd;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let top = 0;
    pile[top++] = 0;
    while (top) {
      const node = pile[--top];
      const b = node * 6;
      const x0 = (bounds[b] - ox) * ix, x1 = (bounds[b + 3] - ox) * ix;
      const y0 = (bounds[b + 1] - oy) * iy, y1 = (bounds[b + 4] - oy) * iy;
      const z0 = (bounds[b + 2] - oz) * iz, z1 = (bounds[b + 5] - oz) * iz;
      if (Math.max(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, z0 < z1 ? z0 : z1, 0) > Math.min(x0 < x1 ? x1 : x0, y0 < y1 ? y1 : y0, z0 < z1 ? z1 : z0, far[0])) continue;
      const count = info[node * 2 + 1];
      const first = info[node * 2];
      if (!count) {
        pile[top++] = first;
        pile[top++] = first + 1;
        continue;
      }
      for (let q = first; q < first + count; q++) {
        const i = order[q];
        const s = things[i];
        const m = s.inv;
        const got = walk(
          s.mesh,
          m[0] * ox + m[4] * oy + m[8] * oz + m[12], m[1] * ox + m[5] * oy + m[9] * oz + m[13], m[2] * ox + m[6] * oy + m[10] * oz + m[14],
          m[0] * dx + m[4] * dy + m[8] * dz, m[1] * dx + m[5] * dy + m[9] * dz, m[2] * dx + m[6] * dy + m[10] * dz, any,
        );
        if (got) {
          hit.inst = i;
          if (any) return true;
        }
      }
    }
  }
  if (any || hit.tri < 0) return hit.tri >= 0;
  // Normal nurga qaragan tomonga
  const { tri } = hit.mesh;
  const o = hit.tri * 9;
  let nx = tri[o + 4] * tri[o + 8] - tri[o + 5] * tri[o + 7];
  let ny = tri[o + 5] * tri[o + 6] - tri[o + 3] * tri[o + 8];
  let nz = tri[o + 3] * tri[o + 7] - tri[o + 4] * tri[o + 6];
  if (hit.inst >= 0) {
    const m = things[hit.inst].inv; // teskari matritsaning transponirlangani
    const ax = nx, ay = ny, az = nz;
    nx = m[0] * ax + m[1] * ay + m[2] * az;
    ny = m[4] * ax + m[5] * ay + m[6] * az;
    nz = m[8] * ax + m[9] * ay + m[10] * az;
    hit.mat = things[hit.inst].mat;
  } else hit.mat = hit.mesh.mat[hit.tri];
  const l = 1 / Math.hypot(nx, ny, nz) * (nx * dx + ny * dy + nz * dz > 0 ? -1 : 1);
  hit.nx = nx * l;
  hit.ny = ny * l;
  hit.nz = nz * l;
  return true;
}

// ---------- Yorug'lik ----------

let seed = 1;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const out = new Float32Array(3);

/** Osmon rangi shu yo'nalishda. */
function skyAt(dx, dy, dz) {
  const { data, w, h } = env.sky;
  const u = Math.atan2(dz, dx) / 6.2831853 + 0.5;
  const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, dy))) / 3.14159265;
  const i = (Math.min(h - 1, (v * h) | 0) * w + Math.min(w - 1, (u * w) | 0)) * 3;
  out[0] = data[i];
  out[1] = data[i + 1];
  out[2] = data[i + 2];
}
const indoors = (x, z) => x > -0.02 && x < env.W + 0.02 && z > -0.02 && z < env.D + 0.02;

/** Ko'chadagi narsaning yorqinligi: quyosh va osmondan yoritilgan. out ga yozadi. */
function outdoor(x, y, z) {
  const { sun, sunE, skyE } = env;
  const nx = hit.nx, ny = hit.ny, nz = hit.nz;
  const c = hit.mat * 3;
  const cos = nx * sun[0] + ny * sun[1] + nz * sun[2];
  const lit = cos > 0 && !trace(x + nx * 0.01, y + ny * 0.01, z + nz * 0.01, sun[0], sun[1], sun[2], 60, true) ? cos : 0;
  const open = 0.35 + 0.4 * Math.max(0, ny) + 0.1;
  for (let a = 0; a < 3; a++) out[a] = (colors[c + a] * (sunE[a] * lit + skyE[a] * open)) / 3.14159265;
}

/** Nuqta qaysi xonada. */
function roomOf(x, y, z) {
  const { rooms, storey } = env;
  const f = Math.min(env.floors - 1, Math.max(0, Math.floor((y - env.base) / storey + 0.02)));
  for (const r of rooms) if (r.floor === f && x > r.x - 0.25 && x < r.x + r.w + 0.25 && z > r.y - 0.25 && z < r.y + r.d + 0.25) return r;
  return null;
}

// Nuqtadagi nurlar tasodifiy emas, tekis taqsimlanadi: kamroq nur bilan toza natija chiqadi.
const even = { n: 0, total: 0, a: 0, b: 0, c: 0 };
const spread = (total) => {
  even.total = total;
  even.a = rnd();
  even.b = rnd();
  even.c = rnd();
};
const sum = new Float32Array(3);
/**
 * Derazalar va chiroqdan to'g'ri tushgan nur (sum ga qo'shadi). Har chaqiriqda bitta tasodifiy nuqta olinadi.
 * nx = null bo'lsa, hamma tomondan (nur maydoni uchun), yo'nalishi dir ga yoziladi.
 */
const dir = new Float32Array(3);
function windowLight(room, x, y, z, nx, ny, nz, all) {
  const list = room.windows;
  if (!list.length) return false;
  const s = even.n;
  const own = even.total > 0;
  const w = list[own ? (s + ((even.c * 64) | 0)) % list.length : (rnd() * list.length) | 0];
  const a = ((own ? (even.a + s * 0.754877666) % 1 : rnd()) - 0.5) * w.width;
  const py = w.y + (own ? (even.b + s * 0.569840291) % 1 : rnd()) * w.height;
  const px = w.dir === 'h' ? w.x + a : w.x;
  const pz = w.dir === 'h' ? w.z : w.z + a;
  let dx = px - x, dy = py - y, dz = pz - z;
  const d2 = dx * dx + dy * dy + dz * dz;
  const d = Math.sqrt(d2);
  if (d < 0.02) return false;
  dx /= d;
  dy /= d;
  dz /= d;
  const cos = all ? 1 : dx * nx + dy * ny + dz * nz;
  if (cos <= 0) return false;
  const face = Math.abs(w.dir === 'h' ? dz : dx);
  const k = Math.min(6.2831853, (w.width * w.height * face) / Math.max(d2, 0.01)) * list.length * cos * 0.86; // oyna nurning bir qismini ushlaydi
  if (trace(x, y, z, dx, dy, dz, 90, false)) {
    const hx = x + dx * far[0], hy = y + dy * far[0], hz = z + dz * far[0];
    if (far[0] < d + 0.25 || indoors(hx, hz)) return false;
    outdoor(hx, hy, hz);
  } else skyAt(dx, dy, dz);
  sum[0] += out[0] * k;
  sum[1] += out[1] * k;
  sum[2] += out[2] * k;
  dir[0] = dx;
  dir[1] = dy;
  dir[2] = dz;
  return true;
}
const lampWeights = new Float32Array(256);
/** Chiroqning shu nuqtaga to'siqsiz tushadigan nuri. */
function lampPower(l, dx, dy, dz, d2, nx, ny, nz, all) {
  const d = Math.sqrt(d2);
  const cos = all ? 1 : (dx * nx + dy * ny + dz * nz) / d;
  if (cos <= 0) return 0;
  if (l.up && (all || ny > -0.5)) return 0; // karnizdagi LED faqat shiftni yoritadi, qolgani shiftdan qaytadi
  let beam = 1;
  if (l.cone) {
    // Spot faqat pastga yoritadi, chetiga qarab so'nadi
    const t = Math.min(1, Math.max(0, (dy / d - l.cone) / (0.9 - l.cone)));
    beam = t * t * (3 - 2 * t);
  }
  return (cos * beam) / Math.max(d2, 0.06);
}
function lampLight(room, x, y, z, nx, ny, nz, all) {
  // Chiroq ko'p bo'lsa, shu nuqtani kuchliroq yoritadigani ko'proq tanlanadi: devorda dog' qolmaydi.
  const n = Math.min(room.lamps.length, lampWeights.length);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const l = room.lamps[i];
    const [dx, dy, dz] = [l.x - x, l.y - y, l.z - z];
    lampWeights[i] = (lampPower(l, dx, dy, dz, dx * dx + dy * dy + dz * dz, nx, ny, nz, all) + 1e-4) * l.color[1];
    total += lampWeights[i];
  }
  if (!total) return false;
  let pick = rnd() * total;
  let i = 0;
  while (i < n - 1 && (pick -= lampWeights[i]) > 0) i++;
  const l = room.lamps[i];
  let dx = l.x + (rnd() - 0.5) * l.r * 2 - x;
  let dy = l.y + (rnd() - 0.5) * l.r - y;
  let dz = l.z + (rnd() - 0.5) * l.r * 2 - z;
  const d2 = dx * dx + dy * dy + dz * dz;
  const power = lampPower(l, dx, dy, dz, d2, nx, ny, nz, all);
  if (!power) return false;
  const d = Math.sqrt(d2);
  dx /= d;
  dy /= d;
  dz /= d;
  const stop = d - l.r - 0.08; // abajurning o'zi to'smaydi
  if (stop > 0.02 && trace(x, y, z, dx, dy, dz, stop, true)) return false;
  const k = (power * total) / lampWeights[i];
  for (let a = 0; a < 3; a++) sum[a] += l.color[a] * k;
  dir[0] = dx;
  dir[1] = dy;
  dir[2] = dz;
  return true;
}
function sunLight(x, y, z, nx, ny, nz) {
  const { sun, sunE } = env;
  const sx = sun[0] + (rnd() - 0.5) * 0.02, sy = sun[1] + (rnd() - 0.5) * 0.02, sz = sun[2] + (rnd() - 0.5) * 0.02;
  const cos = nx * sx + ny * sy + nz * sz;
  if (cos <= 0 || trace(x, y, z, sx, sy, sz, 90, true)) return;
  for (let a = 0; a < 3; a++) sum[a] += sunE[a] * cos * 0.86;
}
/** Nur shu xonaning derazasidan chiqib ketdimi (u allaqachon hisoblangan). */
function throughWindow(room, x, y, z, dx, dy, dz) {
  for (const w of room.windows) {
    const t = w.dir === 'h' ? (w.z - z) / dz : (w.x - x) / dx;
    if (t <= 0) continue;
    const py = y + dy * t;
    const s = w.dir === 'h' ? x + dx * t - w.x : z + dz * t - w.z;
    if (py > w.y && py < w.y + w.height && Math.abs(s) < w.width / 2) return true;
  }
  return false;
}

/**
 * Quyosh dog'i xonadagi eng yorqin joy. Tasodifiy nur unga kam tushadi, natija dog'-dug' chiqadi.
 * Shuning uchun dog'dagi nuqtalar oldindan topiladi va har biri kichik chiroqdek hisoblanadi.
 */
function sunSpots(room) {
  if (room.spots) return room.spots;
  const { sun, sunE } = env;
  const list = [];
  const N = 320;
  for (const w of room.windows) {
    const cos = Math.abs(w.dir === 'h' ? sun[2] : sun[0]);
    for (let i = 0; i < N; i++) {
      const a = (((i * 0.754877666 + 0.3) % 1) - 0.5) * w.width;
      const x = w.dir === 'h' ? w.x + a : w.x;
      const z = w.dir === 'h' ? w.z : w.z + a;
      const y = w.y + ((i * 0.569840291 + 0.7) % 1) * w.height;
      if (trace(x, y, z, sun[0], sun[1], sun[2], 90, true)) continue;
      if (!trace(x, y, z, -sun[0], -sun[1], -sun[2], 40, false)) continue;
      const hx = x - sun[0] * far[0], hy = y - sun[1] * far[0], hz = z - sun[2] * far[0];
      if (!indoors(hx, hz)) continue;
      const k = (w.width * w.height * cos * 0.86 * room.windows.length * N) / N / 3.14159265;
      const c = hit.mat * 3;
      list.push({ x: hx + hit.nx * 0.01, y: hy + hit.ny * 0.01, z: hz + hit.nz * 0.01, nx: hit.nx, ny: hit.ny, nz: hit.nz, r: sunE[0] * colors[c] * k, g: sunE[1] * colors[c + 1] * k, b: sunE[2] * colors[c + 2] * k });
    }
  }
  room.spots = { list, share: list.length / Math.max(1, N * room.windows.length) };
  return room.spots;
}
function spotLight(room, x, y, z, nx, ny, nz, all) {
  const { list, share } = room.spots ?? sunSpots(room);
  if (!list.length) return false;
  const p = list[(even.total > 0 ? ((even.c + even.n / even.total) % 1) * list.length : rnd() * list.length) | 0];
  let dx = p.x - x, dy = p.y - y, dz = p.z - z;
  const d2 = dx * dx + dy * dy + dz * dz;
  const d = Math.sqrt(d2);
  if (d < 0.02) return false;
  dx /= d;
  dy /= d;
  dz /= d;
  const cos = all ? 1 : dx * nx + dy * ny + dz * nz;
  const cosP = -(dx * p.nx + dy * p.ny + dz * p.nz);
  if (cos <= 0 || cosP <= 0 || trace(x, y, z, dx, dy, dz, d - 0.012, true)) return false;
  const k = (cos * cosP * share) / Math.max(d2, 0.09);
  sum[0] += p.r * k;
  sum[1] += p.g * k;
  sum[2] += p.b * k;
  dir[0] = dx;
  dir[1] = dy;
  dir[2] = dz;
  return true;
}

const thru = new Float32Array(3);
const got = new Float32Array(3);
/** Bitta yo'nalishdan keladigan qaytgan nur (got): yo'l bir necha marta sakraydi. */
function bounce(room, x, y, z, dx, dy, dz, depth) {
  got.fill(0);
  thru.fill(1);
  let from = room;
  for (let i = 0; i < depth; i++) {
    if (!trace(x, y, z, dx, dy, dz, 90, false)) {
      if (!from || !throughWindow(from, x, y, z, dx, dy, dz)) {
        skyAt(dx, dy, dz);
        for (let a = 0; a < 3; a++) got[a] += thru[a] * out[a] * 0.86;
      }
      return;
    }
    const nx = hit.nx, ny = hit.ny, nz = hit.nz;
    const hx = x + dx * far[0], hy = y + dy * far[0], hz = z + dz * far[0];
    if (!indoors(hx, hz)) {
      if (!from || !throughWindow(from, x, y, z, dx, dy, dz)) {
        outdoor(hx, hy, hz);
        for (let a = 0; a < 3; a++) got[a] += thru[a] * out[a] * 0.86;
      }
      return;
    }
    const c = hit.mat * 3;
    x = hx + nx * 0.004;
    y = hy + ny * 0.004;
    z = hz + nz * 0.004;
    for (let a = 0; a < 3; a++) thru[a] *= colors[c + a];
    const last = from;
    from = roomOf(x, y, z);
    sum.fill(0);
    if (from) {
      if (from !== last) sunLight(x, y, z, nx, ny, nz); // shu xonadagi dog' allaqachon hisoblangan
      spotLight(from, x, y, z, nx, ny, nz, false);
      windowLight(from, x, y, z, nx, ny, nz, false);
      lampLight(from, x, y, z, nx, ny, nz, false);
    }
    for (let a = 0; a < 3; a++) got[a] += (thru[a] * sum[a]) / 3.14159265;
    if (i === depth - 1) return;
    // Kosinus bo'yicha yangi yo'nalish
    const r = rnd() * 6.2831853;
    const h = rnd() * 2 - 1;
    const s = Math.sqrt(1 - h * h);
    dx = nx + Math.cos(r) * s;
    dy = ny + Math.sin(r) * s;
    dz = nz + h;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l;
    dy /= l;
    dz /= l;
  }
}

// ---------- Vazifalar ----------

const spot = new Float64Array(3);
/** Yuzaning bir necha qatori. direct - har nuqtada, qaytgan nur - har to'rtinchisida (u yumshoq). */
function faceRows({ room: id, face, from, to, samples, depth, cell }) {
  const room = env.rooms[id];
  const { n, cols, origin, ax, ay } = face;
  const direct = new Float32Array((to - from) * cols * 3);
  const cols2 = Math.ceil(cols / 2);
  const rows2 = Math.ceil(to / 2) - Math.ceil(from / 2);
  const soft = new Float32Array(rows2 * cols2 * 3);
  const lift = 0.012;
  const at = (i, j) => {
    const u = Math.min(face.size[0] - 0.012, Math.max(0.012, i * cell));
    const v = Math.min(face.size[1] - 0.012, Math.max(0.012, j * cell));
    for (let a = 0; a < 3; a++) spot[a] = origin[a] + ax[a] * u + ay[a] * v + n[a] * lift;
  };
  for (let j = from; j < to; j++) {
    for (let i = 0; i < cols; i++) {
      sum.fill(0);
      spread(samples);
      for (let s = 0; s < samples; s++) {
        even.n = s;
        at(i + 0.1 + rnd() * 0.8, j + 0.1 + rnd() * 0.8);
        const x = spot[0], y = spot[1], z = spot[2];
        windowLight(room, x, y, z, n[0], n[1], n[2], false);
        spotLight(room, x, y, z, n[0], n[1], n[2], false);
        if (s % 2 === 0) {
          const a = sum[0], b = sum[1], c = sum[2];
          sum.fill(0);
          lampLight(room, x, y, z, n[0], n[1], n[2], false);
          sum[0] = a + sum[0] * 2;
          sum[1] = b + sum[1] * 2;
          sum[2] = c + sum[2] * 2;
        }
      }
      const o = ((j - from) * cols + i) * 3;
      for (let a = 0; a < 3; a++) direct[o + a] = sum[a] / samples;
    }
  }
  even.total = 0;
  for (let j = Math.ceil(from / 2), q = 0; j < Math.ceil(to / 2); j++, q++) {
    for (let i = 0; i < cols2; i++) {
      const add = [0, 0, 0];
      const spin = rnd() * 6.2831853;
      for (let s = 0; s < samples; s++) {
        at(Math.min(cols - 0.1, i * 2 + 0.2 + rnd() * 1.6), Math.min(face.rows - 0.1, j * 2 + 0.2 + rnd() * 1.6));
        const x = spot[0], y = spot[1], z = spot[2];
        // Yarim sfera bo'ylab tekis tarqalgan nuqtalar (Fibonachchi), shovqin kam
        const u = (s + rnd()) / samples;
        const r = Math.sqrt(u);
        const t = s * 2.39996323 + spin;
        const px = Math.cos(t) * r, py = Math.sin(t) * r, pz = Math.sqrt(1 - u);
        bounce(
          room, x, y, z,
          ax[0] * px + ay[0] * py + n[0] * pz, ax[1] * px + ay[1] * py + n[1] * pz, ax[2] * px + ay[2] * py + n[2] * pz, depth,
        );
        for (let a = 0; a < 3; a++) add[a] += Math.min(got[a], 0.2);
      }
      const o = (q * cols2 + i) * 3;
      for (let a = 0; a < 3; a++) soft[o + a] = (add[a] * 3.14159265) / samples;
    }
  }
  return { direct, soft };
}

/** Xona havosidagi nuqtalar: mebel shulardan yoritiladi. Har nuqtaga 7 son: o'rtacha RGB, yo'nalish va yaroqliligi. */
function airPoints({ room: id, points, samples, depth }) {
  const room = env.rooms[id];
  const count = points.length / 3;
  const data = new Float32Array(count * 7);
  for (let p = 0; p < count; p++) {
    const x = points[p * 3], y = points[p * 3 + 1], z = points[p * 3 + 2];
    const flat = [0, 0, 0];
    const to = [0, 0, 0];
    let back = 0;
    const add = (r, g, b, dx, dy, dz, w) => {
      flat[0] += r * w;
      flat[1] += g * w;
      flat[2] += b * w;
      const l = (r * 0.21 + g * 0.72 + b * 0.07) * w;
      to[0] += l * dx;
      to[1] += l * dy;
      to[2] += l * dz;
    };
    const spin = rnd() * 6.28;
    spread(samples);
    const mark = { ...even };
    for (let s = 0; s < samples; s++) {
      Object.assign(even, mark, { n: s });
      for (const light of [windowLight, spotLight, lampLight]) {
        sum.fill(0);
        if (light(room, x, y, z, 0, 0, 0, true)) add(sum[0], sum[1], sum[2], dir[0], dir[1], dir[2], 1 / samples);
      }
      even.total = 0;
      const h = 1 - (2 * (s + 0.5)) / samples;
      const r = Math.sqrt(1 - h * h);
      const t = s * 2.39996323 + spin;
      const dx = Math.cos(t) * r, dy = h, dz = Math.sin(t) * r;
      if (s % 4 === 0 && trace(x, y, z, dx, dy, dz, 3, false) && hit.back) back++;
      bounce(room, x, y, z, dx, dy, dz, depth);
      add(Math.min(got[0], 0.2), Math.min(got[1], 0.2), Math.min(got[2], 0.2), dx, dy, dz, 12.5663706 / samples);
    }
    const o = p * 7;
    // E(n) = A + B * n (birinchi darajali sferik garmonika)
    for (let a = 0; a < 3; a++) data[o + a] = flat[a] / 4;
    const l = Math.max(1e-6, (flat[0] * 0.21 + flat[1] * 0.72 + flat[2] * 0.07) / 4);
    for (let a = 0; a < 3; a++) data[o + 3 + a] = to[a] / 2 / l;
    data[o + 6] = back > samples / 14 ? 0 : 1;
  }
  return { data };
}

onmessage = ({ data }) => {
  if (data.type === 'world') {
    world = meshOf(data.pos, data.mats);
    env = data.env;
  } else if (data.type === 'things') {
    colors = data.colors;
    for (const { id, pos } of data.shapes) shapes.set(id, meshOf(pos, null));
    things = data.things.map((t) => ({ ...t, mesh: shapes.get(t.shape), inv: new Float64Array(t.inv) }));
    crowd = things.length ? build(things.length, (i, lo, hi, o) => {
      lo.set(things[i].lo, o);
      hi.set(things[i].hi, o);
    }) : null;
    env.rooms.forEach((r, i) => {
      r.lamps = data.lamps[i];
      r.spots = null;
    });
  } else {
    seed = (data.id * 7919 + data.round * 104729) | 0;
    const result = data.type === 'face' ? faceRows(data) : airPoints(data);
    postMessage({ id: data.id, epoch: data.epoch, ...result }, Object.values(result).map((v) => v.buffer));
  }
};
