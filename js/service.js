// Qozonxona, kirxona, bolalar va sport xonasi jihozlari.
import { TorusGeometry, Path, BufferGeometry, Float32BufferAttribute } from '../vendor/three.js';
import { mat, wood, cloth, chrome, ceramic, random } from './materials.js';

const plastic = (c) => mat(c, { rough: 0.35 });
const steel = () => mat('#aeb3b6', { rough: 0.3, metal: 0.9 });
const copper = () => mat('#a8623c', { rough: 0.3, metal: 0.9 });
const dark = () => mat('#1f2123', { rough: 0.55 });

export function serviceModels({ cabinet, prism, rounded, faucet, pillow, duvet, shade }) {
  const bar = (k, length, x, y, z, m, r = 0.011, axis = 'x') => {
    const b = k.cyl(r, length, x, y - length / 2, z, m);
    if (axis === 'x') b.rotation.z = Math.PI / 2;
    if (axis === 'z') b.rotation.x = Math.PI / 2;
    return b;
  };
  const gauge = (k, x, y, z, r = 0.035) => {
    bar(k, 0.02, x, y, z, steel(), r, 'z');
    bar(k, 0.004, x, y, z + 0.011, mat('#f6f6f2', { rough: 0.3 }), r * 0.86, 'z');
    k.box(r * 0.12, r * 0.75, 0.003, x, y, z + 0.014, mat('#b3261c')).rotation.z = 0.7;
  };
  const valve = (k, x, y, z, c = '#b3261c') => {
    k.cyl(0.02, 0.05, x, y - 0.025, z, mat('#c2a35a', { rough: 0.35, metal: 0.8 }));
    k.slab(0.08, 0.012, 0.018, x + 0.02, y, z + 0.03, mat(c), 0.005);
  };
  /** Oyoqli po'lat stoyka. */
  const post = (k, x, y, z, h, w = 0.06, d = 0.06) => k.slab(w, h, d, x, y, z, dark(), 0.008);

  return {
    kirTumba(k, c, t) {
      const front = wood(c);
      cabinet(k, t.w, 0.82, t.d - 0.03, 3, front, 0.06, -0.01);
      k.slab(t.w, 0.035, t.d, 0, 0.88, 0, mat('#d9d5cc', { map: 'marmar', rough: 0.25 }), 0.004);
      // Chuqur kir moykasi
      const x = -t.w * 0.2;
      const rim = rounded(0.52, 0.42, 0.04);
      rim.holes.push(rounded(0.46, 0.36, 0.03, Path));
      prism(k, rim, 0.02, x, 0.912, 0.02, ceramic('#ffffff'), 0.004);
      k.box(0.46, 0.004, 0.36, x, 0.913, 0.02, mat('#c9cccc', { rough: 0.2 }));
      bar(k, 0.006, x, 0.919, 0.02, steel(), 0.03, 'y');
      faucet(k, x, 0.915, -0.2, 0.2, 0.26);
      const back = -t.d / 2;
      cabinet(k, t.w, 0.7, 0.34, 3, front, t.h - 0.7, back + 0.17);
      k.slab(t.w, 0.03, 0.24, 0, 1.26, back + 0.12, wood('#a9794c'));
      for (const [q, col] of [[0.05, '#e8ecee'], [0.2, '#5a8fb0'], [0.34, '#d9b23c']]) {
        k.soft(0.1, 0.2, 0.07, q, 1.29, back + 0.12, plastic(col), 0.02);
        k.cyl(0.02, 0.03, q, 1.49, back + 0.12, plastic('#f4f4f2'));
      }
      k.soft(0.34, 0.09, 0.26, t.w * 0.28, 0.915, 0.02, mat('#d8dfe0', { map: 'paxmoq' }), 0.03);
      k.soft(0.32, 0.08, 0.25, t.w * 0.28, 1.0, 0.02, mat('#7f9690', { map: 'paxmoq' }), 0.03);
    },
    polKotyol(k, c, t) {
      const z = 0.02;
      k.slab(t.w, t.h - 0.08, t.d - 0.08, 0, 0.06, z, plastic(c), 0.02);
      k.box(t.w - 0.06, 0.06, t.d - 0.14, 0, 0, z, dark());
      const face = z + (t.d - 0.08) / 2;
      k.slab(t.w - 0.04, 0.2, 0.012, 0, t.h - 0.26, face, plastic('#2a2d30'), 0.005);
      k.slab(0.13, 0.07, 0.004, -0.1, t.h - 0.2, face + 0.008, mat('#7fd0e6', { glow: 0.7 }), 0.002);
      bar(k, 0.02, 0.12, t.h - 0.165, face + 0.014, steel(), 0.026, 'z');
      k.slab(t.w - 0.04, 0.006, 0.004, 0, 0.6, face + 0.001, mat('#bfc2c3'));
      k.slab(0.14, 0.05, 0.004, 0, 0.42, face + 0.002, mat('#2b3338', { rough: 0.15 }));
      // Mo'ri va quvurlar shiftga boradi
      k.cyl(0.065, 1.62, 0, t.h - 0.02, -0.12, steel());
      const ring = steel();
      for (const y of [t.h, t.h + 0.6, t.h + 1.2]) k.cyl(0.072, 0.03, 0, y, -0.12, ring);
      for (const [x, m] of [[-0.18, copper()], [0.18, copper()]]) {
        k.cyl(0.014, 1.5, x, t.h - 0.02, -0.2, m);
        valve(k, x, t.h + 0.2, -0.2, x < 0 ? '#b3261c' : '#2a5fa8');
      }
      bar(k, 0.1, t.w / 2 + 0.03, 0.3, -0.18, mat('#d6b321', { rough: 0.4 }), 0.012, 'x');
    },
    bak(k, c, t) {
      const r = t.w / 2 - 0.02;
      k.lathe([[0, 0.06], [r - 0.02, 0.06], [r, 0.09], [r, t.h - 0.14], [r * 0.9, t.h - 0.05], [r * 0.5, t.h - 0.01], [0, t.h]], 0, 0, 0, plastic(c));
      for (let i = 0; i < 3; i++) k.cyl(0.03, 0.07, Math.cos(i * 2.1) * r * 0.75, 0, Math.sin(i * 2.1) * r * 0.75, dark());
      k.cyl(r + 0.003, 0.012, 0, 0.45, 0, mat('#b9bdbf'));
      k.cyl(r + 0.003, 0.012, 0, t.h - 0.3, 0, mat('#b9bdbf'));
      gauge(k, 0, 1.05, r + 0.012, 0.045);
      bar(k, 0.03, 0, 0.3, r - 0.004, plastic('#c9ccce'), 0.075, 'z');
      k.cyl(0.014, 1.15, -0.1, t.h - 0.03, -0.05, copper());
      k.cyl(0.014, 1.15, 0.1, t.h - 0.03, -0.05, copper());
      valve(k, -0.1, t.h + 0.18, -0.05);
      valve(k, 0.1, t.h + 0.18, -0.05, '#2a5fa8');
    },
    nasosStansiya(k, c, t) {
      const tank = mat(c, { rough: 0.3 });
      const body = bar(k, 0.36, -0.06, 0.2, 0, tank, 0.15, 'x');
      body.scale.set(1, 1, 1);
      for (const s of [-1, 1]) {
        const cap = k.ball(0.15, -0.06 + s * 0.18, 0.2, 0, tank);
        cap.scale.x = 0.45;
        k.slab(0.03, 0.07, 0.24, -0.06 + s * 0.12, 0, 0, dark());
      }
      k.slab(0.36, 0.02, 0.18, -0.02, 0.35, 0, dark());
      bar(k, 0.24, -0.1, 0.45, 0, mat('#2e5aa6', { rough: 0.4 }), 0.075, 'x');
      for (let i = 0; i < 7; i++) bar(k, 0.008, -0.19 + i * 0.03, 0.45, 0, mat('#254a8a', { rough: 0.4 }), 0.084, 'x');
      bar(k, 0.12, 0.09, 0.45, 0, steel(), 0.09, 'x');
      k.cyl(0.02, 0.12, 0.12, 0.5, 0, steel());
      gauge(k, 0.12, 0.6, 0.03, 0.03);
      k.soft(0.09, 0.07, 0.09, 0.22, 0.5, 0, dark(), 0.012);
      bar(k, 0.14, 0.23, 0.45, 0, copper(), 0.016, 'x');
    },
    kollektor(k, c, t) {
      const z = -t.d / 2;
      k.slab(t.w, t.h, 0.02, 0, 0, z + 0.01, mat('#d8dadb', { rough: 0.5, metal: 0.3 }), 0.004);
      const zz = z + 0.09;
      const brass = mat('#c2a35a', { rough: 0.3, metal: 0.85 });
      const n = 6;
      for (const [y, col] of [[0.62, '#b3261c'], [0.44, '#2a5fa8']]) {
        bar(k, t.w - 0.12, 0, y, zz, brass, 0.022, 'x');
        for (let i = 0; i < n; i++) {
          const x = -t.w / 2 + 0.2 + i * 0.1 + (y < 0.5 ? 0.04 : 0);
          k.cyl(0.013, 0.05, x, y + 0.02, zz, plastic(col));
          k.cyl(0.02, 0.025, x, y + 0.065, zz, plastic('#f2f2f0'));
          k.cyl(0.009, y, x, 0, zz + (y < 0.5 ? 0.02 : -0.02), mat(col, { rough: 0.5 }));
        }
      }
      // Ikkita aylanma nasos
      for (const [x, col] of [[t.w / 2 - 0.2, '#a3231c'], [t.w / 2 - 0.07, '#a3231c']]) {
        k.cyl(0.018, t.h - 0.1, x, 0.05, zz, steel());
        bar(k, 0.1, x, 0.26, zz + 0.02, mat(col, { rough: 0.35 }), 0.048, 'z');
        k.slab(0.06, 0.05, 0.03, x, 0.235, zz + 0.08, dark(), 0.006);
        valve(k, x, 0.12, zz);
      }
      gauge(k, -t.w / 2 + 0.09, 0.7, zz + 0.02);
    },
    kengaytmaBak(k, c, t) {
      const m = mat(c, { rough: 0.35 });
      const r = t.w / 2;
      k.lathe([[0, 0.02], [r * 0.45, 0.035], [r * 0.75, 0.07], [r * 0.93, 0.12], [r, 0.18], [r, 0.35], [r * 0.93, 0.41], [r * 0.75, 0.46], [r * 0.45, 0.495], [0, 0.51]], 0, 0, 0.02, m);
      k.cyl(r + 0.004, 0.015, 0, 0.262, 0.02, m);
      k.slab(0.06, 0.3, 0.02, 0, 0.11, -t.d / 2 + 0.01, steel());
      k.cyl(0.012, 0.14, 0, -0.1, 0.02, copper());
    },
    suvFilter(k, c, t) {
      const back = -t.d / 2;
      k.slab(t.w, 0.05, 0.03, 0, t.h - 0.06, back + 0.015, steel());
      const clear = mat(c, { rough: 0.08 });
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.15;
        k.cyl(0.062, 0.06, x, t.h - 0.09, back + 0.09, plastic('#24425e'), 0.055);
        k.lathe([[0, 0], [0.04, 0], [0.052, 0.02], [0.055, 0.3], [0, 0.3]], x, t.h - 0.39, back + 0.09, i ? clear : plastic('#f2f4f4'));
        if (i < 1) bar(k, 0.06, x + 0.075, t.h - 0.06, back + 0.09, steel(), 0.012, 'x');
      }
      for (const s of [-1, 1]) bar(k, 0.04, s * (t.w / 2 - 0.015), t.h - 0.06, back + 0.09, copper(), 0.012, 'x');
    },
    gazDatchik(k, c, t) {
      k.soft(t.w, t.h, 0.045, 0, 0, -t.d / 2 + 0.023, plastic(c), 0.014);
      for (let i = 0; i < 4; i++) k.slab(0.05, 0.004, 0.004, 0.01, 0.03 + i * 0.012, -t.d / 2 + 0.046, dark());
      k.ball(0.005, -0.035, 0.095, -t.d / 2 + 0.046, mat('#3fd45a', { glow: 1.6 }));
    },

    ikkiQavat(k, c, t) {
      const m = wood(c);
      const [a, b] = [t.w / 2 - 0.035, t.d / 2 - 0.035];
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.slab(0.07, t.h, 0.07, x * a, 0, z * b, m, 0.01);
      for (const [y, col] of [[0.28, '#4c6f8f'], [1.2, '#b5673e']]) {
        for (const x of [-1, 1]) k.slab(0.03, 0.15, t.d - 0.1, x * a, y, 0, m);
        for (const z of [-1, 1]) k.slab(t.w - 0.1, 0.15, 0.03, 0, y, z * b, m);
        k.soft(t.w - 0.12, 0.16, t.d - 0.12, 0, y + 0.06, 0, cloth('#ece7dc'), 0.04);
        k.add(pillow(0.62, 0.13, 0.4, y), cloth('#f1ede4'), 0, y + 0.29, -t.d / 2 + 0.32);
        k.add(duvet(t.w - 0.2, t.d * 0.62, 0.06, 0.02), cloth(col), 0, y + 0.26, t.d * 0.15);
      }
      for (const [y, l, z] of [[1.45, t.d - 0.1, 0], [1.6, t.d - 0.1, 0]]) k.slab(0.025, 0.06, l, -a, y, z, m);
      for (const y of [1.45, 1.6]) k.slab(0.025, 0.06, t.d - 0.62, a, y, -0.25, m);
      for (const z of [-1, 1]) for (const y of [0.55, 1.45, 1.6]) k.slab(t.w - 0.1, 0.06, 0.025, 0, y, z * b, m);
      for (let i = 0; i < 5; i++) k.slab(0.03, 0.035, 0.4, a + 0.01, 0.2 + i * 0.25, t.d / 2 - 0.29, m);
      k.slab(0.035, 1.6, 0.04, a + 0.01, 0, t.d / 2 - 0.51, m);
    },
    bolaStoli(k, c, t) {
      const m = wood(c);
      k.slab(0.7, 0.03, 0.55, 0, 0.5, 0, m, 0.012);
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.018, 0.5, x * 0.3, 0, z * 0.22, m, 0.024);
      for (const [s, col] of [[-1, '#5b8a72'], [1, '#d08a3a']]) {
        const x = s * 0.48;
        k.slab(0.28, 0.025, 0.28, x, 0.29, 0, mat(col), 0.01);
        k.slab(0.02, 0.26, 0.28, x + s * 0.14, 0.3, 0, mat(col), 0.008);
        for (const q of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.013, 0.29, x + q * 0.11, 0, z * 0.11, m, 0.018);
      }
      k.box(0.26, 0.002, 0.19, -0.05, 0.531, 0.05, mat('#f6f3ea'));
      ['#c3281b', '#2a5fa8', '#d9b23c', '#3f7a31'].forEach((p, i) => { bar(k, 0.13, 0.16 + i * 0.02, 0.535, 0.02, mat(p), 0.0045, 'z').rotation.z = 0.2 * i; });
    },
    oyinJavon(k, c, t) {
      const m = wood(c);
      const cell = t.w / 3;
      for (let i = 0; i <= 3; i++) k.slab(0.02, t.h, t.d, -t.w / 2 + 0.01 + (i * (t.w - 0.02)) / 3, 0, 0, m);
      for (let i = 0; i <= 3; i++) k.slab(t.w, 0.02, t.d, 0, (i * (t.h - 0.02)) / 3, 0, m);
      k.box(t.w, t.h, 0.008, 0, 0, -t.d / 2 + 0.004, wood(shade(c, 0.85)));
      const bins = ['#c0563a', '#e0b34c', '#5b8a72', '#4c7aa0', '#d98f6a'];
      for (let i = 0; i < 9; i++) {
        const [x, y] = [-t.w / 2 + cell * ((i % 3) + 0.5), 0.022 + Math.floor(i / 3) * ((t.h - 0.02) / 3)];
        if ([0, 1, 2, 4].includes(i)) {
          k.soft(cell - 0.05, 0.24, t.d - 0.06, x, y, 0.01, cloth(bins[i]), 0.02);
          k.slab(0.1, 0.02, 0.006, x, y + 0.17, t.d / 2 - 0.018, dark());
        } else if (i === 3 || i === 8) for (let q = 0; q < 6; q++) k.slab(0.03, 0.18 + (q % 3) * 0.025, 0.2, x - 0.12 + q * 0.038, y, 0, mat(bins[q % 5]), 0.003);
        else if (i === 5) [[-0.08, '#c0563a'], [0.02, '#4c7aa0'], [0.1, '#e0b34c']].forEach(([q, p], j) => k.slab(0.08, 0.08, 0.08, x + q, y, 0.03 + j * 0.02, mat(p), 0.006));
        else if (i === 6) k.ball(0.1, x, y + 0.1, 0, mat('#c3281b', { rough: 0.3 }));
        else {
          // Ayiqcha
          const fur = mat('#9c6b3f', { map: 'paxmoq' });
          k.ball(0.075, x, y + 0.08, 0, fur);
          k.ball(0.055, x, y + 0.19, 0.01, fur);
          for (const s of [-1, 1]) {
            k.ball(0.02, x + s * 0.045, y + 0.235, 0, fur);
            k.ball(0.03, x + s * 0.06, y + 0.03, 0.06, fur);
            k.ball(0.006, x + s * 0.02, y + 0.2, 0.062, dark());
          }
        }
      }
    },
    chodir(k, c, t) {
      const pole = wood('#a9794c');
      const a = t.w / 2 - 0.06;
      const sheet = cloth(c, { double: true });
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const p = k.cyl(0.013, 1.72, 0, 0, 0, pole);
        p.position.set(x * a * 0.46, 0.78, z * a * 0.46);
        p.rotation.set(z * -0.44, 0, x * 0.44);
      }
      const h = 1.4;
      const wall = (turn, parts) => parts.forEach(([x0, x1, y0, y1]) => {
        // Qiya mato bo'lagi: pastdan tepaga torayadi
        const g = k.box(1, 1, 1, 0, 0, 0, sheet);
        g.geometry.dispose();
        g.geometry = quad([[x0, y0], [x1, y0], [x1 * (1 - y1 / h) + 0 * x0, y1], [x0 * (1 - y1 / h), y1]].map(([x, y]) => [x, y, a * (1 - y / h) + 0.02]));
        g.position.y = 0;
        g.rotation.y = turn;
      });
      wall(Math.PI, [[-a, a, 0, h - 0.06]]);
      wall(Math.PI / 2, [[-a, a, 0, h - 0.06]]);
      wall(-Math.PI / 2, [[-a, a, 0, h - 0.06]]);
      wall(0, [[-a, -a * 0.5, 0, h - 0.06], [a * 0.5, a, 0, h - 0.06]]);
      k.soft(t.w - 0.3, 0.06, t.d - 0.3, 0, 0, 0, cloth('#8d9c8c'), 0.03);
      k.add(pillow(0.36, 0.13, 0.36, 5), cloth('#c0563a'), -0.15, 0.13, -0.2, 0.5);
      k.add(pillow(0.36, 0.13, 0.36, 7), cloth('#e0b34c'), 0.18, 0.12, -0.15, 0.4);
    },
    yugurish(k, c, t) {
      k.slab(t.w - 0.08, 0.14, t.d - 0.1, 0, 0.05, 0.02, mat(c, { rough: 0.5 }), 0.03);
      k.box(t.w - 0.3, 0.004, t.d - 0.35, 0, 0.19, 0.08, mat('#0e0f10', { rough: 0.95 }));
      for (const s of [-1, 1]) {
        k.slab(0.08, 0.012, t.d - 0.3, s * (t.w / 2 - 0.1), 0.19, 0.06, mat('#8d9396', { rough: 0.4, metal: 0.4 }));
        const p = k.slab(0.055, 1.18, 0.09, s * (t.w / 2 - 0.06), 0.12, -t.d / 2 + 0.24, mat('#8d9396', { rough: 0.35, metal: 0.7 }), 0.02);
        p.rotation.x = -0.12;
        bar(k, 0.5, s * (t.w / 2 - 0.06), 1.05, -t.d / 2 + 0.42, dark(), 0.02, 'z');
      }
      k.soft(t.w - 0.2, 0.16, 0.32, 0, 0.1, -t.d / 2 + 0.2, dark(), 0.05);
      const deck = k.slab(t.w - 0.02, 0.32, 0.05, 0, 1.06, -t.d / 2 + 0.15, dark(), 0.02);
      deck.rotation.x = -0.35;
      const screen = k.slab(0.42, 0.2, 0.006, 0, 1.13, -t.d / 2 + 0.18, mat('#4aa3c9', { glow: 0.6 }), 0.002);
      screen.rotation.x = -0.35;
    },
    trenajyor(k, c, t) {
      // Skameyka
      const pad = mat('#1a1b1d', { map: 'charm', rough: 0.6 });
      k.soft(0.3, 0.09, 0.95, 0, 0.4, 0.22, pad, 0.03);
      const back = k.soft(0.3, 0.09, 0.36, 0, 0.4, -0.42, pad, 0.03);
      back.position.y = 0.45;
      for (const z of [-0.5, 0.55]) {
        post(k, 0, 0, z, 0.4);
        k.slab(0.5, 0.05, 0.06, 0, 0, z, dark(), 0.008);
      }
      k.slab(0.06, 0.05, 1.1, 0, 0.35, 0.02, dark());
      // Tik ustunlar, shtanga va toshlar
      const z = -t.d / 2 + 0.14;
      for (const s of [-1, 1]) {
        post(k, s * 0.52, 0, z, 1.1);
        k.slab(0.06, 0.05, 0.5, s * 0.52, 0, z + 0.12, dark());
        k.slab(0.03, 0.05, 0.12, s * 0.52, 1.02, z + 0.07, steel());
        for (const [q, r] of [[0.68, 0.2], [0.72, 0.2], [0.765, 0.14]]) bar(k, 0.035, s * q, 1.09, z + 0.09, mat(r > 0.15 ? '#1a1b1d' : '#8c1f1a', { rough: 0.5 }), r, 'x');
      }
      k.slab(1.04, 0.05, 0.06, 0, 0.12, z, dark());
      bar(k, t.w - 0.04, 0, 1.09, z + 0.09, chrome(), 0.014, 'x');
      // Yerdagi gantellar
      for (const [x, r] of [[0.6, 0.07], [0.6, 0.06]]) {
        const zz = r > 0.065 ? 0.3 : 0.5;
        bar(k, 0.26, x, r, zz, chrome(), 0.013, 'x');
        for (const s of [-1, 1]) bar(k, 0.07, x + s * 0.1, r, zz, dark(), r, 'x');
      }
    },
    shved(k, c, t) {
      const m = wood(c);
      const back = -t.d / 2;
      for (const s of [-1, 0, 1]) if (s || t.w > 1) k.slab(0.05, t.h, 0.1, s * (t.w / 2 - 0.025), 0, back + 0.06, m, 0.008);
      for (let i = 0; i < 12; i++) bar(k, t.w - 0.06, 0, 0.2 + i * 0.17, back + 0.07, m, 0.018, 'x');
      // Turnik va halqalar
      for (const s of [-1, 1]) k.slab(0.035, 0.05, 0.42, s * 0.28, 2.24, back + 0.28, dark());
      bar(k, t.w - 0.04, 0, 2.26, back + 0.48, chrome(), 0.016, 'x');
      for (const s of [-1, 1]) {
        k.box(0.025, 0.55, 0.004, s * 0.2, 1.7, back + 0.48, mat('#2d6fb0'));
        k.add(new TorusGeometry(0.085, 0.013, 10, 26), m, s * 0.2, 1.62, back + 0.48);
      }
    },
    joynamoz(k, c, t) {
      const h = 0.012;
      const m = (v) => mat(v, { map: 'baxmal' });
      k.box(t.w, h, t.d, 0, 0, 0, m(c));
      const line = (w, d, x, z, col, up = 1) => k.box(w, 0.0012, d, x, h + up * 0.0004, z, m(col));
      const gold = '#b8924a';
      for (const [inset, w] of [[0.035, 0.012], [0.095, 0.006]]) {
        for (const s of [-1, 1]) {
          line(t.w - 2 * inset, w, 0, s * (t.d / 2 - inset), gold);
          line(w, t.d - 2 * inset, s * (t.w / 2 - inset), 0, gold);
        }
      }
      // Mehrob: ravoqli ichki maydon
      const [w, d] = [t.w - 0.25, t.d - 0.3];
      const arch = rounded(w, d, 0.02);
      prism(k, arch, 0.0016, 0, h, 0.02, m(shade(c, 0.62)));
      const inner = rounded(w - 0.14, d - 0.28, 0.02);
      prism(k, inner, 0.0022, 0, h, 0.12, m(shade(c, 1.25)));
      const dome = k.cyl((w - 0.14) / 2, 0.0022, 0, h, -0.21, m(shade(c, 1.25)));
      dome.scale.z = 0.75;
      const lamp = k.cyl(0.035, 0.003, 0, h, -0.14, m(gold));
      lamp.scale.z = 1.5;
      k.box(0.004, 0.003, 0.14, 0, h, -0.25, m(gold));
      for (const s of [-1, 1]) {
        const fringe = random(3 + s);
        for (let i = 0; i < 40; i++) k.box(0.004, 0.003, 0.035, ((i + 0.5) / 40 - 0.5) * t.w, 0.001, s * (t.d / 2 + 0.01 + fringe() * 0.006), mat('#dccfae', { map: 'jun' }));
      }
    },
    dazmol(k, c, t) {
      const y = 0.84;
      const top = rounded(0.38, 1.15, 0.17);
      prism(k, top, 0.035, 0, y, 0.06, cloth(c), 0.012);
      for (const s of [-1, 1]) {
        const leg = k.cyl(0.012, 1.15, s * 0.1, 0, 0, steel());
        leg.position.set(s * 0.1, 0.42, 0);
        leg.rotation.x = s * 0.76;
      }
      for (const z of [-0.4, 0.4]) bar(k, 0.36, 0, 0.012, z, dark(), 0.014, 'x');
      // Dazmol
      const z = -0.32;
      const sole = rounded(0.12, 0.24, 0.05);
      prism(k, sole, 0.012, 0, y + 0.038, z, steel());
      prism(k, rounded(0.1, 0.2, 0.045), 0.05, 0, y + 0.05, z, plastic('#2a5fa8'), 0.012);
      bar(k, 0.17, 0, y + 0.15, z, dark(), 0.014, 'z');
      for (const q of [-0.07, 0.07]) k.cyl(0.012, 0.06, 0, y + 0.095, z + q, dark());
      k.slab(0.2, 0.012, 0.2, 0, y - 0.01, -t.d / 2 + 0.1, steel());
    },
  };
}

/** To'rt nuqtadan ikki uchburchak. */
function quad([a, b, c, d]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(12), 2));
  g.computeVertexNormals();
  return g;
}
