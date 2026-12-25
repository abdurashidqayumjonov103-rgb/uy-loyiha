// Hovli buyumlari: garaj, basseyn, pergola, mangal, maydoncha va boshqa landshaft jihozlari.
import { TorusGeometry, SphereGeometry, BufferGeometry, Float32BufferAttribute, MeshStandardMaterial, Color } from '../vendor/three.js';
import { mat, wood, cloth, chrome, glass, random, outside } from './materials.js';

const Y = { yard: true };
const m = (c, o) => mat(c, { ...Y, ...o });
const iron = (c = '#26282a') => m(c, { rough: 0.45, metal: 0.6 });
const POOL_DEEP = 1.5;

// ---------- Suv ----------

const waters = new Map();
/**
 * Basseyn suvi. Yer ostidagi kosa chizilmaydi: nur suvda sinib qaysi devor yoki tubga tegishi
 * shu yerda hisoblanadi, shuning uchun suv chuqur ko'rinadi.
 */
function water(w, d, deep, color, tile = 0.05) {
  const key = [w, d, deep, color].join('|');
  if (waters.has(key)) return waters.get(key);
  const s = outside(new MeshStandardMaterial({ color: '#ffffff', roughness: 0.06 }));
  s.onBeforeCompile = (sh) => {
    sh.uniforms.poolHalf = { value: [w / 2, deep, d / 2] };
    sh.uniforms.poolColor = { value: new Color(color) };
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'varying vec3 vPool;\nvarying vec3 vEye;\nvoid main() {')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPool = position;
        vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', `
        uniform vec3 poolHalf;
        uniform vec3 poolColor;
        varying vec3 vPool;
        varying vec3 vEye;
        vec2 ripple(vec2 p) {
          vec2 g = vec2(0.0);
          g += vec2(0.8, 0.6) * cos(dot(p, vec2(0.8, 0.6)) * 5.1 + sin(p.y * 1.7) * 1.3);
          g += vec2(-0.5, 0.87) * cos(dot(p, vec2(-0.5, 0.87)) * 7.3 + sin(p.x * 2.3) * 1.1);
          g += vec2(0.97, -0.26) * cos(dot(p, vec2(0.97, -0.26)) * 12.7 + p.y * 2.0) * 0.5;
          return g;
        }
        // Suv tubida o'ynaydigan yorug'lik to'ri
        float web(vec2 p) {
          vec2 q = p * 2.3 + 0.35 * vec2(sin(p.y * 3.1 + 1.0), cos(p.x * 2.7));
          vec2 base = floor(q);
          float a = 9.0;
          float b = 9.0;
          for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) {
            vec2 g = base + vec2(float(i), float(j));
            vec2 h = fract(sin(vec2(dot(g, vec2(127.1, 311.7)), dot(g, vec2(269.5, 183.3)))) * 43758.5);
            float r = length(g + h - q);
            if (r < a) { b = a; a = r; } else if (r < b) b = r;
          }
          return pow(1.0 - smoothstep(0.0, 0.3, b - a), 2.0);
        }
        void main() {`)
      .replace('#include <map_fragment>', `
        {
          vec2 rip = ripple(vPool.xz);
          vec3 look = normalize(vPool - vEye);
          vec3 ray = refract(look, normalize(vec3(rip.x * 0.03, 1.0, rip.y * 0.03)), 0.75);
          vec3 from = vec3(vPool.x, 0.0, vPool.z);
          vec3 far = (sign(ray) * poolHalf - from) / ray;
          far.y = -poolHalf.y / ray.y;
          float t = min(far.y, min(far.x > 0.0 ? far.x : 1e5, far.z > 0.0 ? far.z : 1e5));
          vec3 hit = from + ray * t;
          vec2 at = t == far.y ? hit.xz : (t == far.x ? hit.zy : hit.xy);
          vec2 cell = at / ${tile.toFixed(3)};
          vec2 soft = max(fwidth(cell), vec2(1e-4));
          vec2 id = floor(cell);
          vec2 edge = abs(fract(cell) - 0.5);
          float fade = clamp(1.4 - max(soft.x, soft.y) * 1.4, 0.0, 1.0);
          float grout = smoothstep(0.42, 0.47, max(edge.x, edge.y)) * fade;
          float dice = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5);
          vec3 base = poolColor * mix(1.0, 0.72 + dice * 0.56, fade);
          base = mix(base, vec3(0.62, 0.7, 0.7), grout * 0.55);
          base *= t == far.y ? 1.0 : 0.82;
          base *= 1.0 + web(hit.xz + hit.y * 0.35) * 0.55;
          // Suv qizilni tez yutadi: chuqur joyi ko'karadi
          diffuseColor.rgb = base * exp(-vec3(0.42, 0.075, 0.045) * (t + -hit.y * 0.8));
        }`)
      .replace('#include <normal_fragment_maps>', `
        { vec2 rip = ripple(vPool.xz) * 0.018;
          normal = normalize(normal + (viewMatrix * vec4(rip.x, 0.0, rip.y, 0.0)).xyz); }`);
  };
  s.customProgramCacheKey = () => `suv${tile}`;
  waters.set(key, s);
  return s;
}

/** Barglar to'plami: berilgan nuqtalarga mayda ikki uchburchakli barg qo'yadi. */
function leaves(points, size, seed) {
  const rnd = random(seed);
  const pos = [];
  const nor = [];
  for (const [x, y, z, nx, ny, nz] of points) {
    const a = rnd() * Math.PI * 2;
    const tilt = 0.55;
    const n = [nx + (rnd() - 0.5) * tilt * 2, ny + (rnd() - 0.5) * tilt * 2 + 0.25, nz + (rnd() - 0.5) * tilt * 2];
    const len = Math.hypot(...n);
    n.forEach((v, i) => { n[i] = v / len; });
    // Barg tekisligidagi ikki o'q
    const h = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u0 = [h[1] * n[2] - h[2] * n[1], h[2] * n[0] - h[0] * n[2], h[0] * n[1] - h[1] * n[0]];
    const ul = Math.hypot(...u0);
    const u = u0.map((v) => v / ul);
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    const s = size * (0.7 + rnd() * 0.6);
    const at = (p, q) => [0, 1, 2].map((i) => [x, y, z][i] + (u[i] * Math.cos(a) + v[i] * Math.sin(a)) * p * s + (v[i] * Math.cos(a) - u[i] * Math.sin(a)) * q * s);
    const [tip, l, r, end] = [at(1, 0), at(0, 0.42), at(0, -0.42), at(-0.9, 0)];
    pos.push(...tip, ...l, ...r, ...l, ...end, ...r);
    for (let i = 0; i < 6; i++) nor.push(...n);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}
const GREENS = ['#2f4d1e', '#456a2b', '#5b7f38'];
const foliage = (k, points, size, seed, colors = GREENS) => colors.forEach((c, i) => {
  const mine = points.filter((_, j) => j % colors.length === i);
  if (mine.length) k.add(leaves(mine, size, seed + i), m(c, { rough: 0.6, double: true }), 0, 0, 0);
});
/** Yarim shar shaklidagi buta nuqtalari. */
const bush = (x, y, z, r, n, seed, tall = 1) => {
  const rnd = random(seed);
  return Array.from({ length: n }, () => {
    const a = rnd() * Math.PI * 2;
    const h = rnd();
    const q = Math.sqrt(1 - h * h);
    const s = r * (0.72 + rnd() * 0.32);
    return [x + Math.cos(a) * q * s, y + h * s * tall, z + Math.sin(a) * q * s, Math.cos(a) * q, h, Math.sin(a) * q];
  });
};

export function yardModels({ kit, pillow, cabinet, shade }) {
  const bar = (k, length, x, y, z, material, r, axis) => {
    const b = k.cyl(r, length, x, y - length / 2, z, material);
    if (axis === 'x') b.rotation.z = Math.PI / 2;
    if (axis === 'z') b.rotation.x = Math.PI / 2;
    return b;
  };
  /** Ikki nuqta orasidagi truba. */
  const rod = (k, a, b, r, material) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...d);
    const p = k.cyl(r, len, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - len / 2, (a[2] + b[2]) / 2, material);
    p.rotation.set(Math.acos(d[1] / len), Math.atan2(d[0], d[2]), 0, 'YXZ');
    return p;
  };

  function pool(k, c, t) {
    const edge = 0.45;
    const [a, b] = [t.w - 2 * edge, t.d - 2 * edge];
    const stone = m('#b9b0a1', { map: 'beton' });
    for (const s of [-1, 1]) {
      const n = Math.round(t.w / 0.6);
      for (let i = 0; i < n; i++) k.slab(t.w / n - 0.006, 0.07, edge, ((i + 0.5) / n - 0.5) * t.w, 0, s * (t.d / 2 - edge / 2), stone, 0.012);
      const q = Math.round(b / 0.6);
      for (let i = 0; i < q; i++) k.slab(edge, 0.07, b / q - 0.006, s * (t.w / 2 - edge / 2), 0, ((i + 0.5) / q - 0.5) * b, stone, 0.012);
    }
    k.box(a, 0.022, b, 0, 0, 0, water(a, b, POOL_DEEP, shade(c, 1.15)));
    // Zanglamas narvon
    const x = -a / 2 + 0.55;
    const z = -b / 2;
    for (const s of [-1, 1]) {
      const px = x + s * 0.25;
      k.cyl(0.02, 0.62, px, 0.06, z - 0.26, chrome(true));
      const arc = k.add(new TorusGeometry(0.17, 0.02, 10, 20, Math.PI), chrome(true), px, 0.68, z - 0.09);
      arc.rotation.y = Math.PI / 2;
      k.cyl(0.02, 0.66, px, 0.02, z + 0.08, chrome(true));
    }
    bar(k, 0.5, x, 0.12, z + 0.08, chrome(true), 0.018, 'x');
  }

  function garage(k, c, t, bays) {
    const { w, d } = t;
    const h = 2.7;
    const wall = m(c, { map: 'suvoq' });
    const frame = m('#3a3e42', { rough: 0.45, metal: 0.3 });
    const doorH = 2.3;
    const doorW = bays === 2 ? 2.55 : 2.7;
    k.box(w, 0.06, d, 0, 0, 0, m('#85827c', { map: 'beton' }));
    k.box(w, h, 0.2, 0, 0, -d / 2 + 0.1, wall);
    for (const s of [-1, 1]) k.box(0.2, h, d - 0.2, s * (w / 2 - 0.1), 0, 0.1, wall);
    // Old devor: darvozalar orasi va tepasi
    const z = d / 2 - 0.1;
    k.box(w - 0.4, h - doorH, 0.2, 0, doorH, z, wall);
    const mids = bays === 2 ? [-w / 4 + 0.05, w / 4 - 0.05] : [0];
    const cuts = mids.flatMap((x) => [x - doorW / 2, x + doorW / 2]);
    const solid = [-w / 2 + 0.2, ...cuts, w / 2 - 0.2];
    for (let i = 0; i < solid.length; i += 2) if (solid[i + 1] - solid[i] > 0.02) k.box(solid[i + 1] - solid[i], doorH, 0.2, (solid[i] + solid[i + 1]) / 2, 0, z, wall);
    // Yassi tom: karniz va suv tarnovi
    k.box(w + 0.16, 0.2, d + 0.3, 0, h, 0.05, m('#e0dace', { map: 'beton' }));
    k.slab(w + 0.2, 0.05, d + 0.34, 0, h + 0.19, 0.05, frame, 0.01);
    k.cyl(0.04, h, w / 2 + 0.045, 0, -d / 2 + 0.2, frame);
    const door = m('#565b5f', { rough: 0.5, metal: 0.25 });
    mids.forEach((x, i) => {
      for (const s of [-1, 1]) k.slab(0.07, doorH, 0.24, x + s * (doorW / 2 - 0.035), 0, z, frame, 0.006);
      k.slab(doorW, 0.07, 0.24, x, doorH - 0.07, z, frame, 0.006);
      const open = i === 0;
      // Ochiq darvozaning bo'laklari shift tagida yotadi, yopig'i tik turadi
      for (let q = 0; q < 4; q++) {
        const p = (doorH - 0.12) / 4;
        if (open) k.slab(doorW - 0.16, 0.045, p - 0.012, x, doorH + 0.03, z - 0.45 - p * q, door, 0.01);
        else k.slab(doorW - 0.15, p - 0.012, 0.045, x, 0.06 + p * q, z - 0.03, door, 0.012);
      }
      if (open) k.slab(doorW - 0.15, 0.2, 0.045, x, doorH - 0.24, z - 0.05, door, 0.012);
      for (const s of [-1, 1]) k.slab(0.03, 0.03, 2.3, x + s * (doorW / 2 - 0.04), doorH - 0.02, z - 1.3, chrome(true));
      k.box(0.9, 0.03, 0.12, x, h - 0.05, -0.6, m('#fff1d8', { glow: 1.4 }));
    });
    k.scan('mashina', mids[0], 0.06, 0.15, 0, Y);
    k.slab(0.16, 0.26, 0.12, w / 2 - 0.3, doorH - 0.1, d / 2 + 0.05, m('#fff1d8', { glow: 0.9 }), 0.02);
    k.scan('temirJavon', w / 2 - 0.85, 0.06, -d / 2 + 0.47, 0, Y);
    k.scan('asbobQuti', -w / 2 + 0.62, 0.06, -d / 2 + 0.47, 0, Y);
    for (let i = 0; i < 3; i++) {
      const g = k.scan('shina', -w / 2 + 0.56 + (bays === 2 ? 2.3 : 1.05), 0.14 + i * 0.17, -d / 2 + 0.55, i, Y);
      if (g) g.rotation.x = Math.PI / 2;
    }
  }

  const parasol = (k, x, z, h, r, c) => {
    k.cyl(0.2, 0.07, x, 0, z, m('#6d6a65', { map: 'beton' }));
    k.cyl(0.022, h, x, 0.05, z, wood('#7a5231', Y));
    const top = k.lathe([[0, 0.36], [r * 0.55, 0.2], [r, 0], [r, -0.1]], x, h - 0.32, z, cloth(c, { ...Y, double: true }));
    top.geometry.dispose();
    top.geometry = octagon(r, 0.4);
  };
  /** Sakkiz qirrali soyabon mato. */
  function octagon(r, h) {
    const pos = [];
    const nor = [];
    for (let i = 0; i < 8; i++) {
      const p = [0, 1].map((q) => ((i + q) * Math.PI) / 4);
      const [a, b] = p.map((v) => [Math.cos(v) * r, 0, Math.sin(v) * r]);
      const mid = (p[0] + p[1]) / 2;
      const n = [Math.cos(mid) * h, r, Math.sin(mid) * h].map((v) => v / Math.hypot(h, r));
      pos.push(0, h, 0, ...b, ...a);
      for (let q = 0; q < 3; q++) nor.push(...n);
      const [a2, b2] = [a, b].map((v) => [v[0], -0.12, v[2]]);
      pos.push(...a, ...b, ...b2, ...a, ...b2, ...a2);
      for (let q = 0; q < 6; q++) nor.push(Math.cos(mid), 0, Math.sin(mid));
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    return g;
  }
  const rock = (k, name, x, y, z, s, turn) => k.scan(name, x, y, z, turn, { ...Y, scale: s, tint: { color: '#8d8a84', mean: 0.2 } });

  return {
    garaj: (k, c, t) => garage(k, c, t, 1),
    ikkiGaraj: (k, c, t) => garage(k, c, t, 2),
    navis(k, c, t) {
      const f = iron(c);
      for (const x of [-1, 1]) for (const z of [-0.42, 0.42]) k.slab(0.1, 2.45, 0.1, x * (t.w / 2 - 0.1), 0, z * t.d, f, 0.008);
      for (const x of [-1, 1]) k.slab(0.08, 0.14, t.d, x * (t.w / 2 - 0.1), 2.38, 0, f, 0.008);
      for (let i = 0; i <= 6; i++) k.slab(t.w, 0.08, 0.05, 0, 2.5, (i / 6 - 0.5) * (t.d - 0.1), f, 0.006);
      k.box(t.w + 0.1, 0.012, t.d + 0.1, 0, 2.6, 0, m('#4b5a5e', { rough: 0.15, metal: 0.4 }));
      k.scan('mashina', 0, 0, 0, 0, Y);
    },
    hovuz: pool,
    kattaHovuz: pool,
    spa(k, c, t) {
      const h = 0.84;
      const panel = wood(c, Y);
      const s = t.w - 0.1;
      const n = 14;
      for (let i = 0; i < n; i++) for (const q of [-1, 1]) {
        k.slab(s / n - 0.006, h - 0.08, 0.03, ((i + 0.5) / n - 0.5) * s, 0.03, q * (s / 2 - 0.015), panel);
        k.slab(0.03, h - 0.08, s / n - 0.006, q * (s / 2 - 0.015), 0.03, ((i + 0.5) / n - 0.5) * s, panel);
      }
      const shell = m('#e3e5e5', { rough: 0.18 });
      const rim = 0.24;
      for (const q of [-1, 1]) {
        k.soft(t.w, 0.12, rim, 0, h - 0.06, q * (t.d / 2 - rim / 2), shell, 0.05);
        k.soft(rim, 0.12, t.d - rim, q * (t.w / 2 - rim / 2), h - 0.06, 0, shell, 0.05);
        k.soft(0.4, 0.07, 0.14, q * 0.5, h + 0.03, -t.d / 2 + 0.2, m('#2c2f31', { rough: 0.7 }), 0.03);
      }
      const inner = t.w - 2 * rim + 0.04;
      k.box(inner, 0.02, inner, 0, h - 0.05, 0, water(inner, inner, 0.7, '#8fd0dc'));
      k.box(inner, 0.1, inner, 0, h - 0.16, 0, shell);
    },
    shezlong(k, c, t) {
      const frame = wood('#7a5231', Y);
      const pad = cloth(c, Y);
      for (const s of [-1, 1]) {
        const x = s * 0.76;
        for (const q of [-1, 1]) {
          k.slab(0.05, 0.07, 1.95, x + q * 0.31, 0.25, 0, frame, 0.012);
          for (const z of [-0.85, 0.8]) k.slab(0.05, 0.25, 0.06, x + q * 0.31, 0, z, frame, 0.01);
        }
        for (let i = 0; i < 9; i++) k.slab(0.58, 0.02, 0.09, x, 0.29, -0.28 + i * 0.145, frame);
        k.soft(0.6, 0.08, 1.24, x, 0.31, 0.34, pad, 0.035);
        const back = k.soft(0.6, 0.08, 0.76, x, 0.5, -0.56, pad, 0.035);
        back.rotation.x = 0.62;
        const roll = bar(k, 0.42, x, 0.74, -0.78, cloth('#f1ede4', Y), 0.075, 'x');
        roll.scale.z = 0.8;
      }
      k.cyl(0.2, 0.03, 0, 0.42, 0.25, frame);
      k.cyl(0.03, 0.42, 0, 0, 0.25, iron());
      k.cyl(0.03, 0.13, 0.06, 0.45, 0.25, m('#d98a2b', { rough: 0.1 }), 0.036);
      parasol(k, 0, -0.55, 2.35, 1.2, c);
    },
    pergola(k, c, t) {
      const f = wood(c, Y);
      const deck = wood('#8d6a47', Y);
      const n = Math.round(t.d / 0.14);
      for (let i = 0; i < n; i++) k.slab(t.w, 0.03, t.d / n - 0.008, 0, 0.05, ((i + 0.5) / n - 0.5) * t.d, deck);
      k.box(t.w - 0.1, 0.05, t.d - 0.1, 0, 0, 0, m('#3a332b'));
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.slab(0.13, 2.35, 0.13, x * (t.w / 2 - 0.12), 0.06, z * (t.d / 2 - 0.12), f, 0.01);
      for (const z of [-1, 1]) k.slab(t.w, 0.16, 0.08, 0, 2.3, z * (t.d / 2 - 0.12), f, 0.008);
      for (const x of [-1, 1]) k.slab(0.08, 0.16, t.d, x * (t.w / 2 - 0.12), 2.3, 0, f, 0.008);
      for (let i = 0; i < 13; i++) k.slab(0.045, 0.12, t.d + 0.1, ((i + 0.5) / 13 - 0.5) * t.w, 2.46, 0, f, 0.006);
      // Orqa pardevor va parda
      for (let i = 0; i < 9; i++) k.slab(t.w - 0.4, 0.09, 0.03, 0, 0.35 + i * 0.2, -t.d / 2 + 0.12, f);
      const linen = cloth('#e4dccd', { ...Y, double: true });
      for (const x of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl(0.045, 2.2, x * (t.w / 2 - 0.24 - i * 0.05), 0.1, t.d / 2 - 0.12 + (i % 2) * 0.05, linen, 0.035);
      // L shaklidagi yumshoq mebel
      const pad = cloth('#b9ad99', Y);
      const base = wood(shade(c, 1.15), Y);
      const [bx, bz] = [-t.w / 2 + 0.75, -t.d / 2 + 0.7];
      k.slab(2.5, 0.28, 0.82, bx + 0.75 + 0.1, 0.09, bz, base, 0.01);
      k.slab(0.82, 0.28, 1.0, bx, 0.09, bz + 0.92, base, 0.01);
      k.soft(2.48, 0.16, 0.8, bx + 0.85, 0.36, bz, pad, 0.05);
      k.soft(0.8, 0.16, 1.0, bx, 0.36, bz + 0.92, pad, 0.05);
      k.soft(2.48, 0.42, 0.18, bx + 0.85, 0.46, bz - 0.32, pad, 0.07);
      k.soft(0.18, 0.42, 1.5, bx - 0.32, 0.46, bz + 0.66, pad, 0.07);
      for (const [x, col] of [[0.35, '#4f6354'], [1.0, '#a5633f'], [1.65, '#4f6354']]) k.add(pillow(0.46, 0.15, 0.42, x + 3), cloth(col, Y), bx + x, 0.72, bz - 0.12, 1.2);
      k.slab(0.95, 0.04, 0.6, 0.55, 0.42, 0.45, base, 0.012);
      for (const x of [-1, 1]) k.slab(0.05, 0.34, 0.5, 0.55 + x * 0.36, 0.08, 0.45, iron());
      k.scan('kaktus', 0.55, 0.46, 0.42, 0, Y);
      for (let i = 0; i < 7; i++) k.ball(0.028, ((i + 0.5) / 7 - 0.5) * (t.w - 0.4), 2.24, t.d / 2 - 0.2, m('#ffe2ac', { glow: 1.6 }));
    },
    mangal(k, c, t) {
      const brick = m(c, { map: 'gisht' });
      const top = m('#4a4844', { map: 'marmar', rough: 0.35 });
      const back = -t.d / 2;
      // Chapda o'choq va mo'ri, o'ngda ish stoli
      const x = -t.w / 2 + 0.6;
      k.box(1.2, 0.8, t.d - 0.05, x, 0, 0, brick);
      k.slab(1.24, 0.06, t.d, x, 0.8, 0, top, 0.01);
      for (const s of [-1, 1]) k.box(0.12, 0.62, t.d - 0.12, x + s * 0.54, 0.86, -0.02, brick);
      k.box(1.2, 0.62, 0.1, x, 0.86, back + 0.07, m('#3a2a23', { map: 'gisht' }));
      k.box(1.2, 0.12, t.d - 0.12, x, 1.48, -0.02, brick);
      const hood = k.cyl(0.78, 0.4, x, 1.6, -0.02, brick, 0.32);
      hood.geometry.dispose();
      hood.geometry = kit().box(0.75, 0.42, 0.55, 0, 0, 0, brick).geometry;
      k.box(0.42, 0.36, 0.4, x, 1.92, -0.06, brick);
      k.slab(0.56, 0.05, 0.52, x, 2.24, -0.06, top, 0.01);
      const coal = random(5);
      for (let i = 0; i < 26; i++) k.add(new SphereGeometry(0.035, 6, 5), i % 4 ? '#1d1a18' : m('#ff6a1f', { glow: 1.3 }), x + (coal() - 0.5) * 0.8, 0.88, (coal() - 0.5) * 0.45);
      for (let i = 0; i < 6; i++) {
        const sx = x - 0.38 + i * 0.15;
        bar(k, 0.62, sx, 1.05, 0.02, chrome(true), 0.005, 'z');
        for (let q = 0; q < 5; q++) k.ball(0.028, sx, 1.05, -0.16 + q * 0.075, m(q % 2 ? '#7d3b22' : '#5a2a18', { rough: 0.5 }));
      }
      for (const s of [-1, 1]) bar(k, 0.98, x, 1.035, s * 0.26, iron(), 0.012, 'x');
      const rx = t.w / 2 - 0.58;
      k.box(1.12, 0.8, t.d - 0.05, rx, 0, 0, brick);
      k.box(0.9, 0.62, 0.02, rx, 0.08, t.d / 2 - 0.025, wood('#6b4a30', Y));
      k.slab(1.2, 0.06, t.d, rx, 0.8, 0, top, 0.01);
      k.slab(0.42, 0.02, 0.34, rx + 0.2, 0.855, 0, m('#9ea3a5', { rough: 0.25, metal: 0.9 }));
      k.cyl(0.014, 0.28, rx + 0.2, 0.86, -0.24, chrome(true));
      k.slab(0.02, 0.02, 0.18, rx + 0.2, 1.12, -0.16, chrome(true));
      k.slab(0.36, 0.025, 0.24, rx - 0.28, 0.86, 0.05, wood('#a9794c', Y), 0.008);
    },
    favvora(k, c, t) {
      const s = m(c, { map: 'beton' });
      const r = t.w / 2;
      k.lathe([[r - 0.02, 0], [r, 0.06], [r - 0.05, 0.12], [r - 0.06, 0.36], [r, 0.42], [r, 0.47], [r - 0.16, 0.47], [r - 0.18, 0.1]], 0, 0, 0, m(c, { map: 'beton', double: true }));
      k.cyl(r - 0.17, 0.36, 0, 0, 0, m('#2b5a63', { rough: 0.05 }));
      k.lathe([[0.2, 0], [0.2, 0.4], [0.12, 0.5], [0.09, 0.72], [0.16, 0.8], [0.52, 0.92], [0.55, 0.97], [0.5, 0.96], [0.14, 0.86], [0.07, 0.95], [0.06, 1.18], [0.24, 1.27], [0.27, 1.31], [0.2, 1.3], [0, 1.24]], 0, 0, 0, s);
      k.cyl(0.49, 0.01, 0, 0.94, 0, m('#8fb8bf', { rough: 0.04 }));
      const jet = m('#dcebee', { rough: 0.05 });
      k.lathe([[0.012, 0], [0.02, 0.12], [0.045, 0.18], [0, 0.2]], 0, 1.28, 0, jet);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        rod(k, [Math.cos(a) * 0.54, 0.95, Math.sin(a) * 0.54], [Math.cos(a) * 0.63, 0.36, Math.sin(a) * 0.63], 0.005, jet);
        if (i % 2) rod(k, [Math.cos(a) * 0.27, 1.3, Math.sin(a) * 0.27], [Math.cos(a) * 0.36, 0.95, Math.sin(a) * 0.36], 0.004, jet);
      }
    },
    yashilDevor(k, c, t) {
      const rnd = random(31);
      const [a, b, h] = [t.w / 2, t.d / 2 - 0.03, t.h - 0.04];
      k.box(t.w - 0.06, h - 0.06, t.d - 0.14, 0, 0.04, 0, m('#26391a', { rough: 1 }));
      const points = [];
      const faces = [[2 * a * h, () => [(rnd() - 0.5) * 2 * a, rnd() * h, b, 0, 0, 1]], [2 * a * h, () => [(rnd() - 0.5) * 2 * a, rnd() * h, -b, 0, 0, -1]],
        [4 * a * b * 1.4, () => [(rnd() - 0.5) * 2 * a, h, (rnd() - 0.5) * 2 * b, 0, 1, 0]],
        [2 * b * h, () => [a, rnd() * h, (rnd() - 0.5) * 2 * b, 1, 0, 0]], [2 * b * h, () => [-a, rnd() * h, (rnd() - 0.5) * 2 * b, -1, 0, 0]]];
      for (const [area, at] of faces) for (let i = 0; i < area * 380; i++) points.push(at().map((v, q) => (q < 3 ? v + (rnd() - 0.5) * 0.035 : v)));
      foliage(k, points, 0.045, 3);
    },
    toshBog(k, c, t) {
      k.lathe([[1, 0], [0.85, 0.08], [0.5, 0.16], [0, 0.2]], 0, 0, 0, m('#4d3b29', { map: 'beton' })).scale.set(t.w / 2, 1, t.d / 2);
      for (const [n, x, z, s, r] of [['tosh2', -0.45, -0.25, 1.15, 0.4], ['tosh', 0.35, -0.3, 0.75, 2.2], ['tosh2', 0.8, 0.25, 0.6, 1.1], ['tosh', -0.75, 0.35, 0.5, 3.3], ['tosh2', 0.15, 0.45, 0.5, 5]]) rock(k, n, x, 0.02, z, s, r);
      k.scan('binafsha', -0.1, 0.12, 0.1, 0.4, { ...Y, scale: 0.9 });
      k.scan('gazaniya', 0.45, 0.08, 0.5, 0, { ...Y, scale: [0.35, 0.9, 0.35] });
      k.scan('gazaniya', -0.4, 0.1, 0.5, 1.7, { ...Y, scale: [0.35, 0.9, 0.35] });
      foliage(k, [...bush(0.85, 0.05, -0.3, 0.24, 160, 4), ...bush(-0.95, 0.02, -0.1, 0.18, 110, 5)], 0.05, 9, ['#4b6b52', '#6a8a62']);
    },
    gulVaza(k, c, t) {
      const pot = m(c, { map: 'beton', rough: 0.9 });
      k.lathe([[0, 0], [0.17, 0], [0.26, 0.52], [0.275, 0.55], [0.24, 0.55], [0.22, 0.48], [0, 0.48]], 0, 0, 0, pot);
      const rnd = random(8);
      const ball = Array.from({ length: 620 }, () => {
        const a = rnd() * Math.PI * 2;
        const y = rnd() * 2 - 1;
        const q = Math.sqrt(1 - y * y);
        const r = 0.25 + rnd() * 0.035;
        return [Math.cos(a) * q * r, 0.8 + y * r, Math.sin(a) * q * r, Math.cos(a) * q, y, Math.sin(a) * q];
      });
      k.ball(0.23, 0, 0.8, 0, m('#1d2d13', { rough: 1 }));
      foliage(k, ball, 0.036, 12);
      k.cyl(0.02, 0.12, 0, 0.46, 0, wood('#4a3626', Y));
    },
    toshYolak(k, c, t) {
      const rnd = random(4);
      for (let i = 0; i < 4; i++) {
        const w = 0.62 + rnd() * 0.12;
        const s = k.lathe([[0, 0], [0.47, 0], [0.5, 0.02], [0.485, 0.045], [0, 0.05]], (rnd() - 0.5) * 0.1, 0, ((i + 0.5) / 4 - 0.5) * t.d, m(c, { map: 'beton' }));
        s.scale.set(w, 1, 0.5);
        s.rotation.y = (rnd() - 0.5) * 0.4;
      }
    },
    yerChiroq(k, c) {
      const f = iron(c);
      k.cyl(0.07, 0.015, 0, 0, 0, f);
      k.slab(0.1, 0.46, 0.1, 0, 0.01, 0, f, 0.01);
      k.slab(0.085, 0.09, 0.085, 0, 0.47, 0, m('#ffe9c4', { glow: 1.1 }), 0.006);
      k.slab(0.13, 0.03, 0.13, 0, 0.56, 0, f, 0.008);
    },
    maydoncha(k, c, t) {
      const f = wood(c, Y);
      const [x0, s] = [-0.95, 1.2];
      // Uycha: maydonchasi 1,15 m balandda
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.slab(0.09, 2.0, 0.09, x0 + x * (s / 2 - 0.05), 0, z * (s / 2 - 0.05), f, 0.012);
      for (let i = 0; i < 9; i++) k.slab(s, 0.03, s / 9 - 0.01, x0, 1.12, ((i + 0.5) / 9 - 0.5) * s, f);
      for (const [w, d, x, z] of [[s, 0.03, 0, -s / 2 + 0.03], [0.03, s, -s / 2 + 0.03, 0]]) for (let i = 0; i < 3; i++) k.slab(w, 0.13, d, x0 + x, 1.22 + i * 0.17, z, f);
      const cover = m('#2f7d62', { rough: 0.6 });
      for (const q of [-1, 1]) {
        const p = k.slab(0.03, 0.86, s + 0.24, x0 + q * 0.36, 1.85, 0, cover, 0.01);
        p.rotation.z = q * 0.98;
        p.position.y = 2.2;
      }
      // Sirpanchiq
      const slide = m('#d2462c', { rough: 0.25 });
      const run = 0.72;
      const long = Math.hypot(run, 1.05) + 0.06;
      const plate = (w, x, up, th) => {
        const p = k.slab(w, th, long, x, 0, 0, slide, 0.015);
        p.position.set(x, 0.62 + up, run / 2 + s / 2 - 0.05);
        p.rotation.x = Math.atan2(1.05, run);
      };
      plate(0.46, x0, 0, 0.03);
      for (const q of [-1, 1]) plate(0.04, x0 + q * 0.23, 0.07, 0.16);
      for (let i = 0; i < 5; i++) bar(k, 0.5, x0, 0.22 + i * 0.22, -s / 2 - 0.02 - (4 - i) * 0.05, f, 0.02, 'x');
      for (const q of [-1, 1]) rod(k, [x0 + q * 0.26, 0, -s / 2 - 0.26], [x0 + q * 0.26, 1.2, -s / 2], 0.03, f);
      // Arg'imchoq
      const end = t.w / 2 - 0.12;
      bar(k, end - x0 - s / 2 + 0.1, (end + x0 + s / 2) / 2, 2.05, 0, f, 0.05, 'x');
      for (const q of [-1, 1]) rod(k, [end, 2.05, 0], [end, 0, q * 0.85], 0.045, f);
      for (const [x, col] of [[0.25, '#e2a92c'], [1.05, '#2d6fb0']]) {
        for (const q of [-1, 1]) k.cyl(0.008, 1.55, x + q * 0.2, 0.47, 0, iron());
        k.slab(0.46, 0.035, 0.2, x, 0.45, 0, m(col, { rough: 0.4 }), 0.015);
      }
      k.ball(0.11, 0.6, 0.11, 0.9, m('#d9d3c4', { rough: 0.5 }));
    },
    batut(k, c, t) {
      const r = t.w / 2 - 0.08;
      const y = 0.72;
      const steel = m('#9da3a6', { rough: 0.35, metal: 0.8 });
      k.cyl(r - 0.2, 0.012, 0, y, 0, m('#17191b', { rough: 0.8 }));
      const pad = k.add(new TorusGeometry(r - 0.1, 0.12, 10, 48), m(c, { rough: 0.5 }), 0, y + 0.02, 0, Math.PI / 2);
      pad.scale.z = 0.35;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        k.cyl(0.022, 2.2, x, 0, z, steel);
        k.cyl(0.035, 1.45, x, 0.78, z, m(c, { rough: 0.7 }));
        k.ball(0.045, x, 2.24, z, m('#e2a92c', { rough: 0.4 }));
      }
      const top = k.add(new TorusGeometry(r, 0.014, 8, 48), steel, 0, 2.18, 0, Math.PI / 2);
      top.scale.set(1, 1, 1);
      // To'r
      const net = m('#2a2d30', { rough: 0.9 });
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        k.box(0.004, 1.42, 0.004, Math.cos(a) * (r - 0.05), y + 0.04, Math.sin(a) * (r - 0.05), net);
      }
      for (let i = 0; i < 12; i++) k.add(new TorusGeometry(r - 0.05, 0.002, 3, 48), net, 0, y + 0.1 + i * 0.118, 0, Math.PI / 2);
      for (const q of [-1, 1]) rod(k, [q * 0.18, 0, r + 0.02], [q * 0.18, y, r - 0.08], 0.015, steel);
      for (let i = 0; i < 3; i++) bar(k, 0.36, 0, 0.18 + i * 0.2, r - 0.01 - i * 0.03, steel, 0.013, 'x');
    },
    issiqxona(k, c, t) {
      const f = m(c, { rough: 0.35, metal: 0.7 });
      const [h, ridge] = [1.5, t.h];
      const a = t.w / 2;
      const b = t.d / 2;
      const rib = (z) => {
        for (const s of [-1, 1]) {
          k.slab(0.04, h, 0.04, s * (a - 0.02), 0, z, f);
          rod(k, [s * (a - 0.02), h, z], [0, ridge, z], 0.02, f);
        }
      };
      for (let i = 0; i <= 5; i++) rib((i / 5 - 0.5) * (t.d - 0.04));
      for (const s of [-1, 1]) {
        for (const y of [0, 0.75, h - 0.03]) k.slab(0.035, 0.035, t.d, s * (a - 0.02), y, 0, f);
        k.box(0.006, h, t.d - 0.04, s * (a - 0.02), 0, 0, glass());
        const slope = Math.hypot(a, ridge - h);
        const roof = k.box(slope, 0.006, t.d - 0.02, s * (a / 2), 0, 0, glass());
        roof.position.y = (h + ridge) / 2;
        roof.rotation.z = -s * Math.atan2(ridge - h, a);
        for (const y of [0, h]) k.slab(t.w, 0.035, 0.035, 0, y, s * (b - 0.02), f);
        k.box(t.w - 0.04, h, 0.006, 0, 0, s * (b - 0.02), glass());
        for (const x of [-0.42, 0.42]) k.slab(0.04, h + 0.3, 0.04, x, 0, s * (b - 0.02), f);
      }
      k.slab(0.04, 0.05, t.d, 0, ridge - 0.02, 0, f);
      const soil = m('#4a3524', { map: 'beton' });
      for (const s of [-1, 1]) {
        k.slab(0.85, 0.22, t.d - 0.3, s * (a - 0.55), 0, 0, soil, 0.02);
        const rows = [];
        for (let i = 0; i < 6; i++) {
          const z = ((i + 0.5) / 6 - 0.5) * (t.d - 0.6);
          rows.push(...bush(s * (a - 0.55), 0.2, z, 0.27, 90, i + 7, 3.2));
          k.cyl(0.008, 1.1, s * (a - 0.55), 0.2, z, wood('#a9794c', Y));
          if (s > 0) for (let q = 0; q < 6; q++) k.ball(0.03, a - 0.55 + Math.cos(q * 2.4) * 0.22, 0.4 + q * 0.1, z + Math.sin(q * 2.4) * 0.22, m('#c3281b', { rough: 0.3 }));
        }
        foliage(k, rows, 0.07, s + 15);
      }
    },
    tomorqa(k, c, t) {
      const f = wood(c, Y);
      for (const s of [-1, 1]) for (const y of [0, 0.15]) {
        k.slab(t.w, 0.145, 0.04, 0, y, s * (t.d / 2 - 0.02), f);
        k.slab(0.04, 0.145, t.d - 0.08, s * (t.w / 2 - 0.02), y, 0, f);
      }
      k.box(t.w - 0.08, 0.25, t.d - 0.08, 0, 0, 0, m('#46321f', { map: 'beton' }));
      // Karam, pomidor va ko'kat qatorlari
      const row = (x, n, r, tall, col, seed) => {
        for (let i = 0; i < n; i++) foliage(k, bush(x, 0.24, ((i + 0.5) / n - 0.5) * (t.d - 0.2), r, 110, seed + i, tall), r * 0.36, seed + i, col);
      };
      row(-0.9, 3, 0.19, 0.9, ['#7f9c6a', '#94ad7a'], 21);
      row(-0.42, 3, 0.19, 0.9, ['#7f9c6a', '#94ad7a'], 27);
      row(0.08, 4, 0.13, 1.2, ['#4f7a2a', '#6b9438'], 33);
      row(0.6, 3, 0.17, 2.6, ['#36561f', '#4a6d2b'], 41);
      row(0.98, 5, 0.1, 1.5, ['#3f7a31', '#5c9a44'], 47);
      for (let i = 0; i < 9; i++) k.ball(0.028, 0.6 + Math.cos(i * 2.2) * 0.15, 0.35 + (i % 3) * 0.09, ((i / 9) - 0.45) * (t.d - 0.3), m('#c3281b', { rough: 0.3 }));
    },
  };
}
