// Qurilish payti: poydevor, simlar, quvurlar, havoza, tom yog'ochi va ustalarning asboblari.
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, PlaneGeometry, Vector3, Quaternion } from '../vendor/three.js';
import { FLOORS } from './catalog.js';
import { WALL_H, STOREY } from './geometry.js';
import { mat, wood, chrome } from './materials.js';
import { kit, merge, buildWindow } from './models.js';
import { tileMat, wallMat } from './tiles.js';
import { WALLS } from './blocks.js';
import { heating, isWarm } from './heating.js';
import { STEP, wiring, piping } from './works.js';

const raw = {
  concrete: (yard = false) => mat('#a5a29a', { map: 'beton', yard }),
  plaster: () => mat('#b9b3a7', { map: 'suvoq' }),
  screed: () => mat('#9b978f', { map: 'beton' }),
  pine: (yard = true) => wood('#c69a63', { yard }),
};
export { raw };

/** Ikki nuqta orasidagi silindr. */
function rod(k, a, b, r, m, sides = 10) {
  const [p, q] = [new Vector3(...a), new Vector3(...b)];
  const d = q.clone().sub(p);
  const length = d.length();
  if (length < 1e-4) return;
  const mesh = k.add(new CylinderGeometry(r, r, length, sides), m, 0, 0, 0);
  mesh.position.copy(p).addScaledVector(d, 0.5);
  mesh.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()));
}

// ---------- Asboblar ----------

const put = (k, x, y, z, turn = 0) => {
  const g = kit();
  g.group.position.set(x, y, z);
  g.group.rotation.y = turn;
  k.group.add(g.group);
  return g;
};
const props = {
  ladder(k, h = 1.9) {
    const m = mat('#c3c8cb', { rough: 0.35, metal: 0.9 });
    for (const s of [-1, 1]) {
      for (const x of [-1, 1]) rod(k, [x * 0.24, 0, s * 0.45], [x * 0.17, h, s * 0.03], 0.018, m);
      if (s > 0) for (let i = 1; i < 6; i++) k.box(0.42 - i * 0.02, 0.025, 0.07, 0, (h * i) / 6.2, 0.45 - (0.42 * i) / 6.2, m);
      k.box(0.42, 0.02, 0.02, 0, h * 0.35, s * 0.3, m);
    }
    k.slab(0.36, 0.04, 0.16, 0, h - 0.01, 0, mat('#d4592a', { rough: 0.5 }), 0.01);
  },
  bucket(k, color, full = true) {
    k.lathe([[0, 0], [0.115, 0], [0.145, 0.27], [0.153, 0.28], [0.142, 0.275], [0.12, 0.02], [0, 0.02]], 0, 0, 0, mat('#e8e8e6', { rough: 0.4, double: true }));
    k.cyl(0.139, 0.004, 0, full ? 0.225 : 0.08, 0, mat(color, { rough: 0.25 }));
    k.cyl(0.147, 0.09, 0, 0.09, 0, mat(color, { rough: 0.5 }), 0.139);
  },
  roller(k, color) {
    rod(k, [0, 0.02, 0], [0.5, 1.75, 0], 0.012, wood('#b98a55'));
    rod(k, [0.5, 1.75, 0], [0.53, 1.86, 0.13], 0.005, chrome());
    rod(k, [0.53, 1.86, 0.13], [0.53, 1.86, -0.12], 0.032, mat(color, { map: 'paxmoq' }), 20);
  },
  sacks(k, n = 6) {
    const m = mat('#c9b590', { map: 'mato' });
    for (let i = 0; i < n; i++) k.soft(0.62, 0.13, 0.4, (i % 2) * 0.05, Math.floor(i / 2) * 0.12, (i % 2 ? 1 : -1) * 0.21, m, 0.05);
  },
  bricks(k, kind) {
    const { size: [l, t, h], photo, tones } = WALLS[kind];
    const m = mat(photo ?? tones[0], { map: 'suvoq', yard: true });
    for (const x of [-0.4, 0, 0.4]) k.box(0.1, 0.1, 1, x, 0, 0, raw.pine());
    k.box(1.05, 0.02, 1.02, 0, 0.1, 0, raw.pine());
    const [a, b, c] = [Math.max(1, Math.floor(1.04 / l)), Math.max(1, Math.floor(1.04 / (t + 0.01))), Math.max(2, Math.round(0.62 / h))];
    for (let y = 0; y < c; y++) for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) if (y < c - 1 || i + j < (a + b) / 2) k.box(l - 0.006, h - 0.004, t, (i - (a - 1) / 2) * (l + 0.006), 0.12 + y * (h + 0.004), (j - (b - 1) / 2) * (t + 0.012), m);
  },
  sand(k) {
    k.lathe([[1.25, 0], [1.1, 0.04], [0.7, 0.24], [0.2, 0.56], [0, 0.62]], 0, 0, 0, mat('#bfa273', { map: 'suvoq', yard: true, grain: false }));
  },
  mixer(k) {
    const m = mat('#d9822b', { rough: 0.45, yard: true });
    const frame = mat('#2f3437', { rough: 0.5, metal: 0.6, yard: true });
    const drum = k.lathe([[0, 0], [0.2, 0], [0.38, 0.25], [0.38, 0.45], [0.2, 0.75], [0.18, 0.75], [0.35, 0.44], [0, 0.1]], 0.1, 0.72, 0, mat('#d9822b', { rough: 0.45, yard: true, double: true }));
    drum.rotation.z = -0.75;
    for (const z of [-0.42, 0.42]) {
      rod(k, [-0.45, 0.05, z], [0.1, 1.02, z], 0.025, frame);
      rod(k, [0.6, 0.05, z], [0.1, 1.02, z], 0.025, frame);
      rod(k, [-0.45, 0.17, z], [-0.45, 0.17, z + 0.06], 0.17, mat('#17181a', { yard: true }), 24);
    }
    rod(k, [0.6, 0.06, -0.42], [0.6, 0.06, 0.42], 0.025, frame);
    k.slab(0.3, 0.32, 0.32, -0.42, 0.66, 0, m, 0.02);
  },
  toolbox(k) {
    k.slab(0.5, 0.2, 0.25, 0, 0, 0, mat('#b3332c', { rough: 0.4 }), 0.015);
    k.slab(0.52, 0.05, 0.27, 0, 0.2, 0, mat('#26282b', { rough: 0.5 }), 0.012);
    k.slab(0.2, 0.03, 0.03, 0, 0.29, 0, mat('#26282b'), 0.01);
    for (const s of [-1, 1]) k.box(0.02, 0.05, 0.03, s * 0.09, 0.245, 0, mat('#26282b'));
  },
  spool(k, color) {
    for (const z of [-0.13, 0.13]) rod(k, [0, 0.21, z - 0.012], [0, 0.21, z + 0.012], 0.21, wood('#b98a55'), 28);
    rod(k, [0, 0.21, -0.12], [0, 0.21, 0.12], 0.15, mat(color, { rough: 0.6 }), 28);
  },
  tiles(k, m) {
    for (let s = 0; s < 2; s++) for (let i = 0; i < 9 - s * 3; i++) k.box(0.6, 0.011, 0.3, (i % 2) * 0.008, i * 0.0125, s * 0.36, m);
    k.slab(0.62, 0.2, 0.32, 0.72, 0, 0.1, mat('#b08a5c', { map: 'mato' }), 0.006);
  },
  planks(k, m) {
    for (let i = 0; i < 4; i++) k.slab(1.4, 0.075, 0.24, 0, i * 0.078, (i % 2) * 0.02, mat(i % 2 ? '#e9e6df' : '#dad5ca', { rough: 0.5 }), 0.006);
    for (let i = 0; i < 3; i++) k.box(1.28, 0.009, 0.19, 0.06, 0.313 + i * 0.01, i * 0.03, m);
  },
  // Bosim nasosi va manometri
  pump(k) {
    const m = mat('#c0392b', { rough: 0.45 });
    k.slab(0.5, 0.2, 0.2, 0, 0, 0, m, 0.02);
    rod(k, [0.15, 0.2, 0], [0.42, 0.62, 0], 0.012, chrome());
    rod(k, [-0.15, 0.2, 0], [-0.15, 0.36, 0], 0.012, chrome());
    rod(k, [-0.15, 0.42, -0.015], [-0.15, 0.42, 0.015], 0.07, chrome(), 28);
    rod(k, [-0.15, 0.42, 0.015], [-0.15, 0.42, 0.018], 0.062, mat('#f7f7f4'), 28);
    k.box(0.006, 0.05, 0.003, -0.135, 0.41, 0.021, m).rotation.z = -0.6;
    rod(k, [-0.25, 0.08, 0], [-0.9, 0.02, 0.2], 0.014, mat('#17181a'));
  },
  // Mebel qutilari va kesilgan plitalar
  cartons(k) {
    const m = mat('#b58a58', { map: 'suvoq' });
    const tape = mat('#d8c39a', { rough: 0.4 });
    for (const [w, h, d, x, y, z, a] of [[1.9, 0.12, 0.5, 0, 0, 0, 0.05], [1.8, 0.1, 0.45, 0.05, 0.12, 0, -0.04], [0.7, 0.45, 0.5, -0.3, 0.22, 0, 0.2]]) {
      const g = put(k, x, y, z, a);
      g.slab(w, h, d, 0, 0, 0, m, 0.006);
      g.box(w + 0.002, 0.002, 0.06, 0, h, 0, tape);
    }
    for (let i = 0; i < 4; i++) k.box(0.6, 1.3, 0.018, 1.5, 0.02, -0.1 + i * 0.03, mat(['#e9e6df', '#86684c'][i % 2], { rough: 0.5 })).rotation.x = -0.12;
  },
  // Dumaloq tag qatlami
  roll(k) {
    rod(k, [-0.5, 0.13, 0], [0.5, 0.13, 0], 0.13, mat('#cfd8d2', { rough: 0.9 }), 28);
    rod(k, [-0.505, 0.13, 0], [0.505, 0.13, 0], 0.03, mat('#8a6a45'), 16);
  },
  // Sathlagich (vaterpas) va o'lchov lentasi
  level(k) {
    k.slab(1, 0.06, 0.025, 0, 0, 0, mat('#e0b23a', { rough: 0.4 }), 0.005);
    k.box(0.06, 0.03, 0.028, 0, 0.018, 0, mat('#a8e05a', { glow: 0.3 }));
    k.slab(0.08, 0.075, 0.045, 0.3, 0, 0.25, mat('#26282b'), 0.015);
    k.box(0.6, 0.002, 0.02, 0.62, 0.002, 0.25, mat('#f0c93a'));
  },
  pipes(k) {
    for (const [i, [c, r]] of [['#e9ecee', 0.013], ['#e9ecee', 0.013], ['#8d9296', 0.055], ['#8d9296', 0.025]].entries()) rod(k, [-0.9, r, i * 0.12], [0.9, r, i * 0.12], r, mat(c, { rough: 0.4 }), 16);
  },
};

/** Xona o'rtasidagi asboblar: usta hozir shu yerda ishlayotgandek. */
function tools(k, stage, room, style, step = null) {
  if (Math.min(room.w, room.d) < 2.1 || room.type === 'stairs' || room.type === 'closet') return;
  const small = room.w * room.d < 8;
  const [x, z] = [room.x + room.w * 0.5, room.y + room.d * 0.5];
  const color = ['shpak', 'jilvir', 'shift'].includes(step) ? '#f3f1ec' : style.wall;
  const at = (name, dx, dz, turn, ...rest) => props[name](put(k, x + dx, 0, z + dz, turn), ...rest);
  if (step && stage === STEP.elektrik && step === 'chizma') at('level', 0, 0.2, 0.4);
  else if (step === 'sinov') {
    if (room.type === 'bathroom') at('pump', 0, 0.1, 0.5);
  } else if (stage === STEP.mebel) {
    if (step === 'razmer') at('level', 0, 0, 0.3);
    else if (!small) at('cartons', 0, 0, 0.3);
    else at('toolbox', 0, 0, 0.3);
  } else if (step === 'grunt') {
    at('bucket', -0.3, 0.2, 0, '#7fa7b8');
    if (!small) at('roller', 0.3, 0, 2.2, '#c9d8dc');
  } else if (step === 'gidro') {
    if (room.type === 'bathroom' || FLOORS[style.floor].wet) at('bucket', 0, 0.2, 0, '#3c6f8c');
  } else if (step === 'styajka') {
    if (!small) at('level', 0, 0, 1.2);
  } else if (step === 'podlojka' && !FLOORS[style.floor].wet) at('roll', room.w * 0.12, 0, Math.PI / 2);
  else if (stage === STEP.elektrik) {
    if (!small) at('ladder', 0.3, -0.2, 0.5);
    at('spool', -0.5, 0.35, 0.8, '#d97a2c');
    at('spool', -0.85, 0.1, 0.3, '#8f969b');
  } else if (stage === STEP.santexnik && room.type === 'kitchen') {
    at('pipes', 0, 0, 0.4);
    at('toolbox', 0.3, -0.5, -0.3);
  } else if (stage === STEP.suvoq) {
    at('sacks', 0.2, 0.1, 0.4, small ? 4 : 8);
    at('bucket', -0.5, 0.3, 0, '#b9b3a7');
    if (!small) at('ladder', -0.6, -0.7, -0.5);
  } else if (stage === STEP.kafel && (room.type === 'bathroom' || FLOORS[style.floor].wet)) {
    at('tiles', -0.3, 0, 0.2, tileOf(room, style));
    if (!small) at('bucket', 0.4, 0.55, 0, '#8d8a84');
  } else if (stage === STEP.malyar && room.type !== 'bathroom') {
    at('bucket', -0.25, 0.25, 0, color);
    at('bucket', 0.12, 0.42, 0, color);
    at('bucket', -0.5, 0.55, 0, '#f3f1ec', false);
    if (!small) {
      at('ladder', 0.45, -0.35, 0.6);
      at('roller', 0.72, -0.5, 2.2, color);
    }
  } else if (stage === STEP.pol && !FLOORS[style.floor].wet) {
    at('planks', room.w * 0.18, 0.2, 0.25, floorMat(style));
    at('toolbox', room.w * 0.18 - 0.2, -0.45, 0.1);
  } else if (stage === STEP.eshik && room.type !== 'bathroom') {
    at('toolbox', 0, 0.2, 0.5);
  }
}

export function floorMat({ floor, floorTone, grout }) {
  const { color, texture, tile, rough = null } = FLOORS[floor];
  return tile ? tileMat(tile, { tone: floorTone, grout }) : mat(color, { map: texture, rough });
}
export const tileOf = (room, style) => (room.type !== 'bathroom' ? floorMat(style)
  : tileMat(style.tile, { tone: style.tone, grout: style.grout, surface: style.surface, tint: style.wall }));

// ---------- Simlar va quvurlar ----------

function electric(plan, design, floor, step = null) {
  const k = kit();
  const net = wiring(plan, design)[floor];
  const tone = { kuch: mat('#d97a2c', { rough: 0.6 }), chiroq: mat('#e8e9e6', { rough: 0.6 }) };
  const each = (r, m, lines = net.lines) => { for (const l of lines) l.points.slice(1).forEach((b, i) => rod(k, l.points[i], b, r, typeof m === 'function' ? m(l) : m, 6)); };
  const cut = net.lines.filter((l) => l.kind === 'kuch' || l.points[0][1] < 1).map((l) => (l.kind === 'kuch' ? l : { ...l, points: l.points.slice(0, 2) }));
  if (step === 'chizma') each(0.007, mat('#2456c4', { rough: 0.9 }));
  else if (step === 'shtroba') each(0.024, mat('#4a443c', { rough: 1 }), cut);
  else for (const l of net.lines) l.points.slice(1).forEach((b, i) => rod(k, l.points[i], b, l.kind === 'kuch' ? 0.013 : 0.01, tone[l.kind], 8));
  if (step === 'chizma') {
    const mark = mat('#c6352f', { rough: 0.9 });
    for (const p of [...net.sockets, ...net.switches]) {
      for (const [a, b] of [[-0.05, -0.05], [-0.05, 0.05]]) {
        const [dx, dz] = p.side === 'n' || p.side === 's' ? [a, 0] : [0, a];
        rod(k, [p.x + dx, p.h + b, p.y + dz], [p.x - dx, p.h - b, p.y - dz], 0.006, mark, 6);
      }
    }
    return merge(k.group);
  }
  if (step === 'kabel') return merge(k.group);
  const box = step === 'shtroba' ? mat('#4a443c', { rough: 1 }) : mat('#2c6fb0', { rough: 0.5 });
  const turned = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] };
  for (const p of [...net.sockets, ...net.switches]) {
    const [nx, nz] = turned[p.side];
    rod(k, [p.x - nx * 0.018, p.h, p.y - nz * 0.018], [p.x + nx * 0.012, p.h, p.y + nz * 0.012], 0.036, box, 20);
    rod(k, [p.x + nx * 0.012, p.h, p.y + nz * 0.012], [p.x + nx * 0.014, p.h, p.y + nz * 0.014], 0.03, mat('#14202c'), 20);
  }
  if (net.panel && step === null) {
    const { x, y, side } = net.panel;
    const [nx, nz] = turned[side];
    const g = put(k, x + nx * 0.03, 1.45, y + nz * 0.03, Math.atan2(nx, nz));
    g.slab(0.34, 0.46, 0.09, 0, 0, 0, mat('#f1f2f0', { rough: 0.35 }), 0.01);
    for (const r of [0.08, 0.26]) {
      g.box(0.28, 0.11, 0.01, 0, r, 0.046, mat('#d5d8d8'));
      for (let i = 0; i < 6; i++) {
        g.box(0.034, 0.09, 0.014, -0.105 + i * 0.042, r + 0.01, 0.052, mat('#fafafa'));
        g.box(0.014, 0.03, 0.018, -0.105 + i * 0.042, r + 0.04, 0.06, mat(i ? '#2a2d30' : '#2f6fb3'));
      }
    }
  }
  return merge(k.group);
}

function plumbing(plan, design, floor, step = null) {
  const k = kit();
  const net = piping(plan, design)[floor];
  const tone = { sovuq: mat('#2b6fc2', { rough: 0.4 }), issiq: mat('#c6352f', { rough: 0.4 }), oqova: mat('#8d9296', { rough: 0.45 }) };
  const brass = mat('#c5a052', { rough: 0.3, metal: 1 });
  const water = step !== 'oqova';
  for (const l of net.lines) {
    if (!water && l.kind !== 'oqova') continue;
    const r = l.thick || 0.0125;
    l.points.slice(1).forEach((b, i) => rod(k, l.points[i], b, r, tone[l.kind], 14));
    for (const p of l.points) k.ball(r * 1.25, p[0], p[1], p[2], l.kind === 'oqova' ? tone.oqova : brass);
  }
  for (const { x, y, room } of net.risers) {
    const r = plan.floors[floor].rooms.find((v) => v.id === room);
    const [sx, sz] = [x < r.x + r.w / 2 ? 1 : -1, y < r.y + r.d / 2 ? 1 : -1];
    rod(k, [x + sx * 0.05, 0, y + sz * 0.05], [x + sx * 0.05, WALL_H, y + sz * 0.05], 0.055, tone.oqova, 24);
    for (const h of [0.35, 1.6]) rod(k, [x + sx * 0.05, h, y + sz * 0.05], [x + sx * 0.05, h + 0.07, y + sz * 0.05], 0.064, tone.oqova, 24);
    if (water) for (const [i, kind] of ['sovuq', 'issiq'].entries()) {
      const px = x + sx * (0.17 + i * 0.08);
      rod(k, [px, 0, y], [px, WALL_H, y], 0.016, tone[kind], 14);
      k.ball(0.03, px, 1.05, y, brass);
      rod(k, [px, 1.05, y], [px, 1.05, y + sz * 0.05], 0.008, chrome());
      k.slab(0.055, 0.014, 0.014, px, 1.045, y + sz * 0.055, tone[kind], 0.005);
    }
  }
  return merge(k.group);
}

/** Yerda yotgan egiluvchan quvur: bitta yaxlit shakl. points - [x, z]. */
function hose(points, r, y) {
  const sides = 6;
  const [pos, nor, uv, index] = [[], [], [], []];
  points.forEach((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const unit = (q, w) => { const l = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1; return [(w[0] - q[0]) / l, (w[1] - q[1]) / l]; };
    const [u, v] = [unit(a, p), unit(p, b)];
    const [s, t] = i === 0 ? [v, v] : i === points.length - 1 ? [u, u] : [u, v];
    let [nx, nz] = [-(s[1] + t[1]), s[0] + t[0]];
    const l = Math.hypot(nx, nz) || 1;
    [nx, nz] = [nx / l, nz / l];
    const wide = Math.min(2, 1 / Math.max(0.5, nx * -s[1] + nz * s[0])); // burchakda ingichkalashmasin
    for (let e = 0; e < sides; e++) {
      const g = (e * Math.PI * 2) / sides;
      const [c, h] = [Math.cos(g), Math.sin(g)];
      pos.push(p[0] + nx * c * r * wide, y + h * r, p[1] + nz * c * r * wide);
      nor.push(nx * c, h, nz * c);
      uv.push(e / sides, i);
      if (i) {
        const [q, w] = [(i - 1) * sides + e, (i - 1) * sides + ((e + 1) % sides)];
        index.push(q, w, q + sides, w, w + sides, q + sides);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

const TURN = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] };
/** Tyopliy pol: folgali issiq saqlagich, ustida quvur qatorlari va yo'lakda kollektor. */
function warmFloor(plan, design, floor) {
  const k = kit();
  const net = heating(plan, design)[floor];
  if (!net.loops.length && !net.mats.length) return new Group();
  const foil = mat('#a29f99', { rough: 0.55, metal: 0.2 });
  const hall = net.collector?.room;
  for (const r of plan.floors[floor].rooms) {
    if (!isWarm(design, r) && r.id !== hall) continue;
    k.box(r.w, 0.006, r.d, r.x + r.w / 2, 0, r.y + r.d / 2, foil);
    // Chetidagi demfer lenta: styajka kengayganda devorni itarmaydi
    const band = mat('#3f6fa8', { rough: 0.8 });
    if (r.id !== hall) for (const [w, d, x, z] of [[r.w, 0.01, r.w / 2, 0.006], [r.w, 0.01, r.w / 2, r.d - 0.006], [0.01, r.d, 0.006, r.d / 2], [0.01, r.d, r.w - 0.006, r.d / 2]]) {
      const [cx, cz] = [r.x + x, r.y + z];
      if (!design.openings.some((o) => o.floor === floor && o.sill < 0.08 && Math.abs(o.x - cx) < w / 2 + 0.25 && Math.abs(o.y - cz) < d / 2 + 0.25)) k.box(w, 0.09, d, cx, 0, cz, band);
    }
  }
  const [hot, cold] = [mat('#d8322a', { rough: 0.45 }), mat('#2f7fe0', { rough: 0.45 })];
  for (const l of net.loops) {
    // Yarmigacha issiq suv boradi, keyin sovib qaytadi
    let sum = 0;
    const half = l.points.findIndex((p, i) => i && (sum += Math.hypot(p[0] - l.points[i - 1][0], p[1] - l.points[i - 1][1])) > l.length / 2);
    k.add(hose(l.points.slice(0, half + 1), 0.017, 0.022), hot, 0, 0, 0);
    k.add(hose(l.points.slice(half), 0.017, 0.022), cold, 0, 0, 0);
  }
  for (const m of net.mats) {
    k.add(hose(m.points, 0.01, 0.016), mat('#d2602a', { rough: 0.5 }), 0, 0, 0);
  }
  if (net.collector) {
    const { x, y, side, ports } = net.collector;
    const [nx, nz] = TURN[side];
    const g = put(k, x + nx * 0.03, 0.35, y + nz * 0.03, Math.atan2(nx, nz));
    const wide = Math.min(1.05, 0.3 + ports * 0.05);
    g.slab(wide, 0.62, 0.02, 0, 0, 0, mat('#e8eaea', { rough: 0.4 }), 0.006);
    for (const s of [-1, 1]) g.box(0.012, 0.62, 0.1, s * (wide / 2), 0, 0.04, mat('#d5d8d8', { rough: 0.4 }));
    g.box(wide, 0.012, 0.1, 0, 0.61, 0.04, mat('#d5d8d8', { rough: 0.4 }));
    const brass = mat('#c5a052', { rough: 0.3, metal: 1 });
    for (const [h, tone] of [[0.44, hot], [0.24, cold]]) {
      rod(g, [-wide / 2 + 0.05, h, 0.05], [wide / 2 - 0.05, h, 0.05], 0.017, brass, 14);
      g.ball(0.028, -wide / 2 + 0.06, h, 0.05, tone);
      for (let i = 0; i < ports; i++) {
        const px = -wide / 2 + 0.13 + i * 0.05 + (h < 0.3 ? 0.02 : 0);
        rod(g, [px, h, 0.05], [px, h + 0.05, 0.05], 0.011, tone, 10);
        rod(g, [px, -0.33, 0.05], [px, h, 0.05], 0.008, tone, 8);
      }
    }
  }
  return merge(k.group);
}

/** Bir qavatning shu bosqichdagi ishlari va asboblari. */
export function siteFloor(plan, design, floor, stage, step = null) {
  const g = new Group();
  if (Math.floor(stage) === STEP.elektrik) g.add(electric(plan, design, floor, step));
  if (Math.floor(stage) === STEP.santexnik) {
    g.add(plumbing(plan, design, floor, step));
    if (step === null || step === 'isitish') g.add(warmFloor(plan, design, floor));
  }
  if (stage === STEP.suvoq && step) g.add(warmFloor(plan, design, floor)); // styajka ostida qoladi
  const k = kit();
  if (stage >= STEP.gisht && stage < STEP.suvoq && !['qator', 'tokcha'].includes(step)) {
    // Rom va eshik ustidagi beton to'sinlar
    for (const o of design.openings.filter((v) => v.floor === floor)) {
      const [w, d] = o.dir === 'h' ? [o.width + 0.4, o.thick + 0.012] : [o.thick + 0.012, o.width + 0.4];
      k.box(w, 0.16, d, o.x, o.sill + o.height + 0.002, o.y, raw.concrete(true));
    }
  }
  if (step === 'kopik') {
    // Rom atrofidagi montaj ko'pigi
    const foam = mat('#e6cf8a', { map: 'suvoq', yard: true });
    for (const o of design.openings.filter((v) => v.floor === floor && v.kind === 'window')) {
      const bit = (t, y, a, b) => k.box(o.dir === 'h' ? a : 0.1, b, o.dir === 'h' ? 0.1 : a, o.x + (o.dir === 'h' ? t : 0), o.sill + y, o.y + (o.dir === 'h' ? 0 : t), foam);
      for (let t = -o.width / 2; t < o.width / 2; t += 0.18) for (const y of [-0.025, o.height - 0.03]) bit(t + 0.09, y, 0.17, 0.05);
      for (let y = 0; y < o.height; y += 0.18) for (const s of [-1, 1]) bit(s * (o.width / 2), y, 0.05, 0.17);
    }
  }
  if (stage === STEP.suvoq && step !== 'grunt') {
    // Mayoqlar: suvoqchi shular bo'ylab tekislaydi
    const steel = mat('#d2d6d8', { rough: 0.3, metal: 1 });
    for (const r of plan.floors[floor].rooms) {
      if (r.type === 'stairs') continue;
      for (let x = r.x + (step === 'mayoq' ? 0.35 : r.w * 0.6); x < r.x + r.w - 0.1; x += 1.2) for (const z of [r.y + 0.008, r.y + r.d - 0.008]) {
        if (!design.openings.some((o) => o.floor === floor && Math.abs(o.x - x) < o.width / 2 + 0.05 && Math.abs(o.y - z) < 0.5)) k.box(0.02, WALL_H - 0.1, 0.012, x, 0.05, z, steel);
      }
    }
  }
  for (const r of plan.floors[floor].rooms) tools(k, stage, r, design.rooms[r.id], step);
  g.add(merge(k.group));
  return g;
}

// ---------- Tashqarida ----------

/** Havoza: old va o'ng tomonda. */
function scaffold(k, w, d, height) {
  const steel = mat('#5d7f9c', { rough: 0.45, metal: 0.6, yard: true });
  const board = raw.pine();
  const levels = Math.max(1, Math.round((height - 0.8) / 1.9));
  const run = (length, place) => {
    const n = Math.max(2, Math.round(length / 2.2));
    const step = length / n;
    const line = (a, b) => rod(k, place(...a), place(...b), 0.022, steel, 8);
    for (let i = 0; i <= n; i++) {
      for (const o of [0.25, 1]) line([i * step, 0, o], [i * step, levels * 1.9 + 1, o]);
      for (let y = 1; y <= levels; y++) line([i * step, y * 1.9, 0.25], [i * step, y * 1.9, 1]);
      if (i < n) for (let y = 0; y < levels; y++) if ((i + y) % 2 === 0) line([i * step, y * 1.9, 1], [(i + 1) * step, (y + 1) * 1.9, 1]);
    }
    for (let y = 1; y <= levels; y++) {
      for (const h of [0, 0.5, 1]) line([0, y * 1.9 + h, 1], [length, y * 1.9 + h, 1]);
      line([0, y * 1.9, 0.25], [length, y * 1.9, 0.25]);
      for (const o of [0.42, 0.63, 0.84]) {
        const [a, b] = [place(0, 0, o), place(length, 0, o)];
        k.box(Math.max(0.19, Math.abs(b[0] - a[0])), 0.04, Math.max(0.19, Math.abs(b[2] - a[2])), (a[0] + b[0]) / 2, y * 1.9 + 0.02, (a[2] + b[2]) / 2, board);
      }
    }
  };
  run(w, (t, y, o) => [t, y, d + o]);
}

/** Uy tashqarisidagi qurilish ko'rinishi. lot - yer o'lchami. */
export function siteYard(plan, design, stage, lot, step = null) {
  const k = kit();
  const { w, d, x: hx, y: hz } = plan.house;
  const height = 0.3 + STOREY * (plan.floors.length - 1) + WALL_H;
  if (stage === STEP.hovli) {
    gardenWork(k, plan, lot, step);
    return merge(k.group);
  }
  if ((stage === STEP.gisht && !['qator', 'tokcha'].includes(step)) || stage === STEP.fasad) scaffold(k, w, d, step === 'tosin' ? Math.min(height, 3.1) : height);
  // Bo'sh joyi eng keng tomonga material qo'yiladi
  const free = { s: lot.d - hz - d, n: hz, e: lot.w - hx - w, w: hx };
  const side = Object.entries(free).filter(([key]) => key !== 's' || ![STEP.gisht, STEP.fasad].includes(stage) || free.s > 4).sort((a, b) => b[1] - a[1])[0][0];
  const gap = side === 's' && [STEP.gisht, STEP.fasad].includes(stage) ? 2.4 : Math.min(2, free[side] / 2);
  const long = side === 'n' || side === 's' ? w : d;
  const spot = (t) => ({ s: [t, d + gap], n: [t, -gap], e: [w + gap, t], w: [-gap, t] }[side]);
  const at = (name, q, ...rest) => {
    const [x, z] = spot(long * q);
    props[name](put(k, x, 0, z, side === 'n' || side === 's' ? 0 : Math.PI / 2), ...rest);
  };
  if (free[side] > 1.8) {
    if (stage >= 0 && stage <= STEP.gisht) {
      at('mixer', 0.72);
      at('sand', 0.9);
    }
    if (step === 'armatura' || step === 'xandaq') at('sand', 0.3);
    if (step === 'stropila' || step === 'reyka') {
      const [x, z] = spot(long * 0.35);
      const g = put(k, x, 0, z, side === 'n' || side === 's' ? 0 : Math.PI / 2);
      for (let i = 0; i < 12; i++) g.box(3.6, 0.09, 0.09, 0, Math.floor(i / 4) * 0.1, (i % 4) * 0.12, raw.pine());
    }
    if (stage === STEP.gisht) for (const q of [0.12, 0.26, 0.4]) at('bricks', q, design.house.wallKind);
  }
  if (stage === STEP.akfa && step === 'ornatish') {
    // Navbat kutayotgan romlar devorga suyab qo'yilgan
    const waiting = design.openings.filter((o) => o.kind === 'window').filter((_, i) => i % 2).slice(0, 4);
    let t = 0.8;
    for (const o of waiting) {
      if (t + o.width > w - 0.3) break;
      const g = buildWindow(o, design.house.frame);
      const holder = new Group();
      holder.add(g);
      holder.position.set(t + o.width / 2, 0.05, d + 0.42);
      holder.rotation.x = -0.16;
      k.group.add(holder);
      t += o.width + 0.3;
    }
  }
  if (stage === STEP.poydevor && step === 'xandaq') trench(k, plan);
  else if (stage === STEP.poydevor && step !== 'belgi') foundation(k, plan, step);
  if (stage < STEP.poydevor || step === 'belgi') stakes(k, plan);
  return merge(k.group);
}

/** Bo'sh yer: bo'lajak uy o'rni qoziq va arqon bilan belgilangan. */
function stakes(k, plan) {
  const { w, d } = plan.house;
  const pine = raw.pine();
  const rope = mat('#d9d2c0', { rough: 0.9, yard: true });
  const line = (x0, z0, x1, z1) => rod(k, [x0, 0.34, z0], [x1, 0.34, z1], 0.006, rope, 6);
  for (const [x, z] of [[0, 0], [w, 0], [w, d], [0, d]]) k.box(0.05, 0.45, 0.05, x, 0, z, pine);
  line(0, 0, w, 0);
  line(w, 0, w, d);
  line(w, d, 0, d);
  line(0, d, 0, 0);
  // Xonalar chegarasi ohak bilan chizilgan
  const chalk = mat('#ece8dd', { rough: 1, yard: true });
  for (const r of plan.floors[0].rooms) {
    for (const z of [r.y, r.y + r.d]) k.box(r.w, 0.012, 0.07, r.x + r.w / 2, 0, z, chalk);
    for (const x of [r.x, r.x + r.w]) k.box(0.07, 0.012, r.d, x, 0, r.y + r.d / 2, chalk);
  }
}

/** Qazilgan xandaq: devorlar tagi ochiq, tuprog'i yonida uyulgan. */
function trench(k, plan) {
  const { w, d } = plan.house;
  const pit = mat('#2b2119', { rough: 1, yard: true });
  const soil = mat('#6d5641', { map: 'suvoq', yard: true, grain: false });
  const run = (x0, z0, x1, z1, wide) => {
    const flat = z0 === z1;
    const long = Math.max(x1 - x0, z1 - z0);
    k.box(flat ? long + wide : wide, 0.012, flat ? wide : long + wide, (x0 + x1) / 2, 0, (z0 + z1) / 2, pit);
  };
  const o = 0.2;
  for (const z of [o, d - o]) run(o, z, w - o, z, 0.6);
  for (const x of [o, w - o]) run(x, o, x, d - o, 0.6);
  for (const r of plan.floors[0].rooms) {
    if (r.y + r.d < d - 0.45) run(r.x, r.y + r.d + 0.1, r.x + r.w, r.y + r.d + 0.1, 0.45);
    if (r.x + r.w < w - 0.45) run(r.x + r.w + 0.1, r.y, r.x + r.w + 0.1, r.y + r.d, 0.45);
  }
  // Tashqarida uzun tuproq uyumi
  const heap = (x, z, i) => k.lathe([[0.62, 0], [0.5, 0.1], [0.28, 0.27], [0, 0.36 + (i % 3) * 0.05]], x, 0, z, soil);
  let i = 0;
  for (let x = 0.2; x < w; x += 0.62) heap(x, d + 0.85 + (i % 2) * 0.1, i++);
  for (let z = 0.2; z < d; z += 0.62) heap(w + 0.85 + (i % 2) * 0.1, z, i++);
  // Belkurak
  rod(k, [w * 0.3, 0.3, d + 0.8], [w * 0.3 + 0.35, 1.35, d + 0.6], 0.018, raw.pine());
  k.slab(0.22, 0.28, 0.012, w * 0.3 - 0.03, 0.12, d + 0.82, mat('#8d9296', { rough: 0.4, metal: 0.8, yard: true }), 0.004);
}

/** Hovli ishlari: arqon va qoziqlar, keyin ariqchaga yotqizilgan quvur va kabel. */
function gardenWork(k, plan, lot, step) {
  const { x: hx, y: hz, w, d } = plan.house;
  const [x0, z0, x1, z1] = [-hx + 0.7, -hz + 0.7, lot.w - hx - 0.7, lot.d - hz - 0.7];
  if (step === 'tekislash') {
    const rope = mat('#d9d2c0', { rough: 0.9, yard: true });
    const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    pts.forEach(([x, z], i) => {
      const [a, b] = pts[(i + 1) % 4];
      k.box(0.05, 0.5, 0.05, x, 0, z, raw.pine());
      rod(k, [x, 0.38, z], [a, 0.38, b], 0.006, rope, 6);
    });
    props.sand(put(k, x1 - 1.4, 0, z1 - 1.4));
    return;
  }
  if (step !== 'quvur') return;
  const [ditch, pipe, cable] = [mat('#33271d', { rough: 1, yard: true }), mat('#1d3f6e', { rough: 0.5, yard: true }), mat('#c6352f', { rough: 0.5, yard: true })];
  const line = (a, b, u, v) => {
    const flat = a[1] === b[1];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    k.box(flat ? long : 0.32, 0.008, flat ? 0.32 : long, (a[0] + b[0]) / 2, 0.006, (a[1] + b[1]) / 2, ditch);
    for (const [q, m] of [[-0.06, pipe], [0.07, cable]]) rod(k, [a[0] + (flat ? 0 : q), 0.035, a[1] + (flat ? q : 0)], [b[0] + (flat ? 0 : q), 0.035, b[1] + (flat ? q : 0)], m === pipe ? 0.022 : 0.011, m, 8);
  };
  line([x0, z0], [x1, z0]);
  line([x0, z0], [x0, z1]);
  line([x1, z0], [x1, z1]);
  if (lot.d - hz - d > 2) line([x0, d + 1.2], [x1, d + 1.2]);
  // Sug'orish boshchalari
  for (let z = z0 + 1; z < z1; z += 2.6) for (const x of [x0, x1]) {
    rod(k, [x, 0.03, z], [x, 0.2, z], 0.018, mat('#17181a', { yard: true }), 12);
    rod(k, [x, 0.2, z], [x, 0.23, z], 0.03, mat('#3f7a3a', { yard: true }), 14);
  }
}

function foundation(k, plan, step = null) {
  const { w, d } = plan.house;
  const bar = mat('#7a4a35', { rough: 0.7, metal: 0.4, yard: true });
  const soil = new PlaneGeometry(w + 1, d + 1);
  const uv = soil.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (w + 1), uv.getY(i) * (d + 1));
  const ground = k.add(soil, mat('#80603f', { map: 'suvoq', yard: true }), w / 2, 0.02, d / 2, -Math.PI / 2);
  ground.userData.uvReady = true;
  const stick = (x, z) => k.box(0.014, 0.5, 0.014, x, 0.3, z, bar);
  const line = (x0, z0, x1, z1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.55));
    for (let i = 0; i <= n; i++) stick(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
    for (const y of [0.42, 0.68]) rod(k, [x0, y, z0], [x1, y, z1], 0.007, bar, 6);
  };
  for (const o of [0.1, 0.3]) {
    line(o, o, w - o, o);
    line(o, d - o, w - o, d - o);
    line(o, o, o, d - o);
    line(w - o, o, w - o, d - o);
  }
  if (step === 'qotish') {
    // Qolip olingan, ustiga plyonka yopilib suv sepiladi
    props.bucket(put(k, w * 0.4, 0, d + 0.7), '#6fa3c4');
    return;
  }
  // Qolip taxtalari
  const board = raw.pine();
  for (const [x, z, a, b] of [[w / 2, d + 0.03, w + 0.1, 0.03], [w + 0.03, d / 2, 0.03, d + 0.1], [-0.03, d / 2, 0.03, d + 0.1]]) {
    for (const y of [0.01, 0.17]) k.box(a, 0.15, b, x, y, z, board);
    const n = Math.round(Math.max(a, b) / 1.2);
    for (let i = 0; i <= n; i++) {
      const t = (i / n - 0.5) * (Math.max(a, b) - 0.1);
      k.box(0.05, 0.5, 0.05, a > b ? x + t : x + Math.sign(x) * 0.04, 0, a > b ? z + 0.04 : z + t, board);
    }
  }
}

/**
 * Tomning ochiq turgan yog'ochi. at(l, s, y) - tom o'qlari.
 * near - ko'cha tomondagi nishab ham, whole - butun uzunligi (aks holda old nishabning o'ng yarmi).
 */
export function rafters(k, { L, S, h, y0, hip, at, whole = false, battens = true }) {
  const m = raw.pine();
  for (const near of whole ? [0, 1] : [1]) {
    const to = (l, s, y) => at(l, near ? s : S - s, y);
    for (let l = whole ? 0.1 : L / 2 + 0.1; l < L - 0.05; l += 0.75) {
      const run = hip ? Math.min(S / 2, L - l, l) : S / 2;
      if (run < 0.3) continue;
      rod(k, to(l, S - 0.05, y0 + 0.03), to(l, S - run, y0 + (h * run) / (S / 2) - 0.08), 0.055, m, 4);
    }
    if (battens) for (let q = 0.03; q < 0.97; q += 0.09) {
      const end = hip ? L - (S / 2) * q : L;
      rod(k, to(whole ? L - end : L / 2, S - (S / 2) * q, y0 + h * q + 0.015), to(end, S - (S / 2) * q, y0 + h * q + 0.015), 0.024, m, 4);
    }
  }
  if (!whole) return;
  // Tepa to'sin va qiya burchaklar
  const inset = hip ? S / 2 : 0.05;
  rod(k, at(inset, S / 2, y0 + h - 0.06), at(L - inset, S / 2, y0 + h - 0.06), 0.07, m, 4);
  if (hip) {
    for (const [l, s] of [[0.05, 0.05], [0.05, S - 0.05], [L - 0.05, 0.05], [L - 0.05, S - 0.05]]) rod(k, at(l, s, y0 + 0.02), at(l < L / 2 ? inset : L - inset, S / 2, y0 + h - 0.06), 0.07, m, 4);
    for (let s = 0.75; s < S - 0.3; s += 0.75) {
      const run = Math.min(s, S - s);
      for (const e of [0, 1]) rod(k, at(e ? L - 0.05 : 0.05, s, y0 + 0.03), at(e ? L - run : run, s, y0 + (h * run) / (S / 2) - 0.08), 0.055, m, 4);
    }
  }
}
