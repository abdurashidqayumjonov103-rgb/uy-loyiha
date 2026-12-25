import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans, USES } from '../js/layout.js';
import { ITEMS, PATHS, LAWNS } from '../js/catalog.js';
import { footprint, overlaps, roomAt } from '../js/geometry.js';
import { furnishYard, yardPaths, GARDENS } from '../js/furnish.js';
import { createDesign, scratchDesign, checkDesign, designKey, setUse, applyGarden, syncUses, autoFurnish, moveDesign } from '../js/design.js';
import { bill, report, priceOf } from '../js/cost.js';
import { audit, missing } from '../js/ready.js';
import { STEP, WORKS } from '../js/works.js';

const base = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 };
const all = { boiler: true, laundry: true, rooms: ['kabinet', 'sport'], garage: 1, pool: true };
const lots = [base, { ...base, houseSotix: 1.2, floors: 2 }, { ...base, lotW: 12, lotD: 50, houseSotix: 1.5, floors: 2 }, { ...base, lotW: 10, houseSotix: 0.8, bedrooms: 2 }, { ...base, lotW: 40, lotD: 40, houseSotix: 3 }];
const copy = (v) => JSON.parse(JSON.stringify(v));
const cases = lots.flatMap((lot) => [all, { ...all, garage: 2, laundry: false, rooms: [] }, { ...all, garage: 0 }].flatMap((w) => {
  const input = { ...lot, ...w };
  const res = generatePlans(input);
  return res.ok ? res.plans.map((plan) => ({ input, plan })) : [];
}));

test("so'ralgan qo'shimcha xonalar har rejada bor", () => {
  assert.ok(cases.length > 15);
  for (const { plan, input } of cases) {
    const rooms = plan.floors.flatMap((f) => f.rooms);
    assert.equal(rooms.filter((r) => r.type === 'boiler').length, 1);
    assert.equal(rooms.filter((r) => r.type === 'laundry').length, input.laundry ? 1 : 0);
    for (const u of input.rooms) assert.ok(rooms.some((r) => r.use === u && r.name === USES[u].name), u);
  }
});

test("hovlidagi narsalar yerdan chiqmaydi, uy va bir-biriga tegmaydi", () => {
  for (const { plan, input } of cases) {
    const { house } = plan;
    const roads = yardPaths(plan, input).paths;
    for (const kind of Object.keys(GARDENS)) {
      const list = furnishYard(plan, input, kind);
      const boxes = list.map(footprint);
      boxes.forEach((b, i) => {
        const name = `${kind} ${list[i].type}`;
        assert.ok(b.x >= -house.x - 1e-6 && b.y >= -house.y - 1e-6 && b.x + b.w <= input.lotW - house.x + 1e-6 && b.y + b.d <= input.lotD - house.y + 1e-6, name);
        assert.ok(!overlaps(b, { x: 0, y: 0, w: house.w, d: house.d }), name);
        if (/hovuz|spa/i.test(list[i].type)) for (const p of roads) assert.ok(!overlaps(b, p), name);
        boxes.slice(i + 1).forEach((c, k) => assert.ok(!overlaps(b, c), `${name} va ${list[i + 1 + k].type}`));
      });
    }
  }
});

test("garaj va basseyn tayyor hovlining hammasida saqlanadi", () => {
  const input = { ...base, houseSotix: 1.2, floors: 2, ...all };
  for (const plan of generatePlans(input).plans) {
    const d = createDesign(plan, input);
    for (const kind of Object.keys(GARDENS)) {
      applyGarden(plan, input, d, kind);
      assert.ok(d.items.some((i) => i.type === 'garaj') && d.items.some((i) => /hovuz|spa/i.test(i.type)), kind);
      assert.ok(checkDesign(plan, input, copy(d)), kind);
    }
  }
});

test("xona vazifasi almashsa, nomi va mebeli ham almashadi", () => {
  const input = { ...base, ...all, rooms: ['kabinet'] };
  const [plan] = generatePlans(input).plans;
  const d = createDesign(plan, input);
  const room = plan.floors.flatMap((f) => f.rooms).find((r) => r.use === 'kabinet');
  const seen = new Set();
  for (const u of Object.keys(USES)) {
    setUse(plan, input, d, room.id, u);
    assert.equal(room.name, USES[u].name);
    const types = d.items.filter((i) => i.floor === 0 && roomAt(plan.floors[0], i.x, i.y) === room).map((i) => i.type).sort();
    assert.ok(types.length > 1, u);
    seen.add(types.join());
  }
  assert.ok(seen.size >= 6);
  room.name = 'x';
  syncUses(plan, d);
  assert.equal(room.name, USES.kino.name);
});

test('eski saqlangan loyiha ochiladi: kaliti, bitgan uyi va hovlisi buzilmaydi', () => {
  const [plan] = generatePlans(base).plans;
  assert.equal(designKey(plan, base), `20|20|2|1|3|1|${plan.id}`);
  assert.equal(designKey(plan, base), designKey(plan, { ...base, boiler: false, laundry: false, rooms: [], garage: 0, pool: false }));
  assert.notEqual(designKey(plan, base), designKey(plan, { ...base, pool: true }));
  const old = copy(createDesign(plan, base));
  Object.assign(old, { look: 2, built: 13 });
  delete old.garden;
  delete old.house.path;
  delete old.house.lawn;
  const back = checkDesign(plan, base, old);
  assert.equal(back.built, WORKS.length);
  assert.equal(back.garden, 'oddiy');
  assert.ok(PATHS[back.house.path] && LAWNS[back.house.lawn]);
  assert.equal(checkDesign(plan, base, { ...copy(old), garden: 'yoq' }), null);
});

test("hovli hisobi: garaj, basseyn, yo'lak va maysa narxi bor", () => {
  for (const { plan, input } of cases) {
    const d = createDesign(plan, input);
    const rows = bill(plan, d, 'hovli', input);
    for (const r of rows.filter((v) => v.key)) assert.ok(priceOf(r.key).low > 0, r.key);
    const r = report(plan, input, d);
    const yard = r.stages.find((s) => s.id === 'hovli');
    assert.ok(yard.cost.all[0] > 0 && yard.cost.all[1] >= yard.cost.all[0]);
  }
  for (const t of Object.keys(ITEMS)) if (ITEMS[t].place === 'yard' && !['garaj', 'ikkiGaraj', 'hovuz', 'kattaHovuz', 'mashina'].includes(t)) assert.ok(priceOf(`i_${t}`).low > 0, t);
});

test("nima yetishmaydi: bo'sh uyda ko'p, jihozlangach kamayadi", () => {
  const input = { ...base, houseSotix: 1.6, ...all };
  const [plan] = generatePlans(input).plans;
  const d = scratchDesign(plan, input);
  const before = missing(audit(plan, input, d));
  autoFurnish(plan, input, d);
  const left = audit(plan, input, d).flatMap((g) => g.rows).filter((r) => !r.ok);
  assert.ok(before > left.length + 5);
  for (const r of left) {
    assert.ok(r.want || r.heat || r.add.types.every((t) => ITEMS[t]), r.name);
  }
  for (const { plan: p, input: i } of cases) audit(p, i, createDesign(p, i));
  assert.equal(STEP.hovli, WORKS.length - 1);
});

test("bitgan uyga xona qo'shilsa, tanlangan ko'rinishi saqlanadi", () => {
  const input = { ...base, ...all, laundry: false };
  const old = createDesign(generatePlans(input).plans[0], input);
  old.house.path = 'gisht';
  old.garden = 'milliy';
  old.rooms['living-1'].wall = '#123456';
  const more = { ...input, laundry: true };
  for (const plan of generatePlans(more).plans) {
    const d = moveDesign(plan, more, old);
    assert.equal(d.house.path, 'gisht');
    assert.equal(d.garden, 'milliy');
    assert.equal(d.rooms['living-1'].wall, '#123456');
    assert.equal(d.built, old.built);
    assert.ok(d.items.some((i) => i.type === 'kirTumba' || i.type === 'dazmol'));
  }
});
