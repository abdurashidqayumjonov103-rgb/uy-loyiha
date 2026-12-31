// Kafel va gulqog'oz naqshlari. Rasm brauzerning o'zida chiziladi: rang, choklar bo'rtig'i va yaltirashi.
import { PHONE } from './device.js';
import { MeshStandardMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace } from '../vendor/three.js';
import { random, mat, outside } from './materials.js';
import { WALLS } from './blocks.js';
import { TILES, GROUTS, SURFACES, toneOf } from './catalog.js';

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const shade = (hex, v) => `rgb(${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * v)))).join()})`;

/** Naqshning rangi va balandligi. px - rasm eni, piksel. */
function paint(id, t, px) {
  const [W, H] = t.size;
  const k = px / W;
  const color = canvas(px, Math.round(H * k));
  const height = canvas(color.width, color.height);
  const c = color.getContext('2d', { willReadFrequently: true });
  const z = height.getContext('2d', { willReadFrequently: true });
  const rnd = random(id.length * 97 + id.charCodeAt(1));
  const fillAll = (ctx, v) => {
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, color.width, color.height);
  };
  fillAll(c, t.grout ?? '#ffffff');
  fillAll(z, '#000');
  const gap = Math.max(1, (t.gap ?? 0.002) * k);
  /** Bitta kafel: chok qoldirib to'ldiriladi, ichini draw chizadi. */
  const cell = (x, y, w, h, fill, draw) => {
    for (const dx of [0, -W]) {
      if (x + dx >= W || x + dx + w <= 0) continue;
      const [X, Y, A, B] = [(x + dx) * k + gap / 2, y * k + gap / 2, w * k - gap, h * k - gap];
      c.save();
      c.beginPath();
      c.rect(X, Y, A, B);
      c.clip();
      c.fillStyle = fill;
      c.fillRect(X, Y, A, B);
      draw?.(X, Y, A, B);
      c.restore();
      z.fillStyle = '#999';
      z.fillRect(X, Y, A, B);
      z.fillStyle = '#fff';
      z.fillRect(X + gap * 0.6, Y + gap * 0.6, A - gap * 1.2, B - gap * 1.2);
    }
  };
  const grid = (w, h, at, shift = 0) => {
    const rows = Math.round(H / h);
    const cols = Math.round(W / w);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) at(i * w + ((j * shift) % 1) * w, j * h, i, j);
  };
  const veins = (X, Y, A, B, tone, n) => {
    for (let i = 0; i < n; i++) {
      let [x, y] = [X + rnd() * A, Y + rnd() * B];
      let a = 0.6 + rnd() * 0.7;
      const strong = i < n * 0.3;
      for (let s = 0; s < 60; s++) {
        const nx = x + Math.cos(a) * k * 0.018;
        const ny = y + Math.sin(a) * k * 0.018;
        c.globalAlpha = (strong ? 0.75 : 0.25) * (0.35 + rnd() * 0.65);
        c.strokeStyle = tone;
        c.lineWidth = Math.max(0.5, k * (strong ? 0.006 : 0.0025) * (0.4 + rnd()));
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(nx, ny);
        c.stroke();
        [x, y] = [nx, ny];
        a += (rnd() - 0.5) * 0.65;
      }
    }
    c.globalAlpha = 1;
  };
  const specks = (X, Y, A, B, tones, n, r) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = tones[Math.floor(rnd() * tones.length)];
      const [x, y, q] = [X + rnd() * A, Y + rnd() * B, r * k * (0.3 + rnd())];
      c.beginPath();
      for (let e = 0; e < 5; e++) c.lineTo(x + Math.cos(e * 1.256 + rnd()) * q, y + Math.sin(e * 1.256 + rnd()) * q);
      c.fill();
    }
  };

  if (t.kind === 'blok') {
    // G'isht va bloklar: chok, rang farqi va g'ovaklar
    grid(t.tile[0], t.tile[1], (x, y) => cell(x, y, ...t.tile, shade(t.tones[Math.floor(rnd() * t.tones.length)], 0.93 + rnd() * 0.12), (X, Y, A, B) => {
      const area = t.tile[0] * t.tile[1];
      const dots = (n, r, alpha) => {
        for (let i = 0; i < n * area; i++) {
          c.globalAlpha = alpha * (0.4 + rnd());
          c.fillStyle = rnd() > 0.4 ? '#000' : '#fff';
          c.beginPath();
          c.ellipse(X + rnd() * A, Y + rnd() * B, r * k * (0.4 + rnd()), r * k * (0.3 + rnd() * 0.7), rnd() * 3, 0, 7);
          c.fill();
        }
        c.globalAlpha = 1;
      };
      dots(300, 0.03, 0.025);
      dots(t.coarse ? 9000 : t.fine ? 5000 : 7000, t.coarse ? 0.004 : t.fine ? 0.0016 : 0.0022, t.coarse ? 0.3 : 0.13);
    }), 0.5);
    if (t.coarse) {
      // Shlakning donador yuzasi bo'rtib turadi
      for (let i = 0; i < 9000; i++) {
        z.fillStyle = `rgb(0 0 0 / ${0.1 + rnd() * 0.35})`;
        z.beginPath();
        z.arc(rnd() * color.width, rnd() * color.height, k * 0.0035 * (0.4 + rnd()), 0, 7);
        z.fill();
      }
    }
  } else if (t.kind === 'metro') grid(0.2, 0.1, (x, y) => cell(x, y, 0.2, 0.1, shade(t.color, 0.94 + rnd() * 0.08)), 0.5);
  else if (t.kind === 'marmar') {
    grid(t.tile[0], t.tile[1], (x, y) => cell(x, y, ...t.tile, t.color, (X, Y, A, B) => {
      for (let i = 0; i < 14; i++) {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, k * 0.28);
        g.addColorStop(0, t.cloud);
        g.addColorStop(1, 'transparent');
        c.save();
        c.translate(X + rnd() * A, Y + rnd() * B);
        c.globalAlpha = t.fog ?? 0.1;
        c.fillStyle = g;
        c.fillRect(-k, -k, 2 * k, 2 * k);
        c.restore();
      }
      veins(X, Y, A, B, t.vein, 13);
    }));
  } else if (t.kind === 'beton') {
    grid(0.6, 0.6, (x, y) => cell(x, y, 0.6, 0.6, shade(t.color, 0.95 + rnd() * 0.08), (X, Y, A, B) => {
      // Yumshoq bulutsimon tus va mayda donador iz: haqiqiy keramogranitdagidek
      for (let i = 0; i < 26; i++) {
        const [x, y, r] = [X + rnd() * A, Y + rnd() * B, (0.08 + rnd() * 0.16) * k];
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        const on = rnd() > 0.5 ? '255,255,255' : '0,0,0';
        g.addColorStop(0, `rgba(${on},0.05)`);
        g.addColorStop(1, `rgba(${on},0)`);
        c.fillStyle = g;
        c.fillRect(X, Y, A, B);
      }
      for (let i = 0; i < 5200; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.075)';
        c.fillRect(X + rnd() * A, Y + rnd() * B, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
      }
      c.globalAlpha = 1;
    }));
  } else if (t.kind === 'terrazzo') {
    grid(0.6, 0.6, (x, y) => cell(x, y, 0.6, 0.6, t.color, (X, Y, A, B) => specks(X, Y, A, B, ['#b9836a', '#8d9a94', '#d8b98a', '#5f6a70', '#f7f5ef', '#a9a49a'], 420, 0.011)));
  } else if (t.kind === 'mozaika') {
    grid(0.05, 0.05, (x, y) => cell(x, y, 0.05, 0.05, t.colors[Math.floor(rnd() * t.colors.length)]));
  } else if (t.kind === 'shaxmat') {
    grid(0.3, 0.3, (x, y, i, j) => cell(x, y, 0.3, 0.3, t.colors[(i + j) % 2], (X, Y, A, B) => veins(X, Y, A, B, shade(t.colors[(i + j) % 2], (i + j) % 2 ? 2.2 : 0.75), 4)));
  } else if (t.kind === 'yogoch') {
    grid(1.2, 0.2, (x, y) => {
      const v = 0.86 + rnd() * 0.22;
      cell(x, y, 1.2, 0.2, shade(t.color, v), (X, Y, A, B) => {
        for (let i = 0; i < 90; i++) {
          const yy = Y + rnd() * B;
          c.globalAlpha = 0.05 + rnd() * 0.12;
          c.strokeStyle = rnd() > 0.35 ? '#4a3019' : '#f1d7b0';
          c.lineWidth = Math.max(0.5, k * 0.0012);
          c.beginPath();
          c.moveTo(X, yy);
          c.bezierCurveTo(X + A * 0.3, yy + (rnd() - 0.5) * B * 0.25, X + A * 0.6, yy + (rnd() - 0.5) * B * 0.25, X + A, yy + (rnd() - 0.5) * B * 0.1);
          c.stroke();
        }
        c.globalAlpha = 1;
      });
    }, 0.37);
  } else if (t.kind === 'olti') {
    // Olti burchak: eni 1/4 takror, qatorlar yarim qadam suriladi
    const w = W / 4;
    const r = w / Math.sqrt(3);
    for (let j = -1; j <= Math.round(H / (1.5 * r)); j++) {
      for (let i = -1; i <= 4; i++) {
        const cx = (i + (Math.abs(j) % 2 ? 0.5 : 0)) * w;
        const cy = j * 1.5 * r;
        const tone = t.colors[(((i + 4) % 4) * 3 + ((j + 4) % 4) * 5) % t.colors.length];
        for (const [ctx, fill, q] of [[c, tone, 1], [z, '#999', 1], [z, '#fff', 0.97]]) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          for (let e = 0; e < 6; e++) {
            const a = (e * Math.PI) / 3 + Math.PI / 6;
            ctx.lineTo(cx * k + Math.cos(a) * (r * k - gap * 0.6) * q, cy * k + Math.sin(a) * (r * k - gap * 0.6) * q);
          }
          ctx.fill();
        }
      }
    }
  } else if (t.kind === 'naqsh') {
    // Rishton kulolchiligi ranglarida sakkiz qirrali yulduz
    const star = (x, y, r, inner, fill, turn = 0) => {
      c.fillStyle = fill;
      c.beginPath();
      for (let i = 0; i < 16; i++) {
        const q = i % 2 ? r * inner : r;
        const a = (i * Math.PI) / 8 + turn;
        c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      c.fill();
    };
    grid(0.2, 0.2, (x, y) => cell(x, y, 0.2, 0.2, t.colors[2], (X, Y, A, B) => {
      const [mx, my] = [X + A / 2, Y + B / 2];
      star(mx, my, A * 0.47, 0.7, t.colors[0]);
      star(mx, my, A * 0.39, 0.7, t.colors[2]);
      star(mx, my, A * 0.33, 0.6, t.colors[1], Math.PI / 8);
      star(mx, my, A * 0.2, 0.6, t.colors[2]);
      star(mx, my, A * 0.12, 0.6, t.colors[0], Math.PI / 8);
      for (const [px, py] of [[X, Y], [X + A, Y], [X, Y + B], [X + A, Y + B]]) {
        star(px, py, A * 0.24, 0.72, t.colors[1]);
        star(px, py, A * 0.16, 0.7, t.colors[2]);
        star(px, py, A * 0.09, 0.7, t.colors[0]);
      }
    }));
  } else if (t.kind === 'travertin') {
    grid(t.tile[0], t.tile[1], (x, y) => cell(x, y, ...t.tile, shade(t.color, 0.93 + rnd() * 0.14), (X, Y, A, B) => {
      for (let i = 0; i < 70; i++) {
        const yy = Y + rnd() * B;
        c.globalAlpha = 0.06 + rnd() * 0.14;
        c.strokeStyle = shade(t.color, rnd() > 0.5 ? 0.66 : 1.35);
        c.lineWidth = k * (0.001 + rnd() * 0.007);
        c.beginPath();
        c.moveTo(X, yy);
        c.bezierCurveTo(X + A * 0.3, yy + (rnd() - 0.5) * k * 0.03, X + A * 0.7, yy + (rnd() - 0.5) * k * 0.03, X + A, yy + (rnd() - 0.5) * k * 0.02);
        c.stroke();
      }
      c.globalAlpha = 1;
    }));
    // Tabiiy g'ovaklar
    for (let i = 0; i < 380; i++) {
      const [x, y, r] = [rnd() * color.width, rnd() * color.height, k * (0.0008 + rnd() ** 3 * 0.005)];
      for (const [ctx, tone] of [[c, shade(t.color, 0.42)], [z, '#666']]) {
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 2.4, r * 0.6, 0, 0, 7);
        ctx.fill();
      }
    }
  } else if (t.kind === 'slanes') {
    // Qatlam-qatlam singan tosh
    grid(t.tile[0], t.tile[1], (x, y) => {
      cell(x, y, ...t.tile, shade(t.color, 0.8 + rnd() * 0.4));
      const [X, Y, A, B] = [x * k + gap, y * k + gap, t.tile[0] * k - 2 * gap, t.tile[1] * k - 2 * gap];
      for (let i = 0; i < 46; i++) {
        const [px, py, r] = [X + rnd() * A, Y + rnd() * B, k * (0.03 + rnd() * 0.09)];
        const pts = Array.from({ length: 11 }, (_, e) => [px + Math.cos(e * 0.571) * r * (0.6 + rnd() * 0.9), py + Math.sin(e * 0.571) * r * 0.5 * (0.6 + rnd() * 0.9)]);
        const lift = rnd();
        for (const [ctx, tone, alpha] of [[c, shade(t.color, 0.6 + lift * 0.9), 0.22], [z, lift > 0.5 ? '#fff' : '#777', 0.35]]) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(X, Y, A, B);
          ctx.clip();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = tone;
          ctx.beginPath();
          pts.forEach((q) => ctx.lineTo(...q));
          ctx.fill();
          ctx.restore();
        }
      }
    });
  } else if (t.kind === 'reyka') {
    // Bo'rtma tik yo'llar: har biri yarim silindr
    grid(t.tile[0], t.tile[1], (x, y) => {
      cell(x, y, ...t.tile, shade(t.color, 0.95 + rnd() * 0.1));
      const n = 6;
      const step = (t.tile[0] * k - gap) / n;
      for (let i = 0; i < n; i++) {
        const X = x * k + gap / 2 + i * step;
        for (const [ctx, edge, mid] of [[z, '#333', '#fff'], [c, 'rgba(0,0,0,0.45)', 'rgba(255,255,255,0.1)']]) {
          const g = ctx.createLinearGradient(X, 0, X + step, 0);
          g.addColorStop(0, edge);
          g.addColorStop(0.3, mid);
          g.addColorStop(0.7, mid);
          g.addColorStop(1, edge);
          ctx.fillStyle = g;
          ctx.fillRect(X, y * k + gap / 2, step, t.tile[1] * k - gap);
        }
      }
    });
  } else if (t.kind === 'tanga') {
    const w = 0.1;
    const row = 0.05;
    const tone = Array.from({ length: 8 * 16 }, () => shade(t.color, 0.72 + rnd() * 0.56));
    for (let j = Math.round(H / row); j >= -2; j--) {
      for (let i = -1; i <= 8; i++) {
        const cx = (i + (Math.abs(j) % 2 ? 0.5 : 0)) * w * k;
        const cy = j * row * k;
        for (const [ctx, fill, r] of [[c, t.grout, 0.5], [c, tone[(((j + 16) % 16) * 8) + ((i + 8) % 8)], 0.478], [z, '#000', 0.5], [z, '#999', 0.478], [z, '#fff', 0.45]]) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(cx, cy, r * w * k, 0, 7);
          ctx.fill();
        }
      }
    }
  } else if (id === 'gulqogoz') {
    // Bir rangdagi mayin gul naqsh, xona rangiga bo'yaladi
    fillAll(c, '#f4f4f4');
    fillAll(z, '#777');
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75], [0.25, 1.25], [0.75, -0.25], [-0.25, 0.75], [1.25, 0.25]]) {
      for (const [ctx, tone] of [[c, '#dedede'], [z, '#bbb']]) {
        ctx.save();
        ctx.translate(x * color.width, y * color.height);
        ctx.fillStyle = tone;
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          const r = px * (i % 2 ? 0.2 : 0.155);
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(r * 0.45, -r * 0.3, r * 0.3, -r * 0.8, 0, -r);
          ctx.bezierCurveTo(-r * 0.3, -r * 0.8, -r * 0.45, -r * 0.3, 0, 0);
          ctx.fill();
        }
        ctx.restore();
      }
      c.fillStyle = '#f4f4f4';
      c.beginPath();
      c.arc(x * color.width, y * color.height, px * 0.035, 0, 7);
      c.fill();
    }
  }
  return { color, height };
}

/** Balandlikdan normal xarita. */
function relief(source, strength) {
  const { width: w, height: h } = source;
  const src = source.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvas(w, h);
  const ctx = out.getContext('2d');
  const img = ctx.createImageData(w, h);
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = (dx / l) * 127 + 128;
      img.data[i + 1] = (dy / l) * 127 + 128;
      img.data[i + 2] = 127 / l + 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

const texture = (source, size, srgb) => {
  const t = new CanvasTexture(source);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(1 / size[0], 1 / size[1]);
  t.anisotropy = 8;
  return t;
};

// ---------- Devor ashyosi ----------

/** Blok o'lchamidan naqsh takrori: eniga 4 ta, bo'yiga juft son qator. */
function blockLook(kind) {
  const { size: [l, , h], bond, tones, mortar, coarse, fine } = WALLS[kind];
  const gap = bond === 'yelim' ? 0.004 : 0.01;
  const tile = [l + gap, h + gap];
  const cols = l > 0.5 ? 2 : 4;
  const rows = 2 * Math.max(1, Math.round((cols * tile[0]) / tile[1] / 2));
  return { kind: 'blok', size: [cols * tile[0], rows * tile[1]], tile, gap, grout: mortar, tones, coarse, fine };
}
const bare = new Map();
/** Suvoqsiz devor: tanlangan g'isht yoki blok. */
export function wallMat(kind, yard = false) {
  const { photo, inner } = WALLS[kind];
  if (photo) return mat(yard ? photo : inner, { map: 'gisht', yard, grain: false });
  const key = `${kind}|${yard}`;
  if (!bare.has(key)) {
    let maps = bare.get(kind);
    if (!maps) {
      const def = blockLook(kind);
      const { color, height } = paint(kind, def, 1024);
      maps = { map: texture(color, def.size, true), normalMap: texture(relief(height, def.coarse ? 1.6 : 2.2), def.size) };
      bare.set(kind, maps);
    }
    const m = new MeshStandardMaterial({ roughness: 0.95, ...maps });
    m.userData.metres = true;
    bare.set(key, yard ? outside(m) : m);
  }
  return bare.get(key);
}

const KEEP = 14; // xotirada turadigan naqshlar soni
const sets = new Map();
const cache = new Map();
const look = (id, tone, grout) => {
  if (id === 'gulqogoz') return { size: [0.53, 0.53], tint: true, rough: 0.85, bump: 0.5 };
  const { tones, ...def } = TILES[id];
  return { ...def, ...tones[toneOf(id, tone)], ...(GROUTS[grout]?.color ? { grout: GROUTS[grout].color } : {}) };
};

/** Kafel materiali. tint - bo'yaladigan naqshga (gulqog'oz, mayda koshin) xona rangi. */
export function tileMat(id, { tone = '', grout = 'mos', surface = 'asl', tint = '#ffffff' } = {}) {
  const def = look(id, tone, grout);
  const rough = SURFACES[surface].rough ?? def.rough ?? 0.25;
  if (id === 'koshin') return mat(tint, { map: 'koshin', rough: SURFACES[surface].rough ?? 0.45 });
  const set = [id, TILES[id] ? toneOf(id, tone) : '', grout].join('|');
  const key = `${set}|${rough}|${def.tint ? tint : ''}`;
  let maps = sets.get(set);
  if (!maps) {
    const { color, height } = paint(id, def, PHONE ? 768 : 1024);
    maps = { map: texture(color, def.size, true), normalMap: texture(relief(height, def.bump ?? 1.2), def.size) };
  }
  // Oxirgi ishlatilgani ro'yxat oxiriga o'tadi, eskisi xotiradan chiqadi.
  sets.delete(set);
  sets.set(set, maps);
  if (sets.size > KEEP) {
    const [old, gone] = sets.entries().next().value;
    sets.delete(old);
    Object.values(gone).forEach((t) => t.dispose());
    for (const k of [...cache.keys()]) if (k.startsWith(`${old}|`)) cache.delete(k);
  }
  if (!cache.has(key)) {
    const m = new MeshStandardMaterial({ color: def.tint ? tint : '#ffffff', roughness: rough, ...maps });
    m.userData.metres = true;
    cache.set(key, m);
  }
  return cache.get(key);
}

const icons = new Map();
/** Devor ashyosining kichik rasmi. */
export function wallIcon(kind) {
  if (!icons.has(kind)) {
    // Pishiq g'isht suratdan olingan, belgisi uchun shunga o'xshashi chiziladi
    const def = WALLS[kind].photo ? { ...blockLook('yarimtalik'), tile: [0.26, 0.075], size: [1.04, 1.05], grout: '#b5ada1' } : blockLook(kind);
    const { color } = paint(kind, def, 400);
    const out = canvas(200, 150);
    const s = Math.min(1, 1 / def.size[0]); // hammasi bir xil masshtabda: 1 metr en
    out.getContext('2d').drawImage(color, 0, 0, color.width * s, color.width * s * 0.75, 0, 0, 200, 150);
    icons.set(kind, out.toDataURL('image/webp', 0.8));
  }
  return icons.get(kind);
}
/** Tanlash tugmasi uchun kichik rasm. */
export function tileIcon(id, tone = '') {
  if (id === 'koshin') return 'assets/textures/koshin.webp';
  const key = `${id}|${toneOf(id, tone)}`;
  if (!icons.has(key)) {
    const { color } = paint(id, look(id, tone), 400);
    const out = canvas(200, 150);
    const s = Math.min(1, color.height / (color.width * 0.75));
    out.getContext('2d').drawImage(color, 0, 0, color.width * s, color.width * s * 0.75, 0, 0, 200, 150);
    icons.set(key, out.toDataURL('image/webp', 0.8));
  }
  return icons.get(key);
}
