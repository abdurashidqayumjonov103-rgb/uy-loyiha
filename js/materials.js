// Materiallar va kodda chizilgan teksturalar. Teksturalar kulrang, rangni material beradi.
import {
  CanvasTexture, RepeatWrapping, SRGBColorSpace, MeshStandardMaterial, DoubleSide,
} from '../vendor/three.js';

const SIZE = 512;

/** Har safar bir xil chiqadigan tasodifiy son. */
export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gray = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

function speckle(c, rnd, count, lo, hi, size, alpha) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = gray(Math.round(lo + rnd() * (hi - lo)), alpha);
    c.fillRect(rnd() * SIZE, rnd() * SIZE, size, size);
  }
}

function plank(c, rnd, x, y, w, h) {
  const v = 205 + rnd() * 45;
  c.fillStyle = gray(Math.round(v));
  c.fillRect(x, y, w, h);
  const long = w > h;
  for (let i = 0; i < 7; i++) {
    c.fillStyle = gray(Math.round(v - 25), 0.25 + rnd() * 0.3);
    if (long) c.fillRect(x, y + rnd() * h, w, 1 + rnd() * 1.5);
    else c.fillRect(x + rnd() * w, y, 1 + rnd() * 1.5, h);
  }
  c.strokeStyle = gray(90, 0.65);
  c.lineWidth = 1.5;
  c.strokeRect(x, y, w, h);
}

// Har bir tekstura: [metrdagi o'lchami, chizish]
const DRAW = {
  wood: [1.8, (c, rnd) => {
    const rows = 9;
    const h = SIZE / rows;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 3) * (SIZE / 3);
      for (const x of [shift - SIZE, shift]) plank(c, random(r * 31 + 7), x, r * h, SIZE, h);
    }
  }],
  parquet: [1.2, (c, rnd) => {
    const s = SIZE / 4;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        for (let k = 0; k < 4; k++) {
          if ((i + j) % 2) plank(c, rnd, i * s, j * s + (k * s) / 4, s, s / 4);
          else plank(c, rnd, i * s + (k * s) / 4, j * s, s / 4, s);
        }
      }
    }
  }],
  tile: [1.2, (c, rnd) => {
    const s = SIZE / 2;
    for (let i = 0; i < 4; i++) {
      c.fillStyle = gray(Math.round(238 + rnd() * 14));
      c.fillRect((i % 2) * s, Math.floor(i / 2) * s, s, s);
    }
    speckle(c, rnd, 500, 210, 255, 3, 0.25);
    c.strokeStyle = gray(150);
    c.lineWidth = 4;
    for (let i = 0; i < 4; i++) c.strokeRect((i % 2) * s, Math.floor(i / 2) * s, s, s);
  }],
  carpet: [1, (c, rnd) => speckle(c, rnd, 26000, 190, 255, 3, 0.5)],
  plaster: [2, (c, rnd) => speckle(c, rnd, 9000, 225, 255, 3, 0.5)],
  brick: [1, (c, rnd) => {
    c.fillStyle = gray(225);
    c.fillRect(0, 0, SIZE, SIZE);
    const rows = 12;
    const h = SIZE / rows;
    const w = SIZE / 4;
    for (let r = 0; r < rows; r++) {
      for (let k = -1; k < 4; k++) {
        c.fillStyle = gray(Math.round(165 + random(r * 10 + ((k + 4) % 4))() * 60));
        c.fillRect(k * w + (r % 2) * (w / 2) + 3, r * h + 3, w - 6, h - 6);
      }
    }
    speckle(c, rnd, 5000, 120, 240, 2, 0.2);
  }],
  stone: [1.6, (c, rnd) => {
    const h = SIZE / 4;
    for (let r = 0; r < 4; r++) {
      for (let k = -1; k < 2; k++) {
        const x = k * (SIZE / 2) + (r % 2) * (SIZE / 4);
        c.fillStyle = gray(Math.round(222 + random(r * 5 + ((k + 2) % 2))() * 28));
        c.fillRect(x, r * h, SIZE / 2, h);
        c.strokeStyle = gray(165);
        c.lineWidth = 3;
        c.strokeRect(x, r * h, SIZE / 2, h);
      }
    }
    for (let i = 0; i < 160; i++) {
      c.fillStyle = gray(180, 0.35);
      c.fillRect(rnd() * SIZE, rnd() * SIZE, 10 + rnd() * 50, 2);
    }
  }],
  roof: [1, (c) => {
    const g = c.createLinearGradient(0, 0, SIZE / 4, 0);
    [[0, 150], [0.2, 255], [0.6, 235], [1, 150]].forEach(([p, v]) => g.addColorStop(p, gray(v)));
    c.fillStyle = g;
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate((i * SIZE) / 4, 0);
      c.fillRect(0, 0, SIZE / 4, SIZE);
      c.restore();
    }
    for (let r = 0; r < 3; r++) {
      const shade = c.createLinearGradient(0, (r * SIZE) / 3, 0, ((r + 1) * SIZE) / 3);
      shade.addColorStop(0, gray(40, 0.45));
      shade.addColorStop(0.18, gray(40, 0));
      c.fillStyle = shade;
      c.fillRect(0, (r * SIZE) / 3, SIZE, SIZE / 3);
    }
  }],
  grass: [4, (c, rnd) => {
    speckle(c, rnd, 14000, 150, 255, 4, 0.35);
    speckle(c, rnd, 9000, 110, 200, 2, 0.4);
  }],
  asphalt: [3, (c, rnd) => speckle(c, rnd, 24000, 150, 255, 2, 0.5)],
  paving: [1.2, (c, rnd) => {
    const s = SIZE / 6;
    c.fillStyle = gray(160);
    c.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        c.fillStyle = gray(Math.round(205 + rnd() * 50));
        c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      }
    }
  }],
};

const textures = new Map();

function texture(name) {
  if (!textures.has(name)) {
    const [meters, draw] = DRAW[name];
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, SIZE, SIZE);
    draw(c, random(name.length * 97));
    const t = new CanvasTexture(canvas);
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(1 / meters, 1 / meters); // UV metrda beriladi
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    textures.set(name, t);
  }
  return textures.get(name);
}

const cache = new Map();

/** Bir xil rang va tekstura uchun bitta material ishlatiladi. */
export function mat(color, { map = null, rough = 0.8, metal = 0, opacity = 1, glow = 0, double = false, tag = '' } = {}) {
  const key = [color, map, rough, metal, opacity, glow, double, tag].join('|');
  if (!cache.has(key)) {
    const m = new MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (map) m.map = texture(map);
    if (opacity < 1) Object.assign(m, { transparent: true, opacity, depthWrite: false });
    if (glow) {
      m.emissive.set(color);
      m.emissiveIntensity = glow;
    }
    if (double) m.side = DoubleSide;
    cache.set(key, m);
  }
  return cache.get(key);
}

export const GLASS = { rough: 0.05, metal: 0.1, opacity: 0.32 };
export const CHROME = ['#c9ced2', { rough: 0.25, metal: 0.7 }];
export const MIRROR = ['#cfe2ea', { rough: 0.05, metal: 0.55, glow: 0.12 }];
