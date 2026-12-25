// Rom va eshik o'lchamlari, batareyalar va ustalar ishining qadamlari.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';
import { ITEMS, RADIATORS, SIZES, SIZE_LIST } from '../js/catalog.js';
import { WALL_H, roomAt } from '../js/geometry.js';
import { createDesign, checkDesign, resizeOpening, matchOpenings, placeRadiators, replaceItem } from '../js/design.js';
import { WORKS, STEP, STEPS_OF, stepsOf, present } from '../js/works.js';
import { bill } from '../js/cost.js';

const input = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 };
const fresh = (floors = 1) => {
  const it = { ...input, floors };
  const plan = generatePlans(it).plans[0];
  return { it, plan, design: createDesign(plan, it) };
};
const inner = (d) => d.openings.find((o) => o.kind === 'door' && o.base && o.a !== 'outside');

test("rom o'lchami o'zgaradi, devor va shiftdan chiqmaydi, saqlansa qaytib o'qiladi", () => {
  for (const floors of [1, 2]) {
    const { it, plan, design } = fresh(floors);
    for (const o of design.openings.filter((v) => v.kind === 'window')) {
      const { a, b, id } = o;
      for (const [width, height] of [...SIZE_LIST.window, [2, 3], [3, 4], [99, 99], [NaN, 1]]) {
        const got = resizeOpening(plan, it, design, id, { width, height });
        if (!got) continue;
        assert.deepEqual([o.width, o.height, o.sill], [got.width, got.height, got.sill]);
        assert.ok(o.sill + o.height <= SIZES.window.top + 1e-9 && o.sill + o.height < WALL_H);
        assert.deepEqual([o.a, o.b, o.id], [a, b, id]);
      }
    }
    assert.ok(checkDesign(plan, it, structuredClone(design)));
  }
});

test("rejadagi eshik turi va eni almashadi, lekin xonalarni ulab turaveradi", () => {
  const { it, plan, design } = fresh();
  const o = inner(design);
  const joins = [o.a, o.b];
  assert.ok(resizeOpening(plan, it, design, o.id, { width: 0.8, height: 2 }));
  assert.ok(replaceItem(plan, it, design, o.id, 'loftEshik'));
  assert.deepEqual([o.width, o.height], [0.8, 2]); // turi almashsa ham o'rni o'sha
  assert.deepEqual([o.a, o.b, o.base], [...joins, true]);
  const n = design.openings.filter((v) => v.base).length;
  assert.ok(matchOpenings(plan, it, design, 'door', 'tekisEshik') > 2);
  assert.equal(design.openings.filter((v) => v.base).length, n);
  assert.ok(design.openings.filter((v) => v.a === 'outside' && v.kind === 'door').every((v) => v.type !== 'tekisEshik'));
  assert.ok(matchOpenings(plan, it, design, 'door', 'temirEshik', null, true) >= 1);
  const rows = bill(plan, design, 'eshik', it);
  assert.ok(rows.some((r) => r.key === 'e_tekisEshik') && rows.some((r) => r.key === 'e_temirEshik'));
  assert.ok(checkDesign(plan, it, structuredClone(design)));
});

test('rom kattalashsa narxi ham oshadi', () => {
  const { it, plan, design } = fresh();
  const area = () => bill(plan, design, 'akfa', it).find((r) => r.key === 'rom').qty;
  const before = area();
  const o = design.openings.find((v) => v.kind === 'window' && v.width < 2.2);
  resizeOpening(plan, it, design, o.id, { height: 2.2 });
  assert.ok(area() > before);
});

test('har isitiladigan xonaga batareya osiladi, devorda qoladi', () => {
  for (const type of RADIATORS) {
    const { it, plan, design } = fresh(2);
    design.house.heat = 'radiator';
    const n = placeRadiators(plan, it, design, type);
    const placed = design.items.filter((i) => i.type === type);
    assert.equal(placed.length, n);
    for (const i of placed) assert.ok(roomAt(plan.floors[i.floor], i.x, i.y));
    const warm = plan.floors.flatMap((f) => f.rooms).filter((r) => !['stairs', 'closet', 'boiler'].includes(r.type)).length;
    assert.ok(n >= warm * 0.6, `${type}: ${n} / ${warm}`);
    placeRadiators(plan, it, design, 'radiator'); // almashtirilsa, eskisi qolmaydi
    assert.ok(!design.items.some((i) => i.type === type && type !== 'radiator'));
    assert.ok(checkDesign(plan, it, structuredClone(design)));
  }
});

test("hamma ustaning ishi qadamlarga bo'lingan va oxirgisi bitgan holat", () => {
  const ids = Object.values(STEPS_OF).flat().map((s) => s[0]).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, "qadam nomlari takrorlanmasin: 3D sahna shunga qaraydi");
  for (const floors of [1, 2]) {
    const { plan, design } = fresh(floors);
    for (const roof of ['tekis', 'shatyor']) for (const heat of ['yoq', 'radiator', 'suvli']) {
      Object.assign(design.house, { roof, heat });
      WORKS.forEach((w, i) => {
        const list = stepsOf(plan, design, i);
        assert.ok(list.length >= 3, w.id);
        assert.ok(list.every((s) => s.name && s.text.length > 30));
        assert.equal(list.filter((s) => s.id === null).length, w.id === 'poydevor' ? 0 : 1);
        if (w.id !== 'poydevor') assert.equal(list.at(-1).id, null);
      });
    }
    assert.equal(stepsOf(plan, design, STEP.eshik).some((s) => s.id === 'zina'), floors === 2);
  }
});

test("ish yarmida buyumlar o'z navbatida paydo bo'ladi", () => {
  assert.ok(!present('lyustra', STEP.elektrik, 'chizma') && present('lyustra', STEP.elektrik + 0.5));
  assert.ok(!present('radiator', STEP.santexnik, 'suv') && present('radiator', STEP.santexnik, 'isitish'));
  assert.ok(!present('garnitur', STEP.mebel, 'karkas') && present('garnitur', STEP.mebel, 'ornatma') && !present('divan', STEP.mebel, 'ornatma'));
  assert.ok(!present('garaj', STEP.hovli, 'tekislash') && present('garaj', STEP.hovli, 'quvur') && !present('gulzor', STEP.hovli, 'gazon') && present('gulzor', null));
  for (const t of Object.keys(ITEMS)) assert.equal(present(t, null), true);
});
