// Kafel va gulqog'oz naqshlari. Rasm brauzerning o'zida chiziladi: rang, choklar bo'rtig'i va yaltirashi.
import { MeshStandardMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace } from '../vendor/three.js';
import { random } from './materials.js';
import { TILES } from './catalog.js';

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const shade = (hex, v) => `rgb(${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * v)))).join()})`;

/** Naqshning rangi va balandligi. px - rasm eni, piksel. */
function paint(id, px) {
  const t = id === 'gulqogoz' ? { size: [0.53, 0.53] } : TILES[id];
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

  if (t.kind === 'metro') grid(0.2, 0.1, (x, y) => cell(x, y, 0.2, 0.1, shade(t.color, 0.94 + rnd() * 0.08)), 0.5);
  else if (t.kind === 'marmar') {
    grid(t.tile[0], t.tile[1], (x, y) => cell(x, y, ...t.tile, t.color, (X, Y, A, B) => {
      for (let i = 0; i < 14; i++) {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, k * 0.28);
        g.addColorStop(0, t.cloud);
        g.addColorStop(1, 'transparent');
        c.save();
        c.translate(X + rnd() * A, Y + rnd() * B);
        c.globalAlpha = 0.07;
        c.fillStyle = g;
        c.fillRect(-k, -k, 2 * k, 2 * k);
        c.restore();
      }
      veins(X, Y, A, B, t.vein, 13);
    }));
  } else if (t.kind === 'beton') {
    grid(0.6, 0.6, (x, y) => cell(x, y, 0.6, 0.6, shade(t.color, 0.95 + rnd() * 0.08), (X, Y, A, B) => {
      for (let i = 0; i < 260; i++) {
        c.globalAlpha = 0.035;
        c.fillStyle = rnd() > 0.5 ? '#fff' : '#000';
        c.beginPath();
        c.ellipse(X + rnd() * A, Y + rnd() * B, rnd() * k * 0.09, rnd() * k * 0.05, rnd() * 3, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }));
  } else if (t.kind === 'terrazzo') {
    grid(0.6, 0.6, (x, y) => cell(x, y, 0.6, 0.6, t.color, (X, Y, A, B) => specks(X, Y, A, B, ['#b9836a', '#8d9a94', '#d8b98a', '#5f6a70', '#f7f5ef', '#a9a49a'], 420, 0.011)));
  } else if (t.kind === 'mozaika') {
    grid(0.05, 0.05, (x, y) => cell(x, y, 0.05, 0.05, t.colors[Math.floor(rnd() * t.colors.length)]));
  } else if (t.kind === 'shaxmat') {
    grid(0.3, 0.3, (x, y, i, j) => cell(x, y, 0.3, 0.3, (i + j) % 2 ? '#26282b' : '#efede7', (X, Y, A, B) => veins(X, Y, A, B, (i + j) % 2 ? '#83868a' : '#b3aea5', 4)));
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
    grid(0.2, 0.2, (x, y) => cell(x, y, 0.2, 0.2, '#f3efe4', (X, Y, A, B) => {
      const [mx, my] = [X + A / 2, Y + B / 2];
      star(mx, my, A * 0.47, 0.7, '#1f4f98');
      star(mx, my, A * 0.39, 0.7, '#f3efe4');
      star(mx, my, A * 0.33, 0.6, '#1d8f9c', Math.PI / 8);
      star(mx, my, A * 0.2, 0.6, '#f3efe4');
      star(mx, my, A * 0.12, 0.6, '#1f4f98', Math.PI / 8);
      for (const [px, py] of [[X, Y], [X + A, Y], [X, Y + B], [X + A, Y + B]]) {
        star(px, py, A * 0.24, 0.72, '#1d8f9c');
        star(px, py, A * 0.16, 0.7, '#f3efe4');
        star(px, py, A * 0.09, 0.7, '#1f4f98');
      }
    }));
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

const sets = new Map();
const cache = new Map();
/** Kafel materiali. Bo'yaladigan naqshga xona rangi beriladi. */
export function tileMat(id, tint = '#ffffff') {
  const def = TILES[id] ?? { size: [0.53, 0.53], tint: true, rough: 0.85, bump: 0.5 };
  const key = `${id}|${def.tint ? tint : ''}`;
  if (cache.has(key)) return cache.get(key);
  if (!sets.has(id)) {
    const { color, height } = paint(id, 1024);
    const texture = (source, srgb) => {
      const t = new CanvasTexture(source);
      if (srgb) t.colorSpace = SRGBColorSpace;
      t.wrapS = RepeatWrapping;
      t.wrapT = RepeatWrapping;
      t.repeat.set(1 / def.size[0], 1 / def.size[1]);
      t.anisotropy = 8;
      return t;
    };
    sets.set(id, { map: texture(color, true), normalMap: texture(relief(height, def.bump ?? 1.2)) });
  }
  const m = new MeshStandardMaterial({ color: def.tint ? tint : '#ffffff', roughness: def.rough ?? 0.25, ...sets.get(id) });
  m.userData.metres = true;
  cache.set(key, m);
  return m;
}

const icons = new Map();
/** Tanlash tugmasi uchun kichik rasm. */
export function tileIcon(id) {
  if (!icons.has(id)) {
    if (id === 'koshin') icons.set(id, 'assets/textures/koshin.webp');
    else {
      const { color } = paint(id, 512);
      const out = canvas(200, 150);
      const s = Math.min(1, color.height / (color.width * 0.75));
      out.getContext('2d').drawImage(color, 0, 0, color.width * s, color.width * s * 0.75, 0, 0, 200, 150);
      icons.set(id, out.toDataURL('image/webp', 0.8));
    }
  }
  return icons.get(id);
}
