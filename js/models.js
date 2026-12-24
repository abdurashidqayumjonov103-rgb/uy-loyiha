// Buyumlarning 3D shakli. Har bir model polda (y = 0), orqasi -z tomonda turadi.
import {
  Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, IcosahedronGeometry, ConeGeometry,
  TorusGeometry, RoundedBoxGeometry, Color, mergeGeometries,
} from '../vendor/three.js';
import { ITEMS } from './catalog.js';
import { mat, random, GLASS, CHROME, MIRROR } from './materials.js';

const WHITE = '#f6f6f3';
const DARK = '#2a2d31';
const WOOD = '#9a6b42';
const shade = (hex, k) => `#${new Color(hex).multiplyScalar(k).getHexString()}`;

/** Bir xil materialli bo'laklarni bittaga birlashtiradi, sahna yengil bo'ladi. */
export function merge(group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const byMat = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    g.applyMatrix4(inverse);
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
  return group;
}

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
    soft: (w, h, d, x, y, z, m, r = 0.06) => add(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y + h / 2, z),
    cyl: (r, h, x, y, z, m, r2 = r) => add(new CylinderGeometry(r2, r, h, 20), m, x, y + h / 2, z),
    ball: (r, x, y, z, m) => add(new SphereGeometry(r, 18, 12), m, x, y, z),
    legs(w, d, h, m, r = 0.025) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.cyl(r, h, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), m);
    },
  };
}

const chrome = () => mat(...CHROME);
const mirror = () => mat(...MIRROR);
const glass = () => mat('#bfe0ea', GLASS);

function chair(k, x, z, ry, color) {
  const g = new Group();
  const c = kit(g);
  c.soft(0.42, 0.06, 0.42, 0, 0.43, 0, color, 0.02);
  c.soft(0.42, 0.46, 0.05, 0, 0.48, -0.19, color, 0.02);
  c.legs(0.42, 0.42, 0.43, shade(WOOD, 0.7), 0.018);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  k.group.add(g);
}

function sofa(k, w, d, c) {
  const arm = 0.18;
  k.soft(w, 0.24, d, 0, 0.12, 0, c);
  k.soft(w, 0.72, 0.24, 0, 0.12, -d / 2 + 0.12, c, 0.08);
  for (const s of [-1, 1]) k.soft(arm, 0.5, d, s * (w / 2 - arm / 2), 0.12, 0, c, 0.07);
  const seats = Math.max(1, Math.round((w - 0.36) / 0.75));
  const sw = (w - 2 * arm) / seats;
  for (let i = 0; i < seats; i++) {
    const x = -w / 2 + arm + sw * (i + 0.5);
    k.soft(sw - 0.02, 0.16, d - 0.28, x, 0.34, 0.1, shade(c, 1.12), 0.06);
    k.soft(sw - 0.04, 0.4, 0.16, x, 0.46, -d / 2 + 0.3, shade(c, 1.12), 0.07);
  }
  k.legs(w, d, 0.12, DARK);
}

function bed(k, w, d, c) {
  k.soft(w, 1.05, 0.1, 0, 0, -d / 2 + 0.05, shade(c, 0.85), 0.04);
  k.soft(w, 0.3, d - 0.08, 0, 0.05, 0.04, shade(c, 0.85), 0.04);
  k.soft(w - 0.06, 0.2, d - 0.16, 0, 0.32, 0.04, WHITE, 0.08);
  k.soft(w - 0.01, 0.13, d * 0.64, 0, 0.44, d * 0.17, c, 0.06);
  k.soft(w - 0.005, 0.05, 0.28, 0, 0.545, -d * 0.12, WHITE, 0.02);
  const n = w > 1.3 ? 2 : 1;
  for (let i = 0; i < n; i++) k.soft(w / n - 0.14, 0.14, 0.42, (i - (n - 1) / 2) * (w / n), 0.52, -d / 2 + 0.36, WHITE, 0.07);
}

function cabinet(k, w, h, d, doors, c, y = 0, z = 0) {
  k.box(w, h, d, 0, y, z, shade(c, 0.82));
  const dw = w / doors;
  for (let i = 0; i < doors; i++) {
    const x = -w / 2 + dw * (i + 0.5);
    k.box(dw - 0.012, h - 0.03, 0.02, x, y + 0.015, z + d / 2 + 0.005, c);
    k.box(0.015, Math.min(0.3, h * 0.4), 0.02, x + (i % 2 ? -1 : 1) * (dw / 2 - 0.05), y + h / 2 - Math.min(0.15, h * 0.2), z + d / 2 + 0.025, chrome());
  }
}

function tv(k, w, h, y, z) {
  k.box(w, h, 0.045, 0, y, z, mat('#101215', { rough: 0.3 }));
  k.box(w - 0.04, h - 0.04, 0.006, 0, y + 0.02, z + 0.025, mat('#25384a', { rough: 0.12, glow: 0.35 }));
}

function lampShade(k, x, y, z, r, c) {
  k.cyl(r, r * 1.2, x, y, z, mat(c, { glow: 0.55, double: true }), r * 0.7);
}

function tableWithChairs(k, w, d, perSide, ends, c) {
  k.soft(w, 0.05, d, 0, 0.71, 0, c, 0.02);
  k.legs(w - 0.06, d - 0.06, 0.71, shade(c, 0.75), 0.035);
  const seat = shade('#d8cbb4', 1);
  for (let i = 0; i < perSide; i++) {
    const x = ((i + 0.5) / perSide - 0.5) * w * 0.95;
    chair(k, x, -d / 2 - 0.2, 0, seat);
    chair(k, x, d / 2 + 0.2, Math.PI, seat);
  }
  if (ends) for (const s of [-1, 1]) chair(k, s * (w / 2 + 0.05), 0, -s * (Math.PI / 2), seat);
}

function rug(k, w, d, c) {
  k.box(w, 0.012, d, 0, 0.004, 0, shade(c, 0.6));
  k.box(w - 0.12, 0.003, d - 0.12, 0, 0.016, 0, '#ead9b8');
  k.box(w - 0.2, 0.003, d - 0.2, 0, 0.019, 0, c);
  // Turunj naqshi
  const n = Math.max(1, Math.round(w / 1.1));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * (w - 0.3);
    const s = Math.min(0.62, d * 0.38);
    k.add(new BoxGeometry(s, 0.003, s), mat('#ead9b8'), x, 0.0225, 0, 0, Math.PI / 4);
    k.add(new BoxGeometry(s * 0.7, 0.003, s * 0.7), mat(shade(c, 0.6)), x, 0.0255, 0, 0, Math.PI / 4);
    k.add(new BoxGeometry(s * 0.3, 0.003, s * 0.3), mat('#ead9b8'), x, 0.0285, 0, 0, Math.PI / 4);
  }
}

function leaves(k, list, c) {
  list.forEach(([r, x, y, z], i) => k.add(new IcosahedronGeometry(r, 1), mat(shade(c, 0.85 + (i % 4) * 0.1), { rough: 1 }), x, y, z, i, i * 2, 0));
}

const MODELS = {
  divan: (k, c, t) => sofa(k, t.w, t.d, c),
  burchakDivan(k, c, t) {
    const back = kit(new Group());
    sofa(back, t.w, 0.95, c);
    back.group.position.z = -t.d / 2 + 0.475;
    k.group.add(back.group);
    k.soft(0.95, 0.36, t.d - 0.9, t.w / 2 - 0.475, 0.12, 0.45, c);
    k.soft(0.9, 0.12, t.d - 0.95, t.w / 2 - 0.475, 0.42, 0.45, shade(c, 1.12), 0.05);
  },
  kreslo: (k, c, t) => sofa(k, t.w, t.d, c),
  jurnalStoli(k, c, t) {
    k.soft(t.w, 0.05, t.d, 0, 0.37, 0, c, 0.02);
    k.box(t.w - 0.2, 0.025, t.d - 0.15, 0, 0.14, 0, shade(c, 0.85));
    k.legs(t.w, t.d, 0.37, DARK);
    k.cyl(0.07, 0.04, 0.2, 0.42, 0, WHITE, 0.09);
  },
  tvTumba(k, c, t) {
    cabinet(k, t.w, 0.42, t.d, 3, c, 0.06);
    tv(k, 1.3, 0.74, 0.6, -0.04);
    k.box(0.3, 0.12, 0.05, 0, 0.48, -0.06, DARK);
    k.box(0.5, 0.015, 0.2, 0, 0.48, -0.04, DARK);
  },
  stenka(k, c, t) {
    cabinet(k, t.w, 0.4, t.d, 4, c);
    for (const s of [-1, 1]) {
      const g = kit(new Group());
      cabinet(g, 0.55, 1.8, t.d - 0.05, 1, c, 0.4);
      g.group.position.set(s * (t.w / 2 - 0.275), 0, -0.02);
      k.group.add(g.group);
    }
    k.box(t.w - 1.1, 0.35, 0.3, 0, 1.85, -0.07, c);
    k.box(t.w - 1.1, 1.45, 0.02, 0, 0.4, -t.d / 2 + 0.02, shade(c, 0.7));
    tv(k, 1.3, 0.74, 0.55, -0.08);
  },
  kitobJavon(k, c, t) {
    const rnd = random(5);
    for (const s of [-1, 1]) k.box(0.03, t.h, t.d, s * (t.w / 2 - 0.015), 0, 0, c);
    k.box(t.w, t.h, 0.02, 0, 0, -t.d / 2 + 0.01, shade(c, 0.8));
    for (let i = 0; i < 6; i++) {
      const y = (i * (t.h - 0.03)) / 5;
      k.box(t.w, 0.03, t.d, 0, y, 0, c);
      if (i === 5) break;
      for (let x = -t.w / 2 + 0.06; x < t.w / 2 - 0.1;) {
        const w = 0.025 + rnd() * 0.035;
        if (rnd() > 0.14) k.box(w, 0.2 + rnd() * 0.12, t.d * 0.65, x + w / 2, y + 0.03, -0.03, ['#a3203b', '#20407f', '#e8dcc6', '#0c747b', '#c98b4b', '#50625c'][Math.floor(rnd() * 6)]);
        x += w + 0.004;
      }
    }
  },
  ovqatStoli: (k, c) => tableWithChairs(k, 1.5, 0.95, 2, true, c),
  xontaxta(k, c) {
    k.soft(1.3, 0.05, 0.8, 0, 0.31, 0, WOOD, 0.02);
    k.legs(1.25, 0.75, 0.31, shade(WOOD, 0.7), 0.035);
    for (const s of [-1, 1]) {
      k.soft(2.4, 0.09, 0.55, 0, 0, s * 0.72, c, 0.04);
      k.soft(0.5, 0.09, 0.85, s * 0.95, 0, 0, c, 0.04);
      for (const x of [-0.7, 0, 0.7]) k.soft(0.55, 0.16, 0.12, x, 0.09, s * 0.92, shade(c, 1.3), 0.05);
    }
    k.cyl(0.05, 0.13, 0.15, 0.36, 0, '#2456a8', 0.07);
    k.cyl(0.16, 0.04, -0.25, 0.36, 0, '#2456a8', 0.2);
  },

  kravat: (k, c, t) => bed(k, t.w, t.d, c),
  birKravat: (k, c, t) => bed(k, t.w, t.d, c),
  tumba(k, c, t) {
    cabinet(k, t.w, 0.45, t.d, 1, c, 0.05);
    k.cyl(0.05, 0.16, 0, 0.5, -0.02, chrome(), 0.02);
    lampShade(k, 0, 0.64, -0.02, 0.13, '#f5e3b5');
  },
  shkaf: (k, c, t) => cabinet(k, t.w, t.h, t.d - 0.04, 4, c),
  tryumo(k, c, t) {
    cabinet(k, t.w, 0.22, t.d - 0.05, 2, c, 0.53);
    k.legs(t.w, t.d - 0.05, 0.53, shade(c, 0.8));
    k.cyl(0.36, 0.03, 0, 0, 0, shade(c, 0.8)).rotation.x = Math.PI / 2;
    k.group.children.at(-1).position.set(0, 1.2, -t.d / 2 + 0.05);
    const m = k.cyl(0.33, 0.01, 0, 0, 0, mirror());
    m.rotation.x = Math.PI / 2;
    m.position.set(0, 1.2, -t.d / 2 + 0.072);
  },
  ishStoli(k, c, t) {
    const z = -t.d / 2 + 0.3;
    k.box(t.w, 0.04, 0.6, 0, 0.72, z, c);
    k.box(0.4, 0.5, 0.5, t.w / 2 - 0.22, 0.22, z, shade(c, 0.9));
    for (const s of [-1, 1]) k.box(0.04, 0.72, 0.56, s * (t.w / 2 - 0.02), 0, z, shade(c, 0.9));
    k.box(0.62, 0.37, 0.03, -0.1, 0.84, z - 0.15, DARK);
    k.box(0.58, 0.33, 0.004, -0.1, 0.86, z - 0.13, mat('#3b6a8c', { glow: 0.4 }));
    k.box(0.06, 0.1, 0.05, -0.1, 0.76, z - 0.16, DARK);
    k.box(0.42, 0.015, 0.14, -0.1, 0.76, z + 0.12, '#d6dadd');
    k.cyl(0.22, 0.04, -0.1, 0.02, 0.22, DARK);
    k.cyl(0.03, 0.4, -0.1, 0.05, 0.22, chrome());
    k.soft(0.46, 0.08, 0.44, -0.1, 0.44, 0.22, DARK, 0.03);
    k.soft(0.44, 0.55, 0.07, -0.1, 0.58, 0.44, DARK, 0.03);
  },

  garnitur(k, c, t) {
    cabinet(k, t.w, 0.84, 0.58, 4, c, 0, -0.02);
    k.box(t.w + 0.01, 0.04, t.d, 0, 0.86, 0, mat('#4d5357', { rough: 0.35 }));
    k.box(t.w, 0.55, 0.012, 0, 0.9, -t.d / 2 + 0.008, mat('#eceae2', { map: 'tile', rough: 0.3 }));
    k.box(0.58, 0.012, 0.5, 0.62, 0.9, 0, mat('#111417', { rough: 0.15 }));
    for (const x of [-0.13, 0.13]) for (const z of [-0.11, 0.11]) k.cyl(0.075, 0.006, 0.62 + x, 0.912, z, '#5a5f63');
    k.box(0.56, 0.5, 0.012, 0.62, 0.22, 0.29, mat('#15181b', { rough: 0.2 }));
    k.box(0.5, 0.01, 0.38, -0.6, 0.897, 0, chrome());
    k.box(0.42, 0.012, 0.3, -0.6, 0.9, 0.01, '#8b9297');
    k.cyl(0.014, 0.26, -0.6, 0.9, -0.22, chrome());
    k.box(0.022, 0.022, 0.18, -0.6, 1.15, -0.14, chrome());
    const up = kit(new Group());
    cabinet(up, t.w, 0.72, 0.33, 4, c, 1.48);
    up.group.position.z = -t.d / 2 + 0.17;
    k.group.add(up.group);
  },
  muzlatgich(k, c, t) {
    k.soft(t.w, t.h, t.d - 0.05, 0, 0, -0.02, mat(c, { rough: 0.35, metal: 0.25 }), 0.02);
    k.box(t.w, 0.012, 0.01, 0, 1.22, t.d / 2 - 0.044, DARK);
    for (const y of [0.75, 1.32]) k.box(0.02, 0.38, 0.03, -t.w / 2 + 0.07, y, t.d / 2 - 0.025, chrome());
  },
  orolcha(k, c, t) {
    const g = kit(new Group());
    cabinet(g, t.w - 0.1, 0.86, 0.6, 3, c);
    g.box(t.w, 0.045, 0.85, 0, 0.87, 0.1, mat('#efece4', { rough: 0.3 }));
    g.group.position.z = -t.d / 2 + 0.33;
    k.group.add(g.group);
    for (const x of [-0.5, 0, 0.5]) {
      k.cyl(0.17, 0.05, x, 0.62, 0.42, WOOD);
      k.cyl(0.02, 0.62, x, 0, 0.42, chrome());
      k.cyl(0.16, 0.02, x, 0, 0.42, chrome());
    }
  },
  kichikStol: (k, c) => tableWithChairs(k, 1.15, 0.8, 2, false, c),

  vanna(k, c, t) {
    const m = mat(c, { rough: 0.2 });
    k.box(t.w, 0.14, t.d, 0, 0, 0, m);
    for (const s of [-1, 1]) {
      k.box(t.w, 0.56, 0.07, 0, 0, s * (t.d / 2 - 0.035), m);
      k.box(0.1, 0.56, t.d, s * (t.w / 2 - 0.05), 0, 0, m);
    }
    k.box(t.w - 0.2, 0.02, t.d - 0.14, 0, 0.4, 0, mat('#a9d8e2', { rough: 0.05, opacity: 0.75 }));
    k.cyl(0.015, 0.2, -t.w / 2 + 0.05, 0.56, 0, chrome());
    k.box(0.16, 0.025, 0.025, -t.w / 2 + 0.12, 0.74, 0, chrome());
  },
  dush(k, c, t) {
    k.box(t.w, 0.1, t.d, 0, 0, 0, WHITE);
    k.box(t.w, 1.9, 0.012, 0, 0.1, t.d / 2 - 0.01, glass());
    for (const s of [-1, 1]) {
      k.box(0.012, 1.9, t.d, s * (t.w / 2 - 0.01), 0.1, 0, glass());
      k.box(0.03, 1.95, 0.03, s * (t.w / 2 - 0.015), 0.1, t.d / 2 - 0.015, chrome());
    }
    k.cyl(0.012, 1.1, 0, 0.95, -t.d / 2 + 0.04, chrome());
    k.cyl(0.11, 0.02, 0, 2.0, -t.d / 2 + 0.16, chrome());
    k.box(0.02, 0.02, 0.16, 0, 2.02, -t.d / 2 + 0.1, chrome());
  },
  unitaz(k, c, t) {
    const m = mat(c, { rough: 0.2 });
    k.soft(0.38, 0.38, 0.17, 0, 0.4, -t.d / 2 + 0.09, m, 0.04);
    k.soft(0.25, 0.38, 0.46, 0, 0, 0.02, m, 0.08);
    k.soft(0.38, 0.09, 0.48, 0, 0.36, 0.09, m, 0.04);
    k.cyl(0.025, 0.012, 0, 0.78, -t.d / 2 + 0.09, chrome());
  },
  rakovina(k, c, t) {
    cabinet(k, t.w - 0.04, 0.5, t.d - 0.06, 2, c, 0.3, -0.02);
    k.soft(t.w, 0.08, t.d, 0, 0.8, 0, mat(WHITE, { rough: 0.2 }), 0.03);
    k.cyl(0.15, 0.01, 0, 0.876, 0.03, '#c5ccd0');
    k.cyl(0.014, 0.16, 0, 0.88, -0.16, chrome());
    k.box(0.022, 0.022, 0.13, 0, 1.03, -0.1, chrome());
    k.box(t.w - 0.04, 0.72, 0.02, 0, 1.12, -t.d / 2 + 0.012, chrome());
    k.box(t.w - 0.08, 0.68, 0.01, 0, 1.14, -t.d / 2 + 0.026, mirror());
  },
  kirMashina(k, c, t) {
    k.soft(t.w, t.h, t.d - 0.03, 0, 0, -0.015, c, 0.02);
    const ring = k.cyl(0.19, 0.03, 0, 0, 0, chrome());
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.4, t.d / 2 - 0.02);
    const door = k.cyl(0.15, 0.035, 0, 0, 0, mat('#27313a', { rough: 0.1 }));
    door.rotation.x = Math.PI / 2;
    door.position.set(0, 0.4, t.d / 2 - 0.018);
    k.box(t.w - 0.08, 0.08, 0.01, 0, 0.72, t.d / 2 - 0.028, '#3a4147');
  },

  gilam: (k, c, t) => rug(k, t.w, t.d, c),
  kichikGilam: (k, c, t) => rug(k, t.w, t.d, c),
  gul(k, c) {
    k.cyl(0.13, 0.34, 0, 0, 0, c, 0.19);
    k.cyl(0.17, 0.02, 0, 0.33, 0, '#4a3526');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const r = 0.09 + (i % 3) * 0.05;
      const leaf = k.add(new ConeGeometry(0.06, 0.62 + (i % 3) * 0.12, 5), mat(i % 2 ? '#3f7d46' : '#56994f'), Math.cos(a) * r, 0.68 + (i % 3) * 0.05, Math.sin(a) * r);
      leaf.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    }
  },
  torsher(k, c) {
    k.cyl(0.15, 0.03, 0, 0, 0, DARK);
    k.cyl(0.013, 1.3, 0, 0.03, 0, DARK);
    lampShade(k, 0, 1.28, 0, 0.21, c);
  },
  lyustra(k, c) {
    // y = 0 lyustraning pasti, tepasi shiftga tegadi
    k.cyl(0.07, 0.03, 0, 0.57, 0, mat(c, { metal: 0.5, rough: 0.35 }));
    k.cyl(0.012, 0.35, 0, 0.22, 0, mat(c, { metal: 0.5, rough: 0.35 }));
    k.add(new TorusGeometry(0.3, 0.014, 8, 32), mat(c, { metal: 0.5, rough: 0.35 }), 0, 0.2, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const arm = k.box(0.3, 0.012, 0.012, Math.cos(a) * 0.15, 0.2, Math.sin(a) * 0.15, mat(c, { metal: 0.5, rough: 0.35 }));
      arm.rotation.y = -a;
      k.ball(0.06, Math.cos(a) * 0.3, 0.14, Math.sin(a) * 0.3, mat('#fff3d0', { glow: 0.9 }));
    }
  },
  poyabzal(k, c, t) {
    cabinet(k, t.w, 0.85, t.d - 0.04, 2, c, 0.05);
  },

  oyna(k, c, t) {
    k.box(t.w, t.h, 0.03, 0, 0, -0.01, c);
    k.box(t.w - 0.07, t.h - 0.07, 0.01, 0, 0.035, 0.01, mirror());
  },
  yumaloqOyna(k, c, t) {
    for (const [r, m, z] of [[t.w / 2, c, -0.01], [t.w / 2 - 0.03, mirror(), 0.008]]) {
      const disc = k.add(new CylinderGeometry(r, r, 0.03, 48), typeof m === 'string' ? mat(m) : m, 0, t.h / 2, z);
      disc.rotation.x = Math.PI / 2;
    }
  },
  rasm(k, c, t) {
    k.box(t.w, t.h, 0.03, 0, 0, -0.01, shade(WOOD, 0.6));
    k.box(t.w - 0.06, t.h - 0.06, 0.008, 0, 0.03, 0.007, '#f3ead7');
    k.box(t.w - 0.16, t.h * 0.33, 0.006, 0, 0.08, 0.012, c);
    k.box(t.w - 0.16, t.h * 0.2, 0.006, 0, 0.08 + t.h * 0.33, 0.012, shade(c, 1.7));
    const sun = k.add(new CylinderGeometry(0.075, 0.075, 0.006, 24), mat('#f0a63a'), t.w * 0.2, t.h * 0.75, 0.013);
    sun.rotation.x = Math.PI / 2;
  },
  devorTv: (k, c, t) => tv(k, t.w, t.h, 0, 0),
  javon(k, c, t) {
    k.box(t.w, 0.035, t.d, 0, 0, 0, c);
    ['#a3203b', '#20407f', '#e8dcc6', '#0c747b'].forEach((b, i) => k.box(0.045, 0.24 - i * 0.015, 0.16, -0.38 + i * 0.05, 0.035, 0, b));
    k.cyl(0.05, 0.12, 0.25, 0.035, 0, WHITE, 0.07);
    k.add(new IcosahedronGeometry(0.1, 1), mat('#56994f'), 0.25, 0.22, 0);
  },
  konditsioner(k, c, t) {
    k.soft(t.w, t.h, t.d, 0, 0, 0, c, 0.05);
    k.box(t.w - 0.1, 0.025, 0.02, 0, 0.035, t.d / 2 - 0.006, '#6a7075');
  },
  bra(k, c, t) {
    k.box(0.07, 0.16, 0.03, 0, 0.05, -t.d / 2 + 0.015, chrome());
    k.box(0.02, 0.02, 0.1, 0, 0.12, -0.04, chrome());
    lampShade(k, 0, 0.14, 0.01, 0.09, c);
  },

  daraxt(k, c) {
    k.cyl(0.13, 1.7, 0, 0, 0, '#6b4a30', 0.08);
    leaves(k, [[0.85, 0, 2.3, 0], [0.6, 0.6, 2.05, 0.2], [0.6, -0.55, 2.1, 0.3], [0.62, 0.05, 2.0, -0.6], [0.6, 0.15, 2.95, 0.05], [0.5, -0.3, 2.65, -0.4], [0.5, 0.35, 2.6, 0.5]], c);
    const rnd = random(3);
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 6.3;
      k.ball(0.06, Math.cos(a) * 0.92, 1.85 + rnd() * 0.8, Math.sin(a) * 0.92, '#c8432f');
    }
  },
  archa(k, c) {
    k.cyl(0.11, 0.6, 0, 0, 0, '#5d4129');
    [[0.8, 1.4, 1.1], [0.65, 1.2, 1.9], [0.48, 1.05, 2.6], [0.3, 0.85, 3.3]].forEach(([r, h, y], i) => k.add(new ConeGeometry(r, h, 11), mat(shade(c, 0.9 + i * 0.09), { rough: 1 }), 0, y, 0, 0, i));
  },
  buta: (k, c) => leaves(k, [[0.36, 0, 0.32, 0], [0.27, 0.22, 0.25, 0.1], [0.27, -0.2, 0.26, 0.12], [0.25, 0, 0.24, -0.22], [0.25, 0.05, 0.52, 0]], c),
  gulzor(k, c, t) {
    k.box(t.w, 0.14, t.d, 0, 0, 0, '#a9947c');
    k.box(t.w - 0.1, 0.02, t.d - 0.1, 0, 0.13, 0, '#4a3526');
    const rnd = random(9);
    for (let i = 0; i < 34; i++) {
      const x = (rnd() - 0.5) * (t.w - 0.25);
      const z = (rnd() - 0.5) * (t.d - 0.25);
      const h = 0.14 + rnd() * 0.14;
      k.add(new ConeGeometry(0.06, h, 5), mat('#4e8b45'), x, 0.14 + h / 2, z);
      k.ball(0.045, x, 0.16 + h, z, [c, '#f2c230', '#ffffff', shade(c, 1.4)][i % 4]);
    }
  },
  sori(k, c, t) {
    k.box(t.w, 0.1, t.d, 0, 0.4, 0, c);
    k.legs(t.w, t.d, 0.42, shade(c, 0.8), 0.06);
    for (const [w, d, x, z] of [[t.w, 0.05, 0, -t.d / 2 + 0.03], [0.05, t.d, -t.w / 2 + 0.03, 0], [0.05, t.d, t.w / 2 - 0.03, 0]]) {
      k.box(w, 0.06, d, x, 0.94, z, c);
      const long = Math.max(w, d);
      for (let i = 0; i <= 8; i++) k.box(0.035, 0.46, 0.035, w > d ? (i / 8 - 0.5) * (long - 0.06) : x, 0.5, w > d ? z : (i / 8 - 0.5) * (long - 0.06), c);
    }
    k.soft(t.w - 0.16, 0.08, t.d - 0.14, 0, 0.5, 0, '#a3203b', 0.03);
    k.soft(0.95, 0.05, 0.6, 0, 0.78, 0.05, shade(c, 1.2), 0.02);
    k.legs(0.9, 0.55, 0.78, shade(c, 0.8), 0.025);
    for (const x of [-0.75, 0, 0.75]) k.soft(0.5, 0.2, 0.14, x, 0.58, -t.d / 2 + 0.18, '#e0b04a', 0.06);
  },
  ishkom(k, c, t) {
    const metal = mat('#5b6b63', { metal: 0.3, rough: 0.5 });
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) k.box(0.07, 2.25, 0.07, sx * (t.w / 2 - 0.05), 0, sz * (t.d / 2 - 0.05), metal);
    for (let i = 0; i <= 6; i++) k.box(0.04, 0.04, t.d, (i / 6 - 0.5) * (t.w - 0.1), 2.25, 0, metal);
    for (const s of [-1, 0, 1]) k.box(t.w, 0.04, 0.04, 0, 2.29, s * (t.d / 2 - 0.05), metal);
    const rnd = random(21);
    for (let i = 0; i < 46; i++) {
      k.add(new IcosahedronGeometry(0.24 + rnd() * 0.14, 0), mat(shade(c, 0.85 + (i % 4) * 0.12), { rough: 1 }), (rnd() - 0.5) * t.w * 0.95, 2.38 + rnd() * 0.06, (rnd() - 0.5) * t.d * 0.95, rnd() * 3, rnd() * 3, 0).scale.y = 0.4;
    }
    for (let i = 0; i < 11; i++) k.add(new ConeGeometry(0.075, 0.24, 8), mat('#5a2f63', { rough: 0.5 }), (rnd() - 0.5) * t.w * 0.85, 2.1, (rnd() - 0.5) * t.d * 0.8, Math.PI);
    for (const s of [-1, 1]) k.cyl(0.05, 2.3, s * (t.w / 2 - 0.14), 0, -t.d / 2 + 0.1, '#6b4a30', 0.03);
  },
  mashina(k, c, t) {
    const paint = mat(c, { rough: 0.25, metal: 0.35 });
    const dark = mat('#1b2229', { rough: 0.12 });
    k.soft(t.w, 0.56, t.d, 0, 0.3, 0, paint, 0.18);
    k.soft(t.w - 0.24, 0.55, 2.35, 0, 0.8, -0.2, dark, 0.2);
    k.soft(t.w - 0.3, 0.1, 1.75, 0, 1.31, -0.25, paint, 0.05);
    for (const s of [-1, 1]) {
      for (const z of [-1.35, 1.4]) {
        const w = k.cyl(0.33, 0.2, 0, 0, 0, '#17191b');
        w.rotation.z = Math.PI / 2;
        w.position.set(s * (t.w / 2 - 0.09), 0.33, z);
        const hub = k.cyl(0.19, 0.21, 0, 0, 0, chrome());
        hub.rotation.z = Math.PI / 2;
        hub.position.copy(w.position);
      }
      k.soft(0.38, 0.12, 0.06, s * 0.62, 0.6, t.d / 2 - 0.02, mat('#fdf6df', { glow: 0.4 }), 0.03);
      k.soft(0.36, 0.12, 0.06, s * 0.62, 0.64, -t.d / 2 + 0.02, mat('#b3202c', { glow: 0.3 }), 0.03);
    }
    k.box(0.9, 0.12, 0.04, 0, 0.42, t.d / 2 - 0.01, '#20262b');
  },
  hovuz(k, c, t) {
    const stone = mat('#e4ddcf', { map: 'paving' });
    for (const s of [-1, 1]) {
      k.box(t.w, 0.14, 0.32, 0, 0, s * (t.d / 2 - 0.16), stone);
      k.box(0.32, 0.14, t.d - 0.64, s * (t.w / 2 - 0.16), 0, 0, stone);
    }
    k.box(t.w - 0.64, 0.07, t.d - 0.64, 0, 0, 0, mat(c, { rough: 0.04, metal: 0.15 }));
  },
  skameyka(k, c, t) {
    for (const z of [-0.12, 0.02, 0.16]) k.box(t.w, 0.04, 0.12, 0, 0.42, z, c);
    for (const y of [0.55, 0.7]) k.box(t.w, 0.11, 0.035, 0, y, -0.24, c);
    for (const s of [-1, 1]) {
      k.box(0.05, 0.42, 0.42, s * (t.w / 2 - 0.2), 0, 0.02, DARK);
      k.box(0.05, 0.45, 0.04, s * (t.w / 2 - 0.2), 0.4, -0.26, DARK);
    }
  },
  hovliChiroq(k, c) {
    k.cyl(0.12, 0.08, 0, 0, 0, c);
    k.cyl(0.035, 2.05, 0, 0.08, 0, c);
    k.ball(0.17, 0, 2.23, 0, mat('#fff0c8', { glow: 0.9 }));
    k.cyl(0.13, 0.05, 0, 2.36, 0, c, 0.05);
  },
};

export function buildModel(type, color) {
  const k = kit();
  MODELS[type](k, color, ITEMS[type]);
  return merge(k.group);
}

/** Rom: ramka, tavaqalar va oyna. O'rtasi (0, 0, 0) da, pasti y = 0. */
export function buildWindow({ width: w, height: h, thick, type }, color, clip) {
  const k = kit();
  const m = mat(color, { rough: 0.35, tag: clip });
  const g = mat('#bfe0ea', { ...GLASS, tag: clip });
  const f = 0.065;
  const depth = 0.09;
  k.box(w, f, depth, 0, 0, 0, m);
  k.box(w, f, depth, 0, h - f, 0, m);
  const panes = type === 'vitraj' ? 3 : w < 1 ? 1 : w < 1.75 ? 2 : 3;
  for (let i = 0; i <= panes; i++) k.box(f, h, depth, -w / 2 + f / 2 + ((w - f) * i) / panes, 0, 0, m);
  if (type === 'vitraj') k.box(w, 0.045, depth, 0, h * 0.3, 0, m);
  if (panes > 1) k.box(0.02, 0.12, 0.05, -w / 2 + (w * (panes - 1)) / panes + 0.045, h / 2 - 0.06, 0.06, mat(CHROME[0], { ...CHROME[1], tag: clip }));
  k.box(w - f, h - f, 0.015, 0, f / 2, 0, g);
  if (type !== 'vitraj') k.box(w + 0.1, 0.03, thick + 0.12, 0, -0.03, 0, m);
  return merge(k.group);
}

/** Eshik: kesaki va tavaqa. `open` ochilish burchagi, +z tomonga ochiladi. */
export function buildDoor({ width: w, height: h, thick }, color, open, clip) {
  const k = kit();
  const m = mat(color, { rough: 0.6, tag: clip });
  const trim = mat(shade(color, 1.15), { rough: 0.6, tag: clip });
  const f = 0.05;
  for (const s of [-1, 1]) k.box(f, h, thick + 0.03, s * (w / 2 - f / 2), 0, 0, trim);
  k.box(w, f, thick + 0.03, 0, h - f, 0, trim);
  const leaves_ = w > 1.25 ? 2 : 1;
  const lw = (w - 2 * f) / leaves_;
  for (let i = 0; i < leaves_; i++) {
    const s = i === 0 ? 1 : -1;
    const hinge = new Group();
    hinge.position.set(-s * (w / 2 - f), 0, thick / 2 - 0.02);
    hinge.rotation.y = -s * open;
    const leaf = kit(hinge);
    leaf.box(lw - 0.006, h - f - 0.01, 0.04, (s * lw) / 2, 0.005, 0, m);
    for (const [y, ph] of [[0.15, 0.7], [1, 0.85]]) leaf.box(lw - 0.26, ph, 0.05, (s * lw) / 2, y, 0, trim);
    leaf.box(0.1, 0.02, 0.12, s * (lw - 0.09), 0.98, 0, mat(CHROME[0], { ...CHROME[1], tag: clip }));
    k.group.add(hinge);
  }
  return merge(k.group);
}
