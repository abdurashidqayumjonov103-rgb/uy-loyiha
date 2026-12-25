// Zamonaviy mebel: velyur va oltin rang, bukle, reykali TV zona, marmar, kupe shkaf va hokazo.
// Yordamchi shakllar models.js dan keladi, shuning uchun bu fayl faqat buyumlar tasviri.
import {
  CylinderGeometry, SphereGeometry, TorusGeometry, PlaneGeometry, Group, Shape,
} from '../vendor/three.js';
import { tap, mat, wood, cloth, mirror, ceramic, glass, random } from './materials.js';

const gold = () => mat('#c79f58', { rough: 0.27, metal: 1 });
const black = () => mat('#1b1c1e', { rough: 0.42, metal: 0.5 });
const velvet = (c) => mat(c, { map: 'baxmal' });
const boucle = (c) => mat(c, { map: 'paxmoq' });
const led = () => mat('#ffe6bd', { glow: 1.5 });
const marble = (c = '#dedbd4') => mat(c, { map: 'marmar', rough: 0.22, grain: false });
const tex = () => mat('#050608', { rough: 0.06 });

/** Tugmali (karetka) qoplama: romb naqshli bo'rtma. Old tomoni +z, pasti y = 0. */
function tufted(w, h, depth, cols, rows) {
  const g = new PlaneGeometry(w, h, cols * 8, rows * 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) / w + 0.5) * cols;
    const v = (p.getY(i) / h + 0.5) * rows;
    const a = Math.abs(Math.sin((Math.PI * (u + v)) / 2));
    const b = Math.abs(Math.sin((Math.PI * (u - v)) / 2));
    p.setZ(i, depth * (a * b) ** 0.4);
  }
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  return g;
}

/** Yoy shaklidagi bo'lak: ochiq tomoni +z ga qaraydi. */
function arc(R, r, half) {
  const s = new Shape();
  const mid = (R + r * Math.cos(half)) / 2;
  s.absarc(0, -mid, R, Math.PI / 2 - half, Math.PI / 2 + half, false);
  s.absarc(0, -mid, r, Math.PI / 2 + half, Math.PI / 2 - half, true);
  s.closePath();
  return s;
}

/** tools: models.js dagi umumiy shakllar. */
export function trend({ kit, pillow, cabinet, prism, rounded, oval, tv, lampShade, books, shade, faucet, duvet }) {
  const part = (k, x, y, z, turn = 0) => {
    const g = kit(new Group());
    g.group.position.set(x, y, z);
    g.group.rotation.y = turn;
    k.group.add(g.group);
    return g;
  };
  /** Neoklassik eshikcha: ramkali fasad va tilla tutqich. */
  const front = (k, w, h, x, y, z, m, side = 0, handle = gold()) => {
    k.slab(w - 0.005, h - 0.005, 0.018, x, y, z, m, 0.003);
    const b = Math.min(0.05, w * 0.16, h * 0.2);
    for (const s of [-1, 1]) {
      k.slab(b, h - 0.02, 0.012, x + s * (w / 2 - b / 2 - 0.008), y + 0.008, z + 0.013, m, 0.004);
      k.slab(w - 0.02, b, 0.012, x, s < 0 ? y + 0.008 : y + h - b - 0.012, z + 0.013, m, 0.004);
    }
    if (side) k.slab(0.012, 0.13, 0.022, x + side * (w / 2 - 0.035), y + h / 2 - 0.065, z + 0.03, handle, 0.005);
    else k.slab(Math.min(0.16, w * 0.4), 0.012, 0.022, x, y + h / 2, z + 0.03, handle, 0.005);
  };
  /** Vertikal reykalar (MDF panel). */
  const slats = (k, w, h, x, y, z, c, step = 0.045) => {
    k.box(w, h, 0.012, x, y, z, mat('#191715', { rough: 0.9 }));
    const n = Math.round(w / step);
    for (let i = 0; i < n; i++) k.box(step * 0.58, h, 0.022, x - w / 2 + step * (i + 0.5), y, z + 0.016, wood(c));
  };
  /** Velyur stul, tilla oyoqli. */
  const velvetChair = (k, x, z, turn, c) => {
    const g = part(k, x, 0, z, turn);
    const m = velvet(c);
    g.soft(0.46, 0.1, 0.46, 0, 0.4, 0.02, m, 0.045);
    prism(g, arc(0.27, 0.215, 1.35), 0.42, 0, 0.44, -0.09, m, 0.022);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.cyl(0.008, 0.41, sx * 0.17, 0, 0.02 + sz * 0.17, gold(), 0.014);
  };
  const channelSofa = (k, w, d, c) => {
    const m = velvet(c);
    const legs = gold();
    k.soft(w - 0.06, 0.2, d - 0.06, 0, 0.15, 0.01, m, 0.05);
    const seats = w > 1.6 ? 3 : 1;
    const inner = w - 0.4;
    for (let i = 0; i < seats; i++) k.soft(inner / seats - 0.006, 0.16, d - 0.28, ((i + 0.5) / seats - 0.5) * inner, 0.31, 0.1, m, 0.055);
    // Suyanchig'i vertikal bo'laklardan tikilgan
    const n = Math.round(w / 0.135);
    for (let i = 0; i < n; i++) k.soft(w / n - 0.002, 0.68, 0.17, ((i + 0.5) / n - 0.5) * w, 0.16, -d / 2 + 0.1, m, 0.06);
    for (const s of [-1, 1]) {
      k.soft(0.18, 0.46, d - 0.04, s * (w / 2 - 0.09), 0.15, 0.01, m, 0.08);
      for (const z of [-1, 1]) k.cyl(0.011, 0.16, s * (w / 2 - 0.14), 0, z * (d / 2 - 0.12), legs, 0.022);
      if (seats > 1) k.add(pillow(0.44, 0.15, 0.44, s + 4), velvet(shade(c, 1.35)), s * (inner / 2 - 0.24), 0.66, -d / 2 + 0.34, Math.PI / 2 - 0.35, 0, s * 0.12);
    }
    k.slab(w - 0.12, 0.018, d - 0.14, 0, 0.135, 0, legs, 0.004);
  };

  return {
    // ---------- Mehmonxona ----------
    chesterfild: (k) => k.scan('chesterfild'),
    klassikKreslo: (k) => k.scan('klassikKreslo'),
    loungeKreslo: (k) => k.scan('loungeKreslo'),
    puf: (k) => k.scan('puf'),
    marmarStol(k) {
      k.scan('marmarStol');
      k.scan('vaza', 0.1, 0.38, 0, 0, { scale: 0.7 });
    },
    dizaynStol: (k) => k.scan('dizaynStol'),
    katakJavon(k) {
      k.scan('katakJavon');
      k.scan('kaktus', -0.33, 1.6, 0, 1, { scale: 0.9 });
      k.scan('vaza', 0.3, 1.6, 0, 0, { scale: 0.8 });
    },
    velyurDivan: (k, c, t) => channelSofa(k, t.w, t.d, c),
    velyurKreslo: (k, c, t) => channelSofa(k, t.w, t.d, c),
    bukleDivan(k, c) {
      const m = boucle(c);
      const dz = 0.03;
      prism(k, arc(1.86, 0.98, 0.72), 0.3, 0, 0.05, dz, m, 0.09);
      prism(k, arc(1.8, 0.95, 0.7), 0.17, 0, 0.32, dz + 0.05, m, 0.075);
      prism(k, arc(1.9, 1.62, 0.73), 0.72, 0, 0.06, -0.13, m, 0.11);
      for (const s of [-1, 1]) k.add(new SphereGeometry(0.17, 32, 20), m, s * 0.72, 0.62, 0.02);
    },
    modulDivan(k, c, t) {
      const m = cloth(c);
      const seat = (x, z, w, d) => {
        k.soft(w - 0.008, 0.22, d - 0.008, x, 0.05, z, m, 0.04);
        k.soft(w - 0.012, 0.2, d - 0.012, x, 0.25, z, m, 0.075);
      };
      const D = 1;
      const n = 3;
      const back = -t.d / 2 + D / 2;
      for (let i = 0; i < n; i++) seat(-t.w / 2 + (i + 0.5) * (t.w / n), back, t.w / n, D);
      seat(t.w / 2 - t.w / n / 2, D / 2, t.w / n, t.d - D);
      for (let i = 0; i < n; i++) k.soft(t.w / n - 0.01, 0.5, 0.24, -t.w / 2 + (i + 0.5) * (t.w / n), 0.28, -t.d / 2 + 0.13, m, 0.1);
      k.soft(0.24, 0.42, D - 0.1, -t.w / 2 + 0.13, 0.2, back, m, 0.1);
      k.soft(0.24, 0.5, t.d - 0.35, t.w / 2 - 0.13, 0.28, 0.12, m, 0.1);
      for (const [x, z, tone, s] of [[-1, 0.42, 0.62, 1], [-0.55, 0.4, 1.12, 2], [0.7, 0.42, 0.62, 3]]) k.add(pillow(0.5, 0.16, 0.5, s), cloth(shade(c, tone)), x, 0.7, -t.d / 2 + z, Math.PI / 2 - 0.4, 0, s * 0.05);
    },
    tvReyka(k, c, t) {
      const back = -t.d / 2;
      slats(k, 0.72, t.h, -t.w / 2 + 0.36, 0, back + 0.01, c);
      slats(k, 0.72, t.h, t.w / 2 - 0.36, 0, back + 0.01, c);
      const w = t.w - 1.44;
      k.slab(w, t.h, 0.03, 0, 0, back + 0.018, marble('#c9c4ba'), 0.003);
      for (const s of [-1, 1]) k.box(0.012, t.h, 0.012, s * (w / 2 + 0.004), 0, back + 0.036, led());
      tv(k, 1.45, 0.83, 0.95, back + 0.07);
      const g = part(k, 0, 0, 0.02);
      cabinet(g, t.w - 0.3, 0.32, t.d - 0.05, 4, wood(shade(c, 0.8)), 0.24, 0, { handle: null });
      k.box(t.w - 0.4, 0.008, 0.012, 0, 0.226, t.d / 2 - 0.05, led());
      k.scan('uzunVaza', -t.w / 2 + 0.4, 0.56, 0.02);
      books(k, t.w / 2 - 0.75, t.w / 2 - 0.33, 0.56, 0.02, 12);
    },
    vitrina(k, c, t) {
      const m = mat(c, { rough: 0.35 });
      cabinet(k, t.w, 0.55, t.d - 0.03, 2, m, 0.08, -0.01, { handle: null });
      for (const s of [-1, 1]) front(k, t.w / 2 - 0.01, 0.52, s * (t.w / 4), 0.095, t.d / 2 - 0.005, m, -s);
      k.legs(t.w, t.d, 0.08, gold(), 0.018, 0.012);
      const [y0, h] = [0.63, t.h - 0.63];
      k.slab(t.w, 0.03, t.d - 0.02, 0, t.h - 0.03, 0, m);
      k.box(t.w - 0.03, h, 0.01, 0, y0, -t.d / 2 + 0.012, mat('#cfc7b8', { rough: 0.5 }));
      for (const s of [-1, 1]) {
        k.box(0.006, h, t.d - 0.05, s * (t.w / 2 - 0.006), y0, 0, glass());
        k.box(t.w / 2 - 0.03, h - 0.04, 0.006, s * t.w / 4, y0, t.d / 2 - 0.02, glass());
        for (const z of [-1, 1]) k.box(0.014, h, 0.014, s * (t.w / 2 - 0.007), y0, z * (t.d / 2 - 0.018), gold());
        k.box(0.012, 0.2, 0.02, s * 0.03, y0 + h / 2, t.d / 2 - 0.006, gold());
      }
      k.box(t.w - 0.04, 0.008, 0.02, 0, t.h - 0.04, t.d / 2 - 0.05, led());
      // Chinni idishlar: likopcha, piyola va choynak
      const china = [ceramic('#f6f3ea'), ceramic('#1f4b94')];
      for (let r = 0; r < 4; r++) {
        const y = y0 + 0.01 + (r * (h - 0.06)) / 4;
        if (r) k.box(t.w - 0.04, 0.012, t.d - 0.07, 0, y - 0.012, 0, m);
        for (let i = 0; i < 4; i++) {
          const x = ((i + 0.5) / 4 - 0.5) * (t.w - 0.12);
          const cc = china[(i + r) % 2];
          if ((i + r) % 3 === 0) k.lathe([[0, 0], [0.035, 0], [0.065, 0.045], [0.06, 0.09], [0.03, 0.115], [0.012, 0.135], [0, 0.14]], x, y, 0.02, cc);
          else if ((i + r) % 3 === 1) k.add(new CylinderGeometry(0.1, 0.07, 0.012, 40), cc, x, y + 0.1, -t.d / 2 + 0.07, Math.PI / 2 - 0.2);
          else for (let q = 0; q < 3; q++) k.lathe([[0.018, 0], [0.042, 0.035], [0.045, 0.035], [0.022, 0], [0, 0]], x, y + q * 0.016, 0.03, cc);
        }
      }
    },

    // ---------- Yotoqxona ----------
    karetkaKravat(k, c, t) {
      const m = velvet(c);
      const [w, d] = [t.w - 0.2, t.d - 0.1];
      const linen = cloth('#f1eee7');
      // Baland karetka bosh tomoni, tilla hoshiya bilan
      k.slab(t.w, t.h, 0.07, 0, 0, -t.d / 2 + 0.035, m, 0.03);
      k.add(tufted(t.w - 0.16, t.h - 0.45, 0.055, 12, 6), m, 0, 0.38, -t.d / 2 + 0.07);
      for (const s of [-1, 1]) k.slab(0.02, t.h - 0.02, 0.09, s * (t.w / 2 - 0.045), 0, -t.d / 2 + 0.05, gold(), 0.006);
      k.slab(t.w - 0.07, 0.02, 0.09, 0, t.h - 0.045, -t.d / 2 + 0.05, gold(), 0.006);
      k.soft(w + 0.06, 0.32, d, 0, 0.05, 0.06, m, 0.05);
      k.slab(w + 0.02, 0.05, d - 0.05, 0, 0, 0.06, gold(), 0.006);
      k.soft(w - 0.04, 0.24, d - 0.12, 0, 0.32, 0.05, linen, 0.08);
      k.add(duvet(w + 0.02, d * 0.72, 0.1, 0.2), cloth('#e7e1d6'), 0, 0.58, d * 0.14 + 0.05);
      k.soft(w + 0.06, 0.035, 0.55, 0, 0.605, t.d / 2 - 0.55, velvet(c), 0.016);
      for (const s of [-1, 1]) {
        k.add(pillow(0.74, 0.22, 0.5, s + 3), linen, s * 0.42, 0.7, -t.d / 2 + 0.38, 0.5);
        k.add(pillow(0.52, 0.18, 0.46, s + 6), m, s * 0.38, 0.77, -t.d / 2 + 0.58, 0.85);
      }
      k.add(pillow(0.5, 0.15, 0.28, 11), mat('#c7a86a', { map: 'baxmal' }), 0, 0.74, -t.d / 2 + 0.78, 0.9);
    },
    bukleKravat(k, c, t) {
      const m = boucle(c);
      const linen = cloth('#efece4');
      const w = t.w - 0.2;
      prism(k, rounded(t.w, t.d, 0.24), 0.26, 0, 0.05, 0, m, 0.07);
      for (const s of [-1, 0, 1]) k.soft(t.w / 3 - 0.004, t.h - 0.06, 0.2, (s * t.w) / 3, 0.05, -t.d / 2 + 0.11, m, 0.095);
      k.soft(w - 0.08, 0.2, t.d - 0.34, 0, 0.28, 0.08, linen, 0.07);
      k.add(duvet(w - 0.08, t.d * 0.66, 0.09, 0.07), cloth('#d9d2c5'), 0, 0.5, t.d * 0.15);
      for (const s of [-1, 1]) {
        k.add(pillow(0.7, 0.2, 0.46, s + 3), linen, s * 0.4, 0.6, -t.d / 2 + 0.46, 0.45);
        k.add(pillow(0.46, 0.16, 0.42, s + 8), cloth('#8b7d6a'), s * 0.36, 0.66, -t.d / 2 + 0.66, 0.8);
      }
    },
    kupeShkaf(k, c, t) {
      const m = wood(c);
      cabinet(k, t.w, t.h, t.d - 0.05, 1, m, 0, -0.025, { handle: null });
      const n = 3;
      const w = t.w / n + 0.01;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * (t.w - 0.02);
        const z = t.d / 2 - (i === 1 ? 0.008 : 0.024);
        k.box(w - 0.03, t.h - 0.08, 0.008, x, 0.04, z, i === 1 ? mirror() : m);
        for (const s of [-1, 1]) k.box(0.022, t.h - 0.05, 0.022, x + s * (w / 2 - 0.013), 0.025, z, black());
        for (const y of [0.025, t.h - 0.047]) k.box(w, 0.022, 0.022, x, y, z, black());
      }
    },
    neoKomod(k, c, t) {
      const m = mat(c, { rough: 0.36 });
      k.slab(t.w - 0.03, t.h - 0.14, t.d - 0.05, 0, 0.12, -0.01, m, 0.006);
      k.slab(t.w, 0.025, t.d, 0, t.h - 0.03, 0, marble(), 0.006);
      k.legs(t.w, t.d - 0.03, 0.13, gold(), 0.02, 0.011);
      for (let r = 0; r < 3; r++) for (const s of [-1, 1]) front(k, t.w / 2 - 0.025, 0.215, s * (t.w / 4 - 0.005), 0.135 + r * 0.222, t.d / 2 - 0.035, m);
      k.scan('vaza', -0.38, t.h, 0, 0, { scale: 0.9 });
    },
    ledTryumo(k, c, t) {
      const m = mat(c, { rough: 0.36 });
      const z = -t.d / 2 + 0.22;
      k.slab(t.w, 0.03, 0.42, 0, 0.74, z, m);
      for (const s of [-1, 1]) {
        k.slab(0.36, 0.17, 0.39, s * (t.w / 2 - 0.19), 0.57, z, m);
        front(k, 0.35, 0.16, s * (t.w / 2 - 0.19), 0.575, z + 0.2, m);
      }
      for (const x of [-1, 1]) for (const q of [-1, 1]) k.cyl(0.009, 0.57, x * (t.w / 2 - 0.05), 0, z + q * 0.17, gold(), 0.013);
      const y = 1.24;
      const disc = (r, h, zz, mm) => k.add(new CylinderGeometry(r, r, h, 72), mm, 0, y, zz, Math.PI / 2);
      disc(0.4, 0.02, -t.d / 2 + 0.015, gold());
      disc(0.39, 0.016, -t.d / 2 + 0.022, led());
      disc(0.355, 0.016, -t.d / 2 + 0.028, mirror());
      k.scan('vaza', -0.42, 0.77, z, 0, { scale: 0.6 });
      const v = velvet('#c9a7a0');
      k.cyl(0.19, 0.4, 0, 0.05, t.d / 2 - 0.2, v);
      k.cyl(0.195, 0.025, 0, 0.03, t.d / 2 - 0.2, gold());
    },
    beshik(k, c, t) {
      const m = mat(c, { rough: 0.45 });
      for (const s of [-1, 1]) {
        for (const x of [-1, 1]) k.slab(0.045, 0.92, 0.045, x * (t.w / 2 - 0.025), 0, s * (t.d / 2 - 0.025), m, 0.01);
        for (const y of [0.24, 0.86]) k.slab(t.w - 0.08, 0.04, 0.025, 0, y, s * (t.d / 2 - 0.025), m, 0.008);
        for (let i = 0; i < 15; i++) k.cyl(0.008, 0.6, ((i + 0.5) / 15 - 0.5) * (t.w - 0.1), 0.27, s * (t.d / 2 - 0.025), m);
        k.slab(0.02, 0.62, t.d - 0.08, s * (t.w / 2 - 0.025), 0.26, 0, m);
      }
      k.soft(t.w - 0.09, 0.12, t.d - 0.09, 0, 0.36, 0, cloth('#f3efe7'), 0.04);
      k.add(pillow(0.34, 0.08, 0.46, 2), cloth('#ffffff'), -t.w / 2 + 0.26, 0.52, 0);
      k.soft(0.62, 0.05, t.d - 0.1, 0.2, 0.46, 0, cloth('#a9c4c6'), 0.024);
    },

    // ---------- Oshxona ----------
    neoGarnitur(k, c, t) {
      const m = mat(c, { rough: 0.35 });
      const n = 5;
      const w = t.w / n;
      const face = t.d / 2 - 0.045;
      k.box(t.w - 0.02, 0.1, 0.5, 0, 0, -0.04, m);
      k.slab(t.w, 0.77, 0.54, 0, 0.1, -0.03, m, 0.003);
      k.slab(t.w + 0.01, 0.035, t.d, 0, 0.87, 0, marble(), 0.005);
      k.box(t.w, 0.6, 0.012, 0, 0.905, -t.d / 2 + 0.008, marble('#e6e3dc'));
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * w - t.w / 2;
        if (i === 1) {
          k.slab(w - 0.02, 0.58, 0.02, x, 0.2, face, mat('#0c0d0e', { rough: 0.12 }), 0.004);
          k.slab(w * 0.8, 0.014, 0.03, x, 0.66, face + 0.03, gold(), 0.006);
        } else if (i === 2) for (let r = 0; r < 3; r++) front(k, w, 0.25, x, 0.105 + r * 0.253, face, m);
        else front(k, w, 0.76, x, 0.105, face, m, i % 2 ? -1 : 1);
      }
      const hob = -t.w / 2 + 1.5 * w;
      k.slab(0.56, 0.008, 0.48, hob, 0.905, 0, mat('#08090a', { rough: 0.05 }));
      const up = part(k, 0, 1.5, -t.d / 2 + 0.17);
      const top = t.h - 1.56;
      up.slab(t.w, top, 0.32, 0, 0, 0, m, 0.003);
      for (let i = 0; i < n; i++) if (i !== 1) front(up, w, top - 0.01, (i + 0.5) * w - t.w / 2, 0.005, 0.17, m, i % 2 ? -1 : 1);
      // Gulli karniz va kamin uslubidagi mo'ri
      up.slab(t.w + 0.05, 0.06, 0.38, 0, top, 0.02, m, 0.02);
      up.slab(w + 0.06, top + 0.02, 0.4, hob, -0.02, 0.04, m, 0.01);
      up.slab(w + 0.1, 0.05, 0.45, hob, -0.04, 0.05, gold(), 0.012);
      k.box(t.w - 0.1, 0.008, 0.02, 0, 1.488, -t.d / 2 + 0.28, led());
      const sink = t.w / 2 - 1.5 * w;
      prism(k, rounded(0.5, 0.38, 0.05), 0.003, sink, 0.905, 0.03, mat('#e9e7e0', { rough: 0.1 }));
      prism(k, rounded(0.44, 0.32, 0.05), 0.003, sink, 0.907, 0.03, mat('#b9b6ae', { rough: 0.25 }));
      faucet(k, sink, 0.905, -0.2, 0.17, 0.24);
      k.scan('kaktus', t.w / 2 - 0.25, 0.905, -0.12, 0, { scale: 0.8 });
    },
    mattGarnitur(k, c, t) {
      const m = mat(c, { rough: 0.6 });
      const oak = wood('#9a7750');
      const tall = 0.62;
      const run = t.w - tall;
      const left = -t.w / 2 + run / 2;
      const right = t.w / 2 - tall / 2;
      // Baland penal: ichida duxovka va mikroto'lqinli pech
      cabinet(k, tall, t.h, t.d - 0.04, 1, m, 0, -0.02, { handle: null });
      const shell = k.group.children.map((o) => o);
      shell.forEach((o) => { o.position.x += right; });
      for (const [y, h] of [[0.82, 0.58], [1.44, 0.4]]) {
        k.slab(tall - 0.04, h, 0.02, right, y, t.d / 2 - 0.01, mat('#0b0c0d', { rough: 0.1 }), 0.004);
        k.slab(tall - 0.16, 0.012, 0.028, right, y + h - 0.07, t.d / 2 + 0.012, black(), 0.005);
      }
      const low = part(k, left, 0, 0);
      cabinet(low, run, 0.74, 0.56, 4, m, 0.1, -0.03, { handle: null });
      low.box(run, 0.022, 0.5, 0, 0.842, -0.03, mat('#0d0d0e', { rough: 0.8 })); // tutqichsiz: ariqcha
      low.slab(run + 0.004, 0.02, t.d, 0, 0.865, 0, marble('#5a5855'), 0.003);
      low.box(run, 0.62, 0.012, 0, 0.885, -t.d / 2 + 0.008, marble('#5a5855'));
      low.slab(0.58, 0.006, 0.48, -run / 4, 0.885, 0, mat('#050506', { rough: 0.05 }));
      prism(low, rounded(0.52, 0.36, 0.03), 0.003, run / 4, 0.885, 0.03, black());
      faucet(low, run / 4, 0.885, -0.2, 0.17, 0.26);
      const up = part(k, left, 0, -t.d / 2 + 0.17);
      cabinet(up, run, t.h - 1.52, 0.32, 4, oak, 1.52, 0, { handle: null });
      up.box(run - 0.04, 0.008, 0.02, 0, 1.51, 0.12, led());
      k.scan('uzunVaza', left - run / 2 + 0.2, 0.885, -0.12, 0, { scale: 0.8 });
    },
    marmarOrol(k, c, t) {
      const m = marble(c);
      k.slab(t.w, 0.05, 0.9, 0, 0.87, -t.d / 2 + 0.45, m, 0.004);
      for (const s of [-1, 1]) k.slab(0.05, 0.87, 0.9, s * (t.w / 2 - 0.025), 0, -t.d / 2 + 0.45, m, 0.004);
      const g = part(k, 0, 0, -t.d / 2 + 0.3);
      cabinet(g, t.w - 0.11, 0.86, 0.54, 4, mat('#33363a', { rough: 0.55 }), 0, 0, { handle: null });
      k.box(t.w - 0.12, 0.008, 0.012, 0, 0.855, -t.d / 2 + 0.62, led());
      for (const x of [-0.62, 0, 0.62]) {
        const q = part(k, x, 0, t.d / 2 - 0.27, Math.PI);
        const v = velvet('#7a6a5c');
        q.cyl(0.19, 0.015, 0, 0, 0, gold());
        q.cyl(0.02, 0.6, 0, 0.01, 0, gold());
        q.soft(0.4, 0.09, 0.4, 0, 0.6, 0, v, 0.04);
        prism(q, arc(0.225, 0.18, 1.3), 0.26, 0, 0.64, -0.07, v, 0.018);
      }
      k.scan('vaza', 0.6, 0.92, -t.d / 2 + 0.35);
    },
    marmarOvqat(k, c, t) {
      const d = 0.95;
      const w = t.w - 0.1;
      prism(k, rounded(w, d, 0.42), 0.035, 0, 0.73, 0, marble(), 0.012);
      for (const s of [-1, 1]) {
        prism(k, oval(0.2, 0.26), 0.02, s * w * 0.24, 0, 0, gold());
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          k.cyl(0.012, 0.72, s * w * 0.24 + Math.cos(a) * 0.13, 0.01, Math.sin(a) * 0.17, gold());
        }
      }
      for (const x of [-1, 0, 1]) for (const s of [-1, 1]) velvetChair(k, x * 0.58, s * 0.72, s < 0 ? 0 : Math.PI, c);
      k.scan('vaza', 0, 0.765, 0, 0, { scale: 0.9 });
    },
    ikkiMuzlatgich(k, c, t) {
      const m = mat(c, { rough: 0.3, metal: 0.8 });
      const f = t.d / 2 - 0.05;
      k.slab(t.w, t.h, t.d - 0.1, 0, 0, -0.03, mat('#3b3d40', { rough: 0.5 }));
      for (const s of [-1, 1]) {
        k.slab(t.w / 2 - 0.004, t.h - 0.05, 0.055, (s * t.w) / 4, 0.03, f, m, 0.008);
        k.slab(0.018, 0.75, 0.03, s * 0.035, 0.65, f + 0.04, black(), 0.006);
      }
      k.slab(0.24, 0.36, 0.006, -t.w / 4, 1.0, f + 0.028, tex(), 0.003);
      k.slab(0.2, 0.18, 0.006, -t.w / 4, 1.02, f + 0.031, mat('#2a2c2f', { rough: 0.5 }), 0.003);
    },

    // ---------- Hammom ----------
    erkinVanna(k, c, t) {
      const m = mat(c, { rough: 0.12, double: true });
      const tub = k.lathe([[0, 0], [0.27, 0], [0.31, 0.06], [0.345, 0.3], [0.375, 0.56], [0.37, 0.58], [0.345, 0.57], [0.31, 0.32], [0.26, 0.16], [0, 0.14]], 0, 0, 0, m);
      tub.scale.set(t.w / 0.75, 1, t.d / 0.75);
      const water = k.cyl(0.315, 0.004, 0, 0.4, 0, mat('#b9d3d6', { rough: 0.02 }));
      water.scale.set(t.w / 0.75, 1, t.d / 0.75);
      k.cyl(0.013, 0.88, t.w / 2 - 0.12, 0, -t.d / 2 + 0.03, tap());
      const spout = part(k, t.w / 2 - 0.12, 0.88, -t.d / 2 + 0.03);
      spout.box(0.02, 0.02, 0.2, 0, -0.01, 0.09, tap());
    },
    osmaUnitaz(k, c, t) {
      const m = ceramic(c);
      const back = -t.d / 2;
      k.slab(0.56, 1.1, 0.14, 0, 0, back + 0.07, marble('#cfcac0'), 0.004);
      k.slab(0.24, 0.16, 0.008, 0, 0.86, back + 0.144, tap(), 0.004);
      const bowl = k.lathe([[0, 0], [0.09, 0.01], [0.15, 0.1], [0.178, 0.23], [0.17, 0.25], [0, 0.25]], 0, 0.16, back + 0.42, m);
      bowl.scale.z = 1.3;
      k.soft(0.34, 0.24, 0.24, 0, 0.16, back + 0.25, m, 0.06);
      prism(k, oval(0.182, 0.24), 0.03, 0, 0.412, back + 0.41, m, 0.012);
    },
    osmaRakovina(k, c, t) {
      const z = -0.01;
      cabinet(k, t.w, 0.42, t.d - 0.04, 2, wood(c), 0.4, z, { handle: null });
      k.slab(t.w + 0.01, 0.03, t.d, 0, 0.82, 0, marble(), 0.004);
      const bowl = k.lathe([[0, 0], [0.13, 0], [0.19, 0.06], [0.205, 0.12], [0.195, 0.12], [0.17, 0.06], [0.1, 0.025], [0, 0.02]], 0, 0.85, 0.02, mat('#ffffff', { rough: 0.08, double: true }));
      bowl.scale.z = 0.8;
      faucet(k, 0, 0.85, -0.185, 0.14, 0.24);
      k.box(t.w - 0.1, 0.006, 0.012, 0, 0.392, t.d / 2 - 0.08, led());
      const face = -t.d / 2;
      prism(k, rounded(t.w - 0.1, 0.012, 0.005), 0.78, 0, 1.1, face + 0.01, led());
      k.box(t.w - 0.125, 0.755, 0.006, 0, 1.1125, face + 0.021, mirror());
    },

    // ---------- Bezak va devor ----------
    klassikLyustra: (k) => k.scan('klassikLyustra'),
    halqaLyustra(k, c, t) {
      const m = mat(c, { rough: 0.3, metal: 0.95 });
      k.cyl(0.11, 0.03, 0, t.h - 0.03, 0, m);
      for (const [r, y, tilt] of [[0.4, 0.12, 0.1], [0.28, 0.3, -0.14], [0.17, 0.46, 0.18]]) {
        const ring = part(k, 0, y, 0);
        ring.group.rotation.z = tilt;
        ring.add(new TorusGeometry(r, 0.016, 10, 72), m, 0, 0.012, 0, Math.PI / 2);
        ring.add(new TorusGeometry(r, 0.0145, 10, 72), led(), 0, -0.004, 0, Math.PI / 2);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + r * 5;
          k.cyl(0.0014, t.h - 0.05 - y, Math.cos(a) * r, y + Math.cos(a) * r * tilt, Math.sin(a) * r, m);
        }
      }
    },
    liniyaChiroq(k, c, t) {
      const m = mat(c, { rough: 0.4, metal: 0.6 });
      k.slab(0.5, 0.025, 0.06, 0, t.h - 0.025, 0, m);
      k.slab(t.w, 0.05, 0.035, 0, 0, 0, m, 0.006);
      k.box(t.w - 0.02, 0.006, 0.028, 0, -0.004, 0, led());
      for (const s of [-1, 1]) k.cyl(0.0014, t.h - 0.06, s * 0.23, 0.045, 0, m);
    },
    yoyTorsher(k, c, t) {
      const m = gold();
      const x0 = -t.w / 2 + 0.18;
      k.cyl(0.17, 0.05, x0, 0, 0, marble());
      const r = t.w / 2 - 0.2;
      k.cyl(0.012, t.h - r - 0.05, x0, 0.05, 0, m);
      k.add(new TorusGeometry(r, 0.012, 10, 48, Math.PI), m, x0 + r, t.h - r, 0);
      k.cyl(0.006, 0.12, x0 + 2 * r, t.h - r - 0.12, 0, m);
      lampShade(k, x0 + 2 * r, t.h - r - 0.36, 0, 0.19, c, 0.24);
    },
    oqGilam(k, c, t) {
      prism(k, rounded(t.w, t.d, 0.06), 0.026, 0, 0.002, 0, boucle(c), 0.01);
    },
    ledOyna(k, c, t) {
      const s = (d) => {
        const q = new Shape();
        const r = t.w / 2 - d;
        q.moveTo(-r, d).lineTo(r, d).lineTo(r, t.h - t.w / 2).absarc(0, t.h - t.w / 2, r, 0, Math.PI, false).lineTo(-r, d);
        return q;
      };
      const flat = (d, z, h, m) => {
        const p = prism(k, s(d), h, 0, 0, z, m);
        p.rotation.x = Math.PI / 2;
        return p;
      };
      flat(0, -t.d / 2 + 0.004, 0.02, mat(c, { rough: 0.3, metal: 0.95 }));
      flat(0.012, -t.d / 2 + 0.012, 0.018, led());
      flat(0.03, -t.d / 2 + 0.018, 0.018, mirror());
    },
    reykaPanel: (k, c, t) => slats(k, t.w, t.h, 0, 0, -t.d / 2 + 0.008, c),
    abstraktRasm(k, c, t) {
      const rnd = random(8);
      for (const s of [-1, 0, 1]) {
        const w = t.w / 3 - 0.04;
        const x = (s * t.w) / 3;
        k.slab(w, t.h, 0.022, x, 0, -0.008, gold(), 0.003);
        k.box(w - 0.02, t.h - 0.02, 0.004, x, 0.01, 0.005, mat('#ece6da', { map: 'suvoq', grain: false }));
        for (let i = 0; i < 4; i++) {
          const r = 0.05 + rnd() * 0.09;
          const tone = [c, '#c79f58', '#2f3a40', '#b9ab95'][i];
          const y = 0.16 + (i * (t.h - 0.3)) / 3.4;
          k.add(new CylinderGeometry(r, r, 0.004, 40), mat(tone, { map: 'boyoq', grain: false }), x + (rnd() - 0.5) * (w - 2 * r - 0.03), y, 0.008 + i * 0.001, Math.PI / 2);
        }
      }
    },

    // ---------- Hovli ----------
    tandir(k, c, t) {

      const brick = mat('#a87358', { map: 'gisht', yard: true, grain: false });
      k.box(t.w, 0.5, t.d, 0, 0, 0, brick);
      k.slab(t.w + 0.04, 0.04, t.d + 0.04, 0, 0.5, 0, mat('#b8afa0', { map: 'beton', yard: true }), 0.01);
      k.lathe([[0, 0.02], [0.36, 0], [0.43, 0.12], [0.42, 0.3], [0.33, 0.46], [0.235, 0.52], [0.225, 0.5], [0.3, 0.42], [0, 0.4]], 0, 0.54, 0, mat(c, { map: 'suvoq', yard: true, grain: false, double: true }));
      k.cyl(0.29, 0.006, 0, 0.945, 0, mat('#140d09', { rough: 1, yard: true }));
      k.box(0.3, 0.26, 0.02, 0, 0.06, t.d / 2, mat('#150f0b', { rough: 1, yard: true }));
      const bread = mat('#b8783a', { rough: 0.7, yard: true });
      for (const [x, q] of [[-0.42, 0.3], [0.4, 0.34], [0.43, 0.3]]) k.lathe([[0, 0.012], [0.05, 0.012], [0.08, 0.035], [0.115, 0.03], [0.12, 0], [0, 0]], x, q === 0.3 && x > 0 ? 0.575 : 0.54, q, bread);
    },
    belanchak(k, c, t) {
      const m = mat('#3a3d40', { rough: 0.45, metal: 0.7, yard: true });
      for (const s of [-1, 1]) {
        for (const q of [-1, 1]) {
          const leg = k.cyl(0.028, t.h, s * (t.w / 2 - 0.05), 0, q * t.d * 0.24, m);
          leg.rotation.x = -q * Math.atan2(t.d * 0.48, t.h);
        }
        k.box(0.05, 0.05, t.d - 0.05, s * (t.w / 2 - 0.05), 0.02, 0, m);
        for (const q of [-1, 1]) k.cyl(0.006, t.h - 0.62, s * (t.w / 2 - 0.25), 0.6, q * 0.22, m);
      }
      k.cyl(0.032, t.w, 0, t.h - 0.03, 0, m).rotation.z = Math.PI / 2;
      k.group.children.at(-1).position.y = t.h - 0.03;
      k.slab(t.w + 0.05, 0.03, 1.15, 0, t.h + 0.02, 0, mat(c, { map: 'mato', yard: true }), 0.012);
      const seat = wood('#8d6844', { yard: true });
      const w = t.w - 0.45;
      for (let i = 0; i < 6; i++) k.slab(w, 0.025, 0.075, 0, 0.46, -0.24 + i * 0.09, seat);
      for (let i = 0; i < 5; i++) k.slab(w, 0.075, 0.022, 0, 0.56 + i * 0.09, -0.29 - i * 0.018, seat);
      k.soft(w - 0.04, 0.09, 0.5, 0, 0.485, 0, mat(c, { map: 'mato', yard: true }), 0.04);
      for (const s of [-1, 1]) k.add(pillow(0.42, 0.14, 0.42, s + 5), mat('#efe9dc', { map: 'mato', yard: true }), s * (w / 2 - 0.26), 0.76, -0.17, Math.PI / 2 - 0.3);
    },
    rotang(k, c, t) {
      const weave = mat('#6b5846', { map: 'jun', yard: true });
      const pad = mat(c, { map: 'mato', yard: true });
      const seat = (x, z, w, turn) => {
        const g = part(k, x, 0, z, turn);
        const n = w > 1 ? 2 : 1;
        g.soft(w, 0.32, 0.72, 0, 0.04, 0, weave, 0.03);
        g.soft(w, 0.68, 0.1, 0, 0.04, -0.33, weave, 0.03);
        for (const s of [-1, 1]) g.soft(0.1, 0.54, 0.72, s * (w / 2 - 0.05), 0.04, 0, weave, 0.03);
        for (let i = 0; i < n; i++) {
          const q = ((i + 0.5) / n - 0.5) * (w - 0.22);
          g.soft((w - 0.22) / n - 0.01, 0.13, 0.58, q, 0.35, 0.05, pad, 0.05);
          g.add(pillow((w - 0.22) / n - 0.04, 0.17, 0.42, i + 2), pad, q, 0.66, -0.2, Math.PI / 2 - 0.25);
        }
      };
      seat(0, -t.d / 2 + 0.38, 1.45, 0);
      for (const s of [-1, 1]) seat(s * (t.w / 2 - 0.38), 0.4, 0.74, -s * (Math.PI / 2));
      k.soft(0.8, 0.34, 0.5, 0, 0, 0.35, weave, 0.03);
      k.slab(0.84, 0.012, 0.54, 0, 0.345, 0.35, mat('#1d2022', { rough: 0.05, yard: true }), 0.004);
    },
  };
}
