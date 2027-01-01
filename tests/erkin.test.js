// Bo'sh qog'ozga chizilgan reja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans, planById, morePlan, MORE_IDS, USES } from '../js/layout.js';
import { resolve, toDraft, draftCounts, okDraft, gaps, EDGE } from '../js/erkin.js';
import { createDesign, autoFurnish, checkDesign, applyStyle } from '../js/design.js';
import { report } from '../js/cost.js';
import { wiring, piping } from '../js/works.js';
import { heating } from '../js/heating.js';
import { furnishYard, yardPaths } from '../js/furnish.js';
import { audit } from '../js/ready.js';
import { pack, unpack } from '../js/share.js';
import { random } from '../js/materials.js';
import { checkPlan } from './reja.js';

const base = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1, boiler: true, laundry: false, rooms: [], garage: 1, pool: true };
const two = { ...base, lotW: 25, lotD: 30, floors: 2, bedrooms: 5, bathrooms: 3, laundry: true, rooms: ['kabinet', 'sport'] };
const withDraw = (input, draw) => ({ ...input, ...draftCounts(draw), houseSotix: Math.round(draw.w * draw.d) / 100, draw });
const copy = (v) => JSON.parse(JSON.stringify(v));
/** Uyning hamma qismi shu reja bilan ishlaydi. */
function lives(plan, input) {
  const design = createDesign(plan, input);
  applyStyle(plan, input, design, 'minimalizm', false);
  autoFurnish(plan, input, design);
  assert.ok(checkDesign(plan, input, copy(design)), JSON.stringify(input.draw));
  for (const heat of ['suvli', 'elektr']) heating(plan, { ...design, house: { ...design.house, heat } });
  wiring(plan, design);
  piping(plan, design);
  audit(plan, input, design);
  assert.ok(report(plan, input, design, {}).stages.length > 5);
  furnishYard(plan, input, 'oila');
  for (const [a, b] of yardPaths(plan, input).gates) assert.ok(a + plan.house.x > -0.01 && b + plan.house.x < input.lotW + 0.01);
}
const draft = (w, d, rooms, more = {}) => ({ w, d, floors: [{ rooms: rooms.map(([type, x, y, rw, rd, use]) => ({ type, x: EDGE + x, y: EDGE + y, w: rw, d: rd, ...(use ? { use } : {}) })), doors: [], windows: [], ...more }] });
// Ichki o'lchami 12 x 10: yuqorida uch xona, pastda uch xona, o'rtasi bo'sh
const SIX = [['bedroom', 0, 0, 4, 4], ['bedroom', 4, 0, 4, 4], ['bathroom', 8, 0, 4, 4], ['living', 0, 5.5, 6, 4.5], ['kitchen', 6, 5.5, 3, 4.5], ['extra', 9, 5.5, 3, 4.5, 'kabinet']];

test("faqat xonalar chizilsa ham uy tayyor bo'ladi: yo'lak, eshik va romni sayt qo'yadi", () => {
  const draw = draft(12.6, 10.6, SIX);
  const input = withDraw(base, draw);
  const plan = planById(input, 'chizma');
  checkPlan(plan, input);
  lives(plan, input);
  const [f] = plan.floors;
  assert.equal(f.rooms.filter((r) => r.type === 'corridor').length, 1);
  assert.equal(f.doors.length, 7);
  assert.ok(f.doors.every((o) => o.a === 'outside' || o.a === 'corridor-1'), 'hamma xonaga yo\'lakdan kiriladi');
  assert.equal(f.rooms.find((r) => r.use === 'kabinet').name, USES.kabinet.name);
});

test("o'zi qo'ygan eshik va rom saqlanadi, qolganini sayt to'ldiradi", () => {
  const draw = draft(12.6, 10.6, SIX, { doors: [{ x: 6.3, y: 7, dir: 'v', width: 1.4 }, { x: 2, y: 10.4, dir: 'h', width: 1.2 }], windows: [{ x: 0.2, y: 8, dir: 'v', width: 3 }] });
  const { floors: [f], problems } = resolve(draw);
  assert.deepEqual(problems, []);
  assert.ok(f.doors.some((o) => o.width === 1.4 && [o.a, o.b].sort().join() === 'kitchen-1,living-1'));
  const entry = f.doors.filter((o) => o.a === 'outside');
  assert.deepEqual(entry.map((o) => [o.b, o.width]), [['living-1', 1.2]]);
  assert.deepEqual(f.windows.filter((o) => o.room === 'living-1').map((o) => o.width), [3]);
  assert.ok(f.windows.some((o) => o.room === 'bedroom-1' && o.auto));
  const bare = copy(draw);
  bare.floors[0].rooms[0].win = false;
  assert.ok(!resolve(bare).floors[0].windows.some((o) => o.room === 'bedroom-1'));
});

test("xatosi aytiladi: yetishmagan xona, torlik, yopiq xona, tirqish", () => {
  const say = (rooms) => resolve(draft(12.6, 10.6, rooms)).problems.map((p) => p.text).join(' | ');
  assert.match(say(SIX.slice(1)) + say(SIX.filter((r) => r[0] !== 'bathroom')), /Hammom chizilmagan/);
  assert.match(say([...SIX.slice(0, 5), ['kitchen', 9, 5.5, 3, 4.5]]), /Oshxona ko'pi bilan 1 ta/);
  assert.match(say([['bedroom', 0, 0, 1.4, 4], ...SIX.slice(1)]), /juda tor/);
  assert.match(say([['bedroom', 0, 0, 5, 4], ...SIX.slice(1)]), /ustma-ust/);
  assert.match(say([['living', 0, 0, 12, 4], ['bathroom', 0, 4, 12, 2], ['kitchen', 0, 6, 6, 4], ['bedroom', 6, 6, 6, 4]]), /kirib bo'lmaydi/);
  // 0,4 m tirqish yonidagi xonaga qo'shilib ketadi
  const close = resolve(draft(12.6, 10.6, [['bedroom', 0, 0, 3.6, 4], ...SIX.slice(1)]));
  assert.deepEqual(close.problems, []);
  assert.equal(close.floors[0].cells.find((r) => r.type === 'bedroom').w, 4);
});

test("har qanday tayyor rejani chizmaga aylantirib, davom ettirsa bo'ladi", () => {
  for (const input of [base, two]) {
    for (const plan of [...generatePlans(input).plans, ...MORE_IDS.map((id) => morePlan(input, id))].filter(Boolean)) {
      const draw = toDraft(plan);
      assert.ok(okDraft(draw));
      const { problems } = resolve(draw);
      assert.deepEqual(problems.filter((p) => !p.soft), [], plan.id);
      const next = withDraw(input, draw);
      const again = planById(next, 'chizma');
      assert.ok(again, plan.id);
      checkPlan(again, next);
      assert.equal(again.floors.flatMap((f) => f.rooms).length, plan.floors.flatMap((f) => f.rooms).length);
      lives(again, next);
    }
  }
});

test("tasodifiy chizmalar: tayyor deyilgani haqiqatan ishlaydi", () => {
  const rnd = random(21);
  const cut = (box, n) => {
    if (n <= 1 || Math.max(box.w, box.d) < 4.4) return [box];
    const k = Math.round((0.35 + rnd() * 0.3) * 20) / 20;
    const wide = box.w > box.d;
    const a = Math.round((wide ? box.w : box.d) * k * 10) / 10;
    const [p, q] = wide ? [{ ...box, w: a }, { ...box, x: box.x + a, w: box.w - a }] : [{ ...box, d: a }, { ...box, y: box.y + a, d: box.d - a }];
    return [...cut(p, Math.ceil(n / 2)), ...cut(q, Math.floor(n / 2))];
  };
  let [fine, refused] = [0, 0];
  for (let i = 0; i < 160; i++) {
    const [w, d] = [10 + Math.round(rnd() * 70) / 10, 9 + Math.round(rnd() * 70) / 10];
    const boxes = cut({ x: EDGE, y: EDGE, w: w - 2 * EDGE, d: d - 2 * EDGE }, 6 + Math.floor(rnd() * 5)).sort((a, b) => b.w * b.d - a.w * a.d);
    const kinds = ['living', 'kitchen', 'bedroom', 'bedroom', 'extra', 'hall', 'closet', 'laundry', 'boiler'];
    const rooms = boxes.map((b, n) => ({ type: n === boxes.length - 1 ? 'bathroom' : n === boxes.length - 2 ? null : kinds[n], ...b })).filter((r) => r.type && !(r.type !== 'bathroom' && rnd() < 0.08));
    const draw = { w, d, floors: [{ rooms, doors: [], windows: [] }] };
    assert.ok(okDraft(draw));
    const input = { ...withDraw(base, draw), flip: rnd() < 0.3, spotX: rnd() < 0.3 ? 'chap' : 'auto' };
    const plan = planById(input, 'chizma');
    const { problems } = resolve(draw);
    assert.equal(Boolean(plan), !problems.some((p) => !p.soft));
    if (!plan) {
      refused++;
      assert.ok(problems.every((p) => p.text.length > 10));
      continue;
    }
    fine++;
    checkPlan(plan, input, { free: true });
    lives(plan, input);
  }
  assert.ok(fine > 50, `tayyor ${fine}, rad ${refused}`);
});

test("ikki qavat: zina ikkala qavatda bir joyda, yuqoridan ham chiqiladi", () => {
  const up = (rooms) => draft(12.6, 10.6, rooms).floors[0];
  const zina = ['stairs', 9.4, 0, 2.6, 4.8];
  const draw = { w: 12.6, d: 10.6, floors: [up([zina, ['kitchen', 0, 0, 5, 4], ['bathroom', 5, 0, 2, 4], ['living', 0, 6.4, 8, 3.6], ['extra', 8, 6.4, 4, 3.6]]), up([zina, ['bedroom', 0, 0, 4, 4], ['bedroom', 4, 0, 4, 4], ['bedroom', 0, 6.4, 6, 3.6], ['bathroom', 6, 6.4, 3, 3.6]])] };
  const input = withDraw({ ...base, floors: 2 }, draw);
  assert.deepEqual(resolve(draw).problems.filter((p) => !p.soft), []);
  const plan = planById(input, 'chizma');
  checkPlan(plan, input, { free: true });
  lives(plan, input);
  const [a, b] = plan.floors.map((f) => f.doors.find((o) => o.b.startsWith('stairs') || o.a.startsWith('stairs')));
  assert.deepEqual([a.x, a.y, a.dir], [b.x, b.y, b.dir]);
});

test("chizma havolada boradi, buzilgani o'tmaydi", async () => {
  const draw = draft(12.6, 10.6, SIX);
  const input = withDraw(base, draw);
  const plan = planById(input, 'chizma');
  const got = await unpack(await pack({ input, planId: 'chizma', design: createDesign(plan, input) }));
  assert.deepEqual(got.input.draw, draw);
  for (const bad of [{ w: NaN }, { floors: [{}] }, { floors: [{ rooms: [{ type: 'constructor', x: 1, y: 1, w: 2, d: 2 }], doors: [], windows: [] }] }, { floors: [{ rooms: [{ type: 'living', x: 9, y: 1, w: 20, d: 2 }], doors: [], windows: [] }] }]) {
    assert.equal(okDraft({ ...draw, ...bad }), false);
    assert.equal(planById({ ...input, draw: { ...draw, ...bad } }, 'chizma'), null);
  }
  assert.deepEqual(gaps({ w: 5, d: 5 }, []), [{ x: 0.3, y: 0.3, w: 4.4, d: 4.4 }]);
});
