import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';
import { createDesign, scratchDesign, checkDesign, applyStyle, autoFurnish } from '../js/design.js';
import { ITEMS, FLOORS, TILES, FINISHES, FACADES, ROOFS, TAPS, STEPS, RAILS, RUNNERS, SURFACES, GROUTS, toneOf } from '../js/catalog.js';
import { WALLS, warmth } from '../js/blocks.js';
import { heating, heatTable, isWarm, HEATS } from '../js/heating.js';
import { WORKS } from '../js/works.js';
import { STYLES } from '../js/styles.js';
import { PRICES, bill, report, money, priceOf, total, compareWalls, asText, asCsv, isPriceKey, forecast } from '../js/cost.js';

const inputs = [
  { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 },
  { lotW: 20, lotD: 20, houseSotix: 1.2, floors: 2, bedrooms: 5, bathrooms: 2 },
  { lotW: 12, lotD: 50, houseSotix: 1.2, floors: 2, bedrooms: 3, bathrooms: 2 },
  { lotW: 10, lotD: 20, houseSotix: 0.8, floors: 1, bedrooms: 2, bathrooms: 1 },
];
const cases = inputs.flatMap((input) => {
  const res = generatePlans(input);
  return res.ok ? res.plans.map((plan) => ({ plan, input, design: createDesign(plan, input) })) : [];
});
const copy = (d) => JSON.parse(JSON.stringify(d));

test("tyopliy pol quvuri hamma tanlangan xonada, devorni faqat eshikdan kesib o'tadi", () => {
  for (const { plan, design } of cases) {
    heating(plan, design).forEach((n, k) => {
      const f = plan.floors[k];
      const warm = f.rooms.filter((r) => isWarm(design, r)).map((r) => r.id).sort();
      assert.deepEqual([...new Set(n.loops.map((l) => l.room))].sort(), warm);
      const doors = design.openings.filter((o) => o.floor === k && o.kind === 'door');
      const inRoom = (x, y) => f.rooms.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.d);
      const inDoor = (x, y) => doors.some((o) => (o.dir === 'h' ? Math.abs(x - o.x) <= o.width / 2 && Math.abs(y - o.y) <= 0.21 : Math.abs(y - o.y) <= o.width / 2 && Math.abs(x - o.x) <= 0.21));
      for (const l of n.loops) {
        assert.equal(l.rows % 2, 0);
        assert.ok(l.length < 125, `${plan.id} ${l.room} ${l.length}`);
        l.points.slice(1).forEach((b, i) => {
          const a = l.points[i];
          for (let q = 0; q <= 1; q += 0.05) {
            const [x, y] = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
            assert.ok(inRoom(x, y) || inDoor(x, y), `${plan.id} ${l.room} ${x.toFixed(2)} ${y.toFixed(2)}`);
          }
        });
      }
    });
  }
});

test("quvur metri qadamga mos: 15 sm da 1 m² ga taxminan 6-7 m", () => {
  const { plan, design } = cases[0];
  for (const t of heatTable(plan, design)) {
    const inner = heating(plan, design)[t.floor].loops.filter((l) => l.room === t.room.id).reduce((s, l) => s + l.inner, 0);
    const perM2 = inner / (t.room.w * t.room.d);
    assert.ok(perM2 > 4 && perM2 < 7.2, `${t.room.id} ${perM2}`);
  }
  const sparse = copy(design);
  sparse.house.heatStep = 20;
  assert.ok(heating(plan, sparse)[0].length < heating(plan, design)[0].length);
  sparse.house.heat = 'yoq';
  assert.equal(heating(plan, sparse)[0].loops.length, 0);
  const id = plan.floors[0].rooms.find((r) => r.type === 'living').id;
  sparse.house.heat = 'suvli';
  sparse.rooms[id].warm = false;
  assert.ok(!heating(plan, sparse)[0].loops.some((l) => l.room === id));
});

test('har bir devor ashyosi va isitish turi uchun hisob chiqadi', () => {
  for (const { plan, input, design } of cases) {
    for (const kind of Object.keys(WALLS)) {
      const d = copy(design);
      d.house.wallKind = kind;
      assert.ok(checkDesign(plan, input, copy(d)));
      const rows = bill(plan, d, 'gisht');
      assert.ok(rows.some((r) => r.key === kind && r.qty > 0));
      const t = total(rows);
      assert.ok(t.material[0] > 0 && t.labour[0] > 0 && t.all[1] >= t.all[0]);
    }
    for (const heat of Object.keys(HEATS)) {
      const d = copy(design);
      d.house.heat = heat;
      for (const r of bill(plan, d, 'santexnik')) assert.ok(Number.isFinite(r.qty) && r.qty > 0, `${heat} ${r.name}`);
    }
  }
  assert.ok(warmth('gazoblok') > 4 && warmth('pishiq') === 1);
  assert.equal(compareWalls(cases[0].plan, cases[0].design).length, Object.keys(WALLS).length);
});

test("har bir qatorning narxi bor, jami bosqichlar yig'indisiga teng", () => {
  for (const { plan, input, design } of cases) {
    const r = report(plan, input, design);
    assert.equal(r.stages.length, WORKS.length + 1);
    for (const s of r.stages) for (const v of s.rows) if (v.key) assert.ok(isPriceKey(v.key), v.key);
    const sum = r.stages.reduce((a, s) => a + s.cost.all[1], 0);
    assert.ok(Math.abs(sum - r.all[1]) < 1);
    assert.ok(Math.abs(r.material[0] + r.labour[0] - r.all[0]) < 1);
    // Toshkentda o'rtacha uy 1 m² uchun taxminan 400-600 dollar deyiladi: shu tartibda bo'lsin
    assert.ok(r.perM2[0] > 1.5e6 && r.perM2[1] < 12e6, `${plan.id} ${r.perM2}`);
    assert.ok(!/NaN|undefined/.test(asText(r, 'Uy') + asCsv(r)));
  }
  for (const [key, [name, unit, low, high]] of Object.entries(PRICES)) assert.ok(name && unit && low > 0 && high >= low, key);
  for (const t of Object.keys(ITEMS)) if (!['yard', 'window', 'door'].includes(ITEMS[t].place) && !/garnitur|shkaf|stenka|tvReyka|vitrina/i.test(t)) assert.ok(isPriceKey(`i_${t}`), t);
});

test('odam yozgan narx ishlatiladi', () => {
  const { plan, input, design } = cases[0];
  assert.deepEqual(priceOf('sement', { sement: 40000 }), { low: 40000, high: 40000, own: true });
  assert.ok(report(plan, input, design, { pishiq: 9000 }).all[0] > report(plan, input, design).all[1] - 1e9);
  assert.notDeepEqual(report(plan, input, design, { pishiq: 9000 }).all, report(plan, input, design).all);
  assert.equal(isPriceKey('constructor'), false);
});

test("bo'sh yerda ham to'liq hisobot chiqadi va loyiha o'zgarmaydi", () => {
  const { plan, input } = cases[0];
  const d = scratchDesign(plan, input);
  const before = JSON.stringify(d);
  const r = report(plan, input, d);
  assert.equal(JSON.stringify(d), before);
  assert.deepEqual(r.guess, { yard: true, bath: true, mebel: true });
  assert.ok(r.stages.find((s) => s.id === 'santexnik').rows.some((v) => v.key === 'i_unitaz'));
  autoFurnish(plan, input, d);
  assert.deepEqual(forecast(plan, input, d).guess, { yard: false, bath: false, mebel: false });
});

test('pul yozuvi', () => {
  assert.equal(money([12e6, 18.4e6]), "12-18 mln so'm");
  assert.equal(money([1.2e9, 1.85e9]), "1,2-1,85 mlrd so'm");
  assert.equal(money([1250, 1500]), "1 250-1 500 so'm");
  assert.equal(money([5e6, 5e6]), "5 mln so'm");
});

test("uslub butun uyga qo'llanadi va saqlanadi", () => {
  for (const { plan, input, design } of cases) {
    for (const [id, s] of Object.entries(STYLES)) {
      const d = copy(design);
      applyStyle(plan, input, d, id);
      assert.ok(checkDesign(plan, input, copy(d)), `${plan.id} ${id}`);
      assert.equal(d.items.length, design.items.length);
      for (const r of Object.values(s.rooms)) {
        assert.ok(FLOORS[r.floor] && (!r.finish || FINISHES[r.finish]) && (!r.tile || TILES[r.tile]), id);
        if (r.tone) assert.equal(toneOf(r.tile, r.tone), r.tone);
        if (r.floorTone) assert.equal(toneOf(FLOORS[r.floor].tile, r.floorTone), r.floorTone);
        if (r.surface) assert.ok(SURFACES[r.surface] && GROUTS[r.grout]);
      }
      assert.ok(TAPS[s.house.tap] && FACADES[s.outside.facade] && ROOFS[s.outside.roof] && STEPS[s.stairs.step] && RAILS[s.stairs.rail] && RUNNERS[s.stairs.runner]);
      for (const [a, b] of Object.entries(s.swap)) assert.ok(ITEMS[a] && ITEMS[b] && ITEMS[a].place === ITEMS[b].place, `${id} ${a} ${b}`);
    }
    // Uslubdan uslubga o'tganda oldingisining mebeli qolmaydi
    const [direct, twice] = [copy(design), copy(design)];
    applyStyle(plan, input, direct, 'klassika');
    applyStyle(plan, input, twice, 'hitek');
    applyStyle(plan, input, twice, 'klassika');
    const lamps = (d) => d.items.filter((i) => ITEMS[i.type].place === 'ceiling').map((i) => `${i.type}${i.color}`);
    assert.deepEqual(lamps(twice), lamps(direct));
    assert.deepEqual(twice.rooms, direct.rooms);
    const keep = copy(design);
    applyStyle(plan, input, keep, 'loft', false);
    assert.equal(keep.house.roof, design.house.roof);
    assert.equal(keep.house.facadeColor, design.house.facadeColor);
  }
  const { plan, input } = cases[0];
  const d = scratchDesign(plan, input);
  applyStyle(plan, input, d, 'hitek');
  autoFurnish(plan, input, d);
  assert.ok(d.items.some((i) => ['modulDivan', 'mattGarnitur', 'halqaLyustra'].includes(i.type)));
  const bad = copy(d);
  bad.style = 'yoq';
  assert.equal(checkDesign(plan, input, bad), null);
});

test('eski loyiha yangi tanlovlarsiz ham ochiladi', () => {
  const { plan, input, design } = cases[0];
  const old = copy(design);
  for (const k of ['wallKind', 'heat', 'heatStep']) delete old.house[k];
  assert.equal(checkDesign(plan, input, old).house.wallKind, 'pishiq');
  assert.equal(checkDesign(plan, input, { ...copy(design), house: { ...design.house, wallKind: 'toString' } }), null);
});
