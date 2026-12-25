// Santexnika mollari: dush, rakovina turlari, boyler, kotyol, quritgich va mayda jihozlar.
import { TorusGeometry, SphereGeometry, Path } from '../vendor/three.js';
import { mat, wood, tap, mirror, ceramic, glass, chrome } from './materials.js';

const led = () => mat('#fff1d8', { glow: 1.6 });
const plastic = (c) => mat(c, { rough: 0.35 });

export function bathModels({ cabinet, prism, rounded, oval, faucet }) {
  /** Yotiq yoki tik truba. */
  const bar = (k, length, x, y, z, m, r = 0.011, axis = 'x') => {
    const b = k.cyl(r, length, x, y - length / 2, z, m);
    if (axis === 'x') b.rotation.z = Math.PI / 2;
    if (axis === 'z') b.rotation.x = Math.PI / 2;
    return b;
  };
  /** Stol ustidagi oq kosa: x markazi, y - stol sathi. */
  const bowl = (k, x, y, z, r = 0.2) => {
    const b = k.lathe([[0, 0], [r * 0.62, 0], [r * 0.93, 0.06], [r, 0.12], [r * 0.95, 0.12], [r * 0.83, 0.06], [r * 0.5, 0.025], [0, 0.02]], x, y, z, mat('#ffffff', { rough: 0.08, double: true }));
    b.scale.z = 0.8;
  };
  return {
    shishaDush(k, c, t) {
      const back = -t.d / 2;
      k.slab(t.w, 0.03, t.d, 0, 0, 0, mat('#4b4d4f', { map: 'beton' }), 0.004);
      k.box(t.w * 0.7, 0.003, 0.06, 0, 0.03, back + 0.1, chrome()); // uzun suv yig'gich
      // Bitta qo'zg'almas oyna, kirish tomoni ochiq
      const x = t.w / 2 - 0.02;
      k.box(0.01, 1.98, t.d - 0.02, x, 0.03, 0, glass());
      const frame = mat(c, { rough: 0.45, metal: 0.6 });
      k.slab(0.022, 1.98, 0.022, x, 0.03, t.d / 2 - 0.012, frame);
      k.slab(0.022, 0.022, t.d, x, 2.01, 0, frame);
      k.box(0.01, 1.98, t.w * 0.45, 0, 0.03, 0, glass()).position.set(x - t.w * 0.225, 1.02, t.d / 2 - 0.012);
      k.group.children.at(-1).rotation.y = Math.PI / 2;
      k.slab(t.w * 0.45, 0.022, 0.022, x - t.w * 0.225, 2.01, t.d / 2 - 0.012, frame);
      // Tropik dush va qo'l dushi
      const sx = -t.w * 0.12;
      bar(k, 1.15, sx, 1.52, back + 0.05, tap(), 0.011, 'y');
      bar(k, 0.34, sx, 2.1, back + 0.22, tap(), 0.011, 'z');
      k.slab(0.28, 0.012, 0.28, sx, 2.07, back + 0.36, tap(), 0.004);
      k.slab(0.26, 0.05, 0.05, sx, 0.98, back + 0.06, tap(), 0.02);
      for (const s of [-1, 1]) bar(k, 0.03, sx + s * 0.145, 1.005, back + 0.06, tap(), 0.026);
      bar(k, 0.2, sx + 0.09, 1.55, back + 0.1, tap(), 0.012, 'y');
      const head = bar(k, 0.03, sx + 0.09, 1.66, back + 0.13, tap(), 0.05, 'z');
      head.rotation.x = 1.2;
      const hose = k.add(new TorusGeometry(0.17, 0.006, 8, 30, Math.PI), tap(), sx + 0.045, 1.1, back + 0.09, Math.PI);
      hose.scale.set(0.27, 1.6, 1);
    },
    tulipRakovina(k, c, t) {
      const m = ceramic(c);
      const foot = k.lathe([[0, 0], [0.12, 0], [0.105, 0.05], [0.075, 0.3], [0.08, 0.6], [0.13, 0.7], [0, 0.7]], 0, 0, -0.06, m);
      foot.scale.z = 0.85;
      const top = rounded(t.w, t.d, 0.13);
      top.holes.push(oval(0.2, 0.14, Path));
      prism(k, top, 0.13, 0, 0.7, 0, m, 0.02);
      const basin = k.lathe([[0, 0], [0.12, 0.015], [0.185, 0.06], [0.2, 0.1]], 0, 0.725, 0, mat('#ffffff', { rough: 0.08, double: true }));
      basin.scale.z = 0.7;
      faucet(k, 0, 0.83, -0.18, 0.12, 0.1);
    },
    ikkiRakovina(k, c, t) {
      const z = -0.01;
      cabinet(k, t.w, 0.42, t.d - 0.04, 4, wood(c), 0.4, z, { handle: null });
      k.slab(t.w + 0.01, 0.03, t.d, 0, 0.82, 0, mat('#4a4844', { map: 'marmar', rough: 0.2 }), 0.004);
      for (const s of [-1, 1]) {
        bowl(k, s * t.w * 0.25, 0.85, 0.02);
        faucet(k, s * t.w * 0.25, 0.85, -0.19, 0.14, 0.24);
      }
      const face = -t.d / 2;
      prism(k, rounded(t.w - 0.1, 0.012, 0.005), 0.8, 0, 1.12, face + 0.01, led());
      k.box(t.w - 0.125, 0.775, 0.006, 0, 1.1325, face + 0.021, mirror());
    },
    bide(k, c, t) {
      const m = ceramic(c);
      const b = k.lathe([[0, 0], [0.11, 0], [0.105, 0.1], [0.13, 0.22], [0.175, 0.34], [0.182, 0.39], [0.165, 0.39], [0.15, 0.33], [0.08, 0.27], [0, 0.26]], 0, 0, 0.04, mat(c, { rough: 0.08, double: true }));
      b.scale.z = 1.25;
      k.soft(0.34, 0.39, 0.16, 0, 0, -t.d / 2 + 0.085, m, 0.04);
      faucet(k, 0, 0.39, -t.d / 2 + 0.09, 0.1, 0.06);
    },
    penal(k, c, t) {
      cabinet(k, t.w, 1.6, t.d - 0.03, 1, wood(c), 0.2, -0.015, { rows: 2, handle: null });
      for (const y of [0.92, 1.08]) k.slab(0.012, 0.14, 0.022, t.w / 2 - 0.04, y - 0.05, t.d / 2 + 0.002, tap(), 0.004);
    },
    kirKolonna(k, c, t) {
      const m = mat(c, { rough: 0.32, metal: 0.4 });
      const face = t.d / 2 - 0.03;
      for (const [i, y] of [0, 0.88].entries()) {
        k.slab(t.w, 0.86, t.d - 0.04, 0, y, -0.012, m, 0.012);
        k.add(new TorusGeometry(0.18, 0.026, 16, 48), chrome(), 0, y + 0.4, face);
        k.add(new SphereGeometry(0.17, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(i ? '#23282d' : '#0e1114', { rough: 0.05 }), 0, y + 0.4, face - 0.01, Math.PI / 2).scale.y = 0.35;
        k.slab(t.w - 0.05, 0.09, 0.006, 0, y + 0.74, face, mat('#17191b', { rough: 0.15 }));
        k.box(0.12, 0.03, 0.002, 0.14, y + 0.77, face + 0.004, mat('#bfe3f2', { glow: 0.8 }));
        bar(k, 0.03, -0.05, y + 0.785, face + 0.01, chrome(), 0.03, 'z');
      }
      k.slab(t.w, 0.018, t.d - 0.05, 0, 0.861, -0.012, mat('#17191b'), 0.004);
    },
    sochiqQuritgich(k, c, t) {
      const m = tap();
      for (const s of [-1, 1]) {
        bar(k, t.h, s * (t.w / 2 - 0.015), t.h / 2, 0.01, m, 0.014, 'y');
        for (const y of [0.08, t.h - 0.08]) bar(k, 0.05, s * (t.w / 2 - 0.015), y, -0.02, m, 0.01, 'z');
      }
      for (const y of [0.06, 0.14, 0.22, 0.38, 0.46, 0.54, 0.7, 0.76]) bar(k, t.w - 0.03, 0, y, 0.014, m, 0.009);
      // Osilgan sochiq
      const towel = mat('#6b3a35', { map: 'paxmoq' });
      k.soft(0.3, 0.4, 0.014, 0.02, 0.17, 0.034, towel, 0.006);
      k.soft(0.3, 0.02, 0.04, 0.02, 0.555, 0.02, towel, 0.009);
    },
    boyler(k, c, t) {
      const m = plastic(c);
      const r = t.w / 2 - 0.005;
      k.lathe([[0, 0.02], [r * 0.6, 0.02], [r * 0.93, 0.06], [r, 0.12], [r, t.h - 0.1], [r * 0.93, t.h - 0.04], [r * 0.6, t.h], [0, t.h]], 0, 0, 0.005, m);
      bar(k, 0.012, 0.0, 0.19, r + 0.004, mat('#26282b', { rough: 0.3 }), 0.045, 'z');
      k.box(0.03, 0.006, 0.002, 0, 0.25, r + 0.006, mat('#ff6a3c', { glow: 1.4 }));
      for (const [s, tone] of [[-1, '#2b6fc2'], [1, '#c6352f']]) {
        k.cyl(0.014, 0.05, s * 0.07, -0.02, 0, mat(tone, { rough: 0.4 }));
        k.cyl(0.009, 0.26, s * 0.07, -0.28, 0, chrome());
      }
    },
    kotyol(k, c, t) {
      k.slab(t.w, t.h, t.d - 0.02, 0, 0, 0, plastic(c), 0.02);
      k.slab(t.w - 0.03, 0.12, 0.006, 0, 0.05, t.d / 2 - 0.01, mat('#22262a', { rough: 0.15 }), 0.003);
      k.box(0.09, 0.05, 0.002, 0, 0.085, t.d / 2 - 0.005, mat('#bfe3f2', { glow: 1 }));
      for (const s of [-1, 1]) bar(k, 0.02, s * 0.12, 0.11, t.d / 2, mat('#c3c7ca', { rough: 0.3 }), 0.02, 'z');
      bar(k, 0.16, 0, t.h + 0.08, -0.02, plastic('#e4e5e5'), 0.04, 'y');
      bar(k, 0.17, 0, t.h + 0.14, -0.08, plastic('#e4e5e5'), 0.04, 'z');
      ['#c6352f', '#c6352f', '#d8b22e', '#2b6fc2', '#2b6fc2'].forEach((tone, i) => k.cyl(0.011, 0.2, (i - 2) * 0.07, -0.2, -0.03, i === 2 ? mat(tone, { rough: 0.4 }) : mat(tone, { rough: 0.4, metal: 0.4 })));
    },
    radiator(k, c, t) {
      const m = plastic(c);
      const n = Math.round(t.w / 0.08);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.08;
        k.slab(0.072, t.h, 0.012, x, 0, 0.038, m, 0.005);
        k.slab(0.03, t.h - 0.03, 0.06, x, 0.015, 0, m, 0.012);
      }
      for (const y of [0.04, t.h - 0.04]) bar(k, t.w - 0.02, 0, y, 0, m, 0.02);
      for (const [y, h] of [[0.04, 0.12], [t.h - 0.04, 0.12]]) bar(k, h, t.w / 2 + 0.02, y, 0, chrome(), 0.012);
    },
    chugunBatareya(k, c, t) {
      // Eski uylardagi cho'yan seksiya: har biri ikki ustunli, yumaloq
      const m = mat(c, { rough: 0.4 });
      const n = Math.round(t.w / 0.08);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.08;
        for (const z of [-0.034, 0.034]) {
          k.soft(0.062, t.h - 0.02, 0.05, x, 0.01, z, m, 0.022);
        }
        for (const y of [0.03, t.h * 0.5 - 0.02, t.h - 0.075]) k.soft(0.05, 0.045, 0.1, x, y, 0, m, 0.018);
      }
      for (const y of [0.055, t.h - 0.055]) {
        bar(k, t.w, 0, y, 0, m, 0.026);
        bar(k, 0.1, t.w / 2 + 0.03, y, 0, mat('#a9a69e', { rough: 0.5, metal: 0.4 }), 0.014);
      }
    },
    panelBatareya(k, c, t) {
      const m = plastic(c);
      for (const z of [-0.028, 0.03]) k.slab(t.w, t.h - 0.02, 0.014, 0, 0, z, m, 0.005);
      const n = Math.round(t.w / 0.05);
      for (let i = 0; i < n; i++) k.slab(0.026, t.h - 0.08, 0.008, (i - (n - 1) / 2) * 0.05, 0.03, 0.039, m, 0.004);
      k.slab(t.w + 0.006, 0.014, 0.084, 0, t.h - 0.02, 0, m, 0.004);
      for (let i = 0; i < n; i++) k.box(0.03, 0.003, 0.05, (i - (n - 1) / 2) * 0.05, t.h - 0.006, 0, mat('#6f7376', { rough: 0.6 }));
      for (const s of [-1, 1]) k.slab(0.01, t.h - 0.02, 0.078, s * (t.w / 2 - 0.004), 0, 0, m, 0.003);
      bar(k, 0.07, t.w / 2 - 0.06, -0.03, 0, chrome(), 0.01, 'y');
      bar(k, 0.07, t.w / 2 - 0.12, -0.03, 0, chrome(), 0.01, 'y');
      bar(k, 0.06, t.w / 2 + 0.03, t.h - 0.07, 0.01, plastic('#f4f4f2'), 0.022);
    },
    tikBatareya(k, c, t) {
      const m = mat(c, { rough: 0.45, metal: 0.2 });
      const n = Math.round(t.w / 0.065);
      for (let i = 0; i < n; i++) k.slab(0.045, t.h, 0.028, (i - (n - 1) / 2) * 0.065, 0, 0.018, m, 0.006);
      for (const y of [0.14, t.h - 0.18]) k.slab(t.w - 0.03, 0.04, 0.03, 0, y, -0.012, m, 0.004);
      for (const s of [-1, 1]) bar(k, 0.12, s * 0.04, -0.05, 0.01, chrome(), 0.011, 'y');
    },
    quvurBatareya(k, c, t) {
      const m = mat(c, { rough: 0.42, metal: 0.25 });
      const n = Math.round(t.w / 0.05);
      for (let i = 0; i < n; i++) for (const z of [-0.03, 0.03]) bar(k, t.h - 0.05, (i - (n - 1) / 2) * 0.05, t.h / 2, z, m, 0.0125, 'y');
      for (const y of [0.025, t.h - 0.025]) k.soft(t.w, 0.045, 0.09, 0, y - 0.022, 0, m, 0.02);
      for (const y of [0.03, t.h - 0.03]) bar(k, 0.08, t.w / 2 + 0.03, y, 0, chrome(), 0.011);
    },
    elektrBatareya(k, c, t) {
      k.slab(t.w, t.h, t.d - 0.03, 0, 0, 0, plastic(c), 0.012);
      for (let i = 0; i < 5; i++) k.box(t.w - 0.12, 0.006, 0.004, 0, t.h - 0.05 - i * 0.014, t.d / 2 - 0.014, mat('#5b5f62', { rough: 0.6 }));
      k.slab(0.1, 0.045, 0.006, t.w / 2 - 0.09, 0.05, t.d / 2 - 0.013, mat('#17191b', { rough: 0.2 }), 0.004);
      k.box(0.045, 0.018, 0.002, t.w / 2 - 0.09, 0.064, t.d / 2 - 0.008, mat('#ff8a4a', { glow: 1.2 }));
      for (const s of [-1, 1]) k.box(0.03, 0.08, 0.02, s * (t.w / 2 - 0.12), t.h / 2, -t.d / 2 + 0.01, mat('#8d9296'));
    },
    gigienikDush(k) {
      const m = tap();
      bar(k, 0.02, 0, 0.2, -0.03, m, 0.03, 'z');
      bar(k, 0.05, 0, 0.2, -0.01, m, 0.014, 'z');
      const g = bar(k, 0.13, 0.03, 0.24, 0.015, m, 0.012, 'y');
      g.rotation.z = -0.15;
      bar(k, 0.04, 0.04, 0.3, 0.02, m, 0.018, 'z');
      const hose = k.add(new TorusGeometry(0.05, 0.005, 8, 24, Math.PI), m, -0.01, 0.17, 0.005, 0, 0, Math.PI);
      hose.scale.y = 3;
    },
    hammomTokcha(k, c, t) {
      for (const y of [0, 0.3]) {
        k.slab(t.w, 0.02, t.d - 0.01, 0, y, 0, wood(c));
        bar(k, t.w, 0, y + 0.07, t.d / 2 - 0.012, tap(), 0.004);
        for (const s of [-1, 1]) bar(k, 0.06, s * (t.w / 2 - 0.01), y + 0.045, t.d / 2 - 0.012, tap(), 0.004, 'y');
      }
      [['#7a4a2a', 0.15, 0.024], ['#2f4a3d', 0.18, 0.028], ['#c9b795', 0.12, 0.03], ['#2b2d30', 0.16, 0.022]].forEach(([tone, h, r], i) => {
        k.cyl(r, h, -0.17 + i * 0.085, 0.02, 0, mat(tone, { rough: 0.25 }));
        k.cyl(r * 0.5, 0.025, -0.17 + i * 0.085, 0.02 + h, 0, mat('#17181a', { rough: 0.4 }));
      });
      for (let i = 0; i < 2; i++) k.soft(0.22, 0.05, 0.12, -0.08, 0.32 + i * 0.05, 0, mat(i ? '#6b3a35' : '#b3a58f', { map: 'paxmoq' }), 0.02);
      k.lathe([[0, 0], [0.04, 0], [0.045, 0.06], [0, 0.06]], 0.15, 0.32, 0, ceramic('#4a4d50'));
    },
    sorgich(k, c, t) {
      const m = plastic(c);
      k.slab(t.w, t.h, 0.02, 0, 0, -0.01, m, 0.008);
      bar(k, 0.02, 0, t.h / 2, 0.008, mat('#3a3d40'), 0.075, 'z');
      for (let i = 0; i < 6; i++) k.slab(0.15, 0.007, 0.012, 0, 0.034 + i * 0.024, 0.016, m, 0.003);
    },
  };
}
