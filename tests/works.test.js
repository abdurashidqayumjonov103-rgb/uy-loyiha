import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';
import { FLOORS, TILES, ITEMS } from '../js/catalog.js';
import { createDesign, checkDesign } from '../js/design.js';
import { WORKS, wiring, piping, present } from '../js/works.js';
import { bill } from '../js/cost.js';
import { WALL_H } from '../js/geometry.js';

const inputs = [
  { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 },
  { lotW: 20, lotD: 20, houseSotix: 1.2, floors: 2, bedrooms: 5, bathrooms: 2 },
  { lotW: 12, lotD: 50, houseSotix: 1.2, floors: 2, bedrooms: 3, bathrooms: 2 },
];
const cases = inputs.flatMap((input) => {
  const res = generatePlans(input);
  return res.ok ? res.plans.map((plan) => ({ plan, input, design: createDesign(plan, input) })) : [];
});

test('sim va quvurlar xonadan chiqmaydi, burchakdan burchakka to\'g\'ri boradi', () => {
  assert.ok(cases.length > 4);
  for (const { plan, design } of cases) {
    for (const net of [wiring(plan, design), piping(plan, design)]) {
      net.forEach((n, k) => {
        assert.ok(n.lines.length);
        for (const l of n.lines) {
          l.points.forEach((p, i) => {
            assert.ok(p.every(Number.isFinite) && p[1] >= 0 && p[1] <= WALL_H);
            assert.ok(plan.floors[k].rooms.some((r) => p[0] >= r.x && p[0] <= r.x + r.w && p[2] >= r.y && p[2] <= r.y + r.d));
            if (i) assert.ok(p.filter((v, j) => Math.abs(v - l.points[i - 1][j]) > 1e-6).length <= 1, 'qiya chiziq');
          });
        }
      });
    }
  }
});

test("oqova quvuri eshikni kesib o'tmaydi", () => {
  for (const { plan, design } of cases) {
    piping(plan, design).forEach((n, k) => {
      const doors = design.openings.filter((o) => o.kind === 'door' && o.floor === k);
      for (const l of n.lines.filter((v) => v.kind === 'oqova')) {
        l.points.slice(1).forEach((b, i) => {
          const a = l.points[i];
          for (const o of doors) {
            const [t, c] = o.dir === 'h' ? [0, 2] : [2, 0];
            const [ot, oc] = o.dir === 'h' ? [o.x, o.y] : [o.y, o.x];
            const near = Math.abs(a[c] - oc) < 0.3 && Math.abs(b[c] - oc) < 0.3;
            assert.ok(!(near && Math.min(a[t], b[t]) < ot && Math.max(a[t], b[t]) > ot), `${plan.id} ${o.id}`);
          }
        });
      }
    });
  }
});

test('har bir usta uchun hisob chiqadi', () => {
  for (const { plan, input, design } of cases) {
    for (const w of WORKS) {
      const rows = bill(plan, design, w.id, input);
      assert.ok(rows.length, w.id);
      for (const r of rows) assert.ok(r.name && r.unit && Number.isFinite(r.qty) && r.qty > 0, `${w.id} ${r.name} ${r.qty}`);
    }
  }
});

test('hisob mantiqan to\'g\'ri', () => {
  const { plan, design } = cases[0];
  const get = (id, name) => bill(plan, design, id).find((r) => r.name.startsWith(name)).qty;
  assert.equal(get('akfa', 'Romlar soni'), design.openings.filter((o) => o.kind === 'window').length);
  const wet = plan.floors[0].rooms.filter((r) => FLOORS[design.rooms[r.id].floor].wet).reduce((s, r) => s + r.w * r.d, 0);
  assert.ok(Math.abs(get('kafel', 'Kafel pol') - wet) < 1e-6);
  // Bir qavatli 200 m² uy: bir necha o'n ming g'isht
  assert.ok(get('gisht', 'Pishiq') > 15000 && get('gisht', 'Pishiq') < 90000);
});

test("bosqichda faqat shu paytgacha o'rnatilgan narsa ko'rinadi", () => {
  assert.equal(present('divan', 5), false);
  assert.equal(present('vanna', 5), true);
  assert.equal(present('divan', null), true);
  assert.equal(present('daraxt', 0), true);
  assert.ok(Object.keys(ITEMS).every((t) => present(t, WORKS.length - 1)));
});

test('kafelsiz eski loyiha ochiladi, notanish kafel rad etiladi', () => {
  const { plan, input, design } = cases[0];
  const old = structuredClone(design);
  for (const r of Object.values(old.rooms)) { delete r.tile; delete r.finish; }
  assert.deepEqual(checkDesign(plan, input, old).rooms, design.rooms);
  const bad = structuredClone(design);
  Object.values(bad.rooms)[0].tile = 'yoq';
  assert.equal(checkDesign(plan, input, bad), null);
  for (const f of Object.values(FLOORS)) if (f.tile) assert.ok(TILES[f.tile]);
});
