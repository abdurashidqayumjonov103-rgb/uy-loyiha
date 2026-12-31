// Ko'proq variant, uyning yerdagi o'rni va qo'lda tuzilgan reja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans, morePlan, planById, MORE_IDS, shapeOf, ownProblem, ownCounts, facing, SPOTS, USES } from '../js/layout.js';
import { slide, cross, widen, deepen, retype, remove, insert, cellAt } from '../js/tuzish.js';
import { createDesign, checkDesign, designKey, keepSizes, resizeOpening, autoFurnish } from '../js/design.js';
import { furnishYard, yardPaths } from '../js/furnish.js';
import { footprint } from '../js/geometry.js';
import { pack, unpack } from '../js/share.js';
import { random } from '../js/materials.js';
import { checkPlan } from './reja.js';

const base = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1, boiler: true, laundry: false, rooms: [], garage: 1, pool: true };
const two = { ...base, lotW: 25, lotD: 30, floors: 2, bedrooms: 5, bathrooms: 3, laundry: true, rooms: ['kabinet', 'sport'] };
/** Tuzilgan reja kiritilgan holat: sonlari ham moslanadi. */
const withOwn = (input, own) => ({ ...input, ...ownCounts(own), houseSotix: Math.round(own.w * own.d) / 100, own });

test("kamida 8 xil reja chiqadi va hammasi to'g'ri", () => {
  for (const input of [base, two]) {
    const plans = [...generatePlans(input).plans, ...MORE_IDS.map((id) => morePlan(input, id)).filter(Boolean)];
    assert.ok(new Set(plans.map(shapeOf)).size >= 8, String(plans.length));
    for (const p of plans) {
      checkPlan(p, input);
      assert.equal(ownProblem(p.recipe), null, p.id);
      assert.deepEqual(planById(input, p.id).house, p.house);
    }
  }
});

test("har qanday reja o'z retseptidan aynan qaytadan chiqadi", () => {
  for (const input of [base, two, { ...two, flip: true }]) {
    for (const p of generatePlans(input).plans) {
      const again = generatePlans(withOwn(input, p.recipe)).plans.find((v) => v.id === 'ozim');
      assert.equal(shapeOf(again), shapeOf(p));
    }
  }
});

test("uyning o'rni va ko'zgusi: yerdan chiqmaydi, hovli ham moslanadi", () => {
  const seen = new Set();
  for (const spotX of Object.keys(SPOTS.x)) for (const spotY of Object.keys(SPOTS.y)) for (const flip of [false, true]) {
    const input = { ...base, houseSotix: 1.5, bedrooms: 2, spotX, spotY, flip };
    for (const p of generatePlans(input).plans) {
      checkPlan(p, input);
      seen.add(designKey(p, input));
      const h = p.house;
      if (spotX === 'chap') assert.ok(h.x < 1.01);
      if (spotX === 'ong') assert.ok(h.x + h.w > 18.99);
      if (spotY === 'orqa') assert.ok(h.y < 1.01);
      for (const [a, b] of yardPaths(p, input).gates) assert.ok(a + h.x > -0.01 && b + h.x < 20.01, `${spotX} ${spotY} ${flip} ${p.id}`);
      for (const f of furnishYard(p, input, 'oila').map(footprint)) assert.ok(f.x + h.x >= -1e-6 && f.x + f.w + h.x <= 20 + 1e-6 && f.y + h.y >= -1e-6);
    }
  }
  assert.equal(seen.size, 4 * 4 * 2 * 3);
  assert.equal(designKey({ id: 'yolak' }, base), designKey({ id: 'yolak' }, { ...base, spotX: 'auto', spotY: 'auto', flip: false, own: null }), 'eski saqlangan uy topiladi');
  assert.deepEqual(['s', 'e', 'n', 'w'].map((s) => facing('janub', s)), ['janub', 'sharq', 'shimol', "g'arb"]);
  assert.equal(facing('shimol', 'e'), "g'arb");
});

test("tasodifiy 400 ta o'zgartirishda ham reja buzilmaydi", () => {
  const rnd = random(11);
  const pick = (l) => l[Math.floor(rnd() * l.length)];
  const did = {};
  for (const start of [base, two]) {
    for (const plan of generatePlans(start).plans) {
      let own = plan.recipe;
      for (let n = 0; n < 70; n++) {
        const level = Math.floor(rnd() * own.floors.length);
        const key = pick(['b', 'f']);
        const id = `${level}${key}${Math.floor(rnd() * own.floors[level][key === 'b' ? 'back' : 'front'].length)}`;
        const room = { grow: 3, shrink: 3 };
        const [name, run] = pick([
          ['slide', () => slide(own, id, pick([1, -1]))], ['cross', () => cross(own, id)], ['widen', () => widen(own, id, pick([0.2, -0.2, 1]))],
          ['deepen', () => deepen(own, id, pick([0.2, -0.2]))], ['retype', () => retype(own, id, pick(['bedroom', 'extra', 'bathroom', 'kitchen', 'living']), undefined, room)],
          ['remove', () => remove(own, id, room)], ['insert', () => insert(own, level, pick(['bedroom', 'bathroom', 'extra', 'boiler', 'laundry', 'hall']), undefined, room)],
        ]);
        const before = JSON.stringify(own);
        const got = run();
        assert.equal(JSON.stringify(own), before, name);
        if (got.error) {
          assert.equal(typeof got.error, 'string');
          continue;
        }
        if (got.own.w > start.lotW - 2 || got.own.d > start.lotD - 2) continue;
        did[name] = (did[name] ?? 0) + 1;
        if (got.id) assert.ok(cellAt(got.own, got.id), name);
        own = got.own;
        const input = withOwn(start, own);
        const made = generatePlans(input).plans?.find((p) => p.id === 'ozim');
        assert.ok(made, `${name}: ${ownProblem(own)}`);
        checkPlan(made, input);
      }
      const input = withOwn(start, own);
      const made = planById(input, 'ozim');
      const design = createDesign(made, input);
      autoFurnish(made, input, design);
      assert.ok(checkDesign(made, input, JSON.parse(JSON.stringify(design))));
    }
  }
  for (const k of ['slide', 'cross', 'widen', 'deepen', 'retype', 'remove', 'insert']) assert.ok(did[k] > 3, `${k}: ${did[k]}`);
});

test("xona qo'shilsa uy uzayadi, olib tashlansa kichrayadi", () => {
  const [plan] = generatePlans(base).plans;
  const more = insert(plan.recipe, 0, 'extra', 'kabinet', { grow: 3 });
  assert.deepEqual(ownCounts(more.own).rooms, ['kabinet']);
  assert.equal(planById(withOwn(base, more.own), 'ozim').floors[0].rooms.find((r) => r.use).name, USES.kabinet.name);
  const less = remove(more.own, more.id, { shrink: 3 });
  assert.equal(ownCounts(less.own).rooms.length, 0);
  assert.match(remove(plan.recipe, plan.floors[0].rooms.find((r) => r.type === 'kitchen').cell, {}).error, /oshxona/);
});

test("tanlangan rom o'lchami reja o'zgarsa ham qoladi", () => {
  const [plan] = generatePlans(base).plans;
  const design = createDesign(plan, base);
  const o = design.openings.find((v) => v.kind === 'window' && v.b === 'kitchen-1');
  resizeOpening(plan, base, design, o.id, { width: 1.3, height: 1.8, sill: 0.5 });
  const { own } = widen(plan.recipe, plan.floors[0].rooms.find((r) => r.id === 'kitchen-1').cell, 0.2);
  const input = withOwn(base, own);
  const next = planById(input, 'ozim');
  const kept = keepSizes(next, input, createDesign(next, input), design).openings.find((v) => v.kind === 'window' && v.b === 'kitchen-1');
  assert.deepEqual([kept.width, kept.height, kept.sill], [1.3, 1.8, 0.5]);
});

test("tuzilgan reja havolada boradi, buzilgani o'tmaydi", async () => {
  const [plan] = generatePlans(two).plans;
  const { own } = insert(plan.recipe, 1, 'extra', undefined, { grow: 3 });
  const input = { ...withOwn(two, own), spotX: 'chap', flip: true, street: 'sharq' };
  const made = planById(input, 'ozim');
  const text = await pack({ input, planId: 'ozim', design: createDesign(made, input) });
  assert.ok(text.length < 3900, String(text.length)); // Telegram xabari 4096 belgigacha
  const got = await unpack(text);
  assert.deepEqual([got.planId, got.input.street, got.input.own], ['ozim', 'sharq', JSON.parse(JSON.stringify(own))]);
  for (const bad of [{ w: 1e9 }, { shift: NaN }, { floors: [] }, { floors: null }, { turned: 'ha' }, { floors: [{ wing: 0, back: [{ type: '__proto__', len: 5 }], front: [] }] }]) {
    assert.ok(ownProblem({ ...own, ...bad }), JSON.stringify(bad));
    assert.equal(planById({ ...input, own: { ...own, ...bad } }, 'ozim'), null);
  }
});
