import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';
import { ITEMS, alternatives } from '../js/catalog.js';
import { footprint, inside, overlaps, roomAt, doorZones, fitOpening, stairShape, stairRoute, STOREY } from '../js/geometry.js';
import { yardPaths } from '../js/furnish.js';
import {
  createDesign, addItem, removeItem, rotateItem, replaceItem, checkDesign, loadStore, saveStore, planWithDesign,
} from '../js/design.js';

const base = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 };
const cases = [];
for (const lot of [[20, 20], [12, 50], [40, 40]]) {
  for (const houseSotix of [0.8, 1.2, 2, 3]) {
    for (const floors of [1, 2]) {
      for (const bedrooms of [1, 3, 5]) {
        for (const bathrooms of [1, 2]) {
          const input = { lotW: lot[0], lotD: lot[1], houseSotix, floors, bedrooms, bathrooms };
          const res = generatePlans(input);
          if (res.ok) for (const plan of res.plans) cases.push({ input, plan });
        }
      }
    }
  }
}
const first = () => {
  const plan = generatePlans(base).plans[0];
  return { plan, design: createDesign(plan, base) };
};
const roomOf = (plan, type) => plan.floors[0].rooms.find((r) => r.type === type);

test("mebel xonadan chiqmaydi, ustma-ust tushmaydi va eshikni to'smaydi", () => {
  assert.ok(cases.length > 100);
  for (const { plan, input } of cases) {
    const design = createDesign(plan, input);
    plan.floors.forEach((floor, fi) => {
      for (const room of floor.rooms) {
        const label = `${plan.id} ${JSON.stringify(input)} ${room.id}`;
        const mine = design.items.filter((i) => i.floor === fi && roomAt(floor, i.x, i.y) === room);
        for (const i of mine) assert.ok(inside(footprint(i), room), `${label} ${i.type}`);
        const solid = mine.filter((i) => ITEMS[i.type].place === 'floor');
        const zones = doorZones(design.openings, fi, room, plan.house);
        solid.forEach((a, k) => {
          assert.ok(!zones.some((z) => overlaps(footprint(a), z)), `${label} ${a.type} eshik oldida`);
          for (const b of solid.slice(k + 1)) assert.ok(!overlaps(footprint(a), footprint(b), -0.05), `${label} ${a.type}/${b.type}`);
        });
        const has = (...types) => assert.ok(types.some((t) => mine.some((i) => i.type === t)), `${label}: ${types} yo'q`);
        if (room.type === 'bedroom') has('kravat', 'birKravat');
        if (room.type === 'living') has('divan');
        if (room.type === 'kitchen') has('garnitur');
        if (room.type === 'bathroom') has('unitaz');
      }
    });
  }
});

test("hovlidagi narsalar yerdan chiqmaydi, uy va yo'lga tushmaydi", () => {
  for (const { plan, input } of cases) {
    const { house } = plan;
    const lot = { x: -house.x, y: -house.y, w: input.lotW, d: input.lotD };
    const { paths } = yardPaths(plan, input);
    for (const p of paths) assert.ok(inside(p, lot) && !overlaps(p, { x: 0, y: 0, w: house.w, d: house.d }), JSON.stringify([p, house]));
    for (const i of createDesign(plan, input).items.filter((v) => v.floor === -1)) {
      const f = footprint(i);
      assert.ok(inside(f, lot));
      assert.ok(!overlaps(f, { x: 0, y: 0, w: house.w, d: house.d }));
      assert.ok(!paths.some((p) => overlaps(f, p)));
    }
  }
});

test("har bir buyumni qo'shsa bo'ladi", () => {
  for (const type of Object.keys(ITEMS)) {
    const lot = ITEMS[type].place === 'yard' ? { ...base, lotW: 30, lotD: 30 } : base; // garajga keng yer kerak
    const plan = generatePlans(lot).plans[0];
    const design = createDesign(plan, lot);
    const room = roomOf(plan, 'living');
    const added = addItem(plan, lot, design, type, { floor: 0, room });
    assert.ok(added, type);
    assert.ok(checkDesign(plan, lot, JSON.parse(JSON.stringify(design))), type);
    assert.ok(removeItem(design, added.id));
    assert.ok(![...design.items, ...design.openings].some((i) => i.id === added.id));
  }
});

test("rom faqat tashqi devorga tushadi, boshqa romga tegmaydi, joy tugasa rad etiladi", () => {
  const { plan, design } = first();
  const room = roomOf(plan, 'living');
  const wall = { type: 'rom1', floor: 0, room, t: room.x + 1 };
  const inner = room.y < 1 ? 's' : 'n';
  assert.equal(fitOpening(plan, design.openings, { ...wall, side: inner }), null);
  let n = 0;
  while (addItem(plan, base, design, 'rom1', { floor: 0, room })) assert.ok(++n < 40);
  const all = design.openings.filter((o) => o.floor === 0);
  all.forEach((a, k) => all.slice(k + 1).forEach((b) => {
    if (a.dir !== b.dir) return;
    const [ta, ca, tb, cb] = a.dir === 'h' ? [a.x, a.y, b.x, b.y] : [a.y, a.x, b.y, b.x];
    if (Math.abs(ca - cb) < 0.15) assert.ok(Math.abs(ta - tb) >= (a.width + b.width) / 2 + 0.09);
  }));
});

test("ikkinchi qavatdan ko'chaga eshik ochilmaydi", () => {
  const input = { ...base, floors: 2, houseSotix: 1.2 };
  const plan = generatePlans(input).plans[0];
  const design = createDesign(plan, input);
  for (const room of plan.floors[1].rooms) {
    for (const side of ['n', 's', 'w', 'e']) {
      const o = fitOpening(plan, design.openings, { type: 'eshik', floor: 1, room, side, t: 0 });
      assert.ok(!o || o.a !== 'outside');
    }
  }
});

test("rejadagi eshik o'chmaydi", () => {
  const { design } = first();
  const door = design.openings.find((o) => o.base);
  assert.equal(removeItem(design, door.id), false);
  assert.ok(design.openings.includes(door));
});

test("burilgan buyum xonada qoladi", () => {
  const { plan, design } = first();
  for (const item of design.items.filter((i) => i.floor === 0)) {
    const room = roomAt(plan.floors[0], item.x, item.y);
    rotateItem(plan, base, design, item.id);
    assert.ok(inside(footprint(item), room), item.type);
  }
});

test("buzilgan saqlangan ma'lumot rad etiladi", () => {
  const { plan, design } = first();
  const copy = () => JSON.parse(JSON.stringify(design));
  assert.ok(checkDesign(plan, base, copy()));
  const bad = [
    null, {}, { ...copy(), items: [{ type: 'yoq' }] }, { ...copy(), rooms: {} }, { ...copy(), house: {} },
    { ...copy(), openings: [] },
  ];
  const evil = copy();
  evil.items[0].color = '"><img src=x>';
  const proto = copy();
  proto.items[0].type = 'constructor';
  for (const raw of [...bad, evil, proto]) assert.equal(checkDesign(plan, base, raw), null);
});

test('xotira buzilgan yoki yopiq bo\'lsa ham ishlaydi', () => {
  assert.deepEqual(loadStore({ getItem: () => '{buzuq' }), { designs: {} });
  assert.deepEqual(loadStore({ getItem: () => { throw new Error('yopiq'); } }), { designs: {} });
  assert.equal(saveStore({ setItem: () => { throw new Error('to\'la'); } }, { designs: {} }, 'a', {}), false);
  const store = { designs: {} };
  const mem = { setItem(k, v) { this.v = v; }, getItem() { return this.v; } };
  for (let i = 0; i < 20; i++) saveStore(mem, store, `k${i}`, { i });
  assert.equal(Object.keys(loadStore(mem).designs).length, 12);
  assert.ok(loadStore(mem).designs.k19);
});

test("qo'shilgan rom chizmada ham bor", () => {
  const { plan, design } = first();
  const before = planWithDesign(plan, design).floors[0].windows.length;
  addItem(plan, base, design, 'fortochka', { floor: 0, room: roomOf(plan, 'living') });
  assert.equal(planWithDesign(plan, design).floors[0].windows.length, before + 1);
});

test("har bir buyum o'rniga boshqasini qo'ysa bo'ladi, xonadan chiqmaydi", () => {
  for (const type of Object.keys(ITEMS)) {
    for (const other of alternatives(type)) {
      assert.ok(ITEMS[other], other);
      assert.equal(ITEMS[other].place, ITEMS[type].place, `${type} -> ${other}`);
    }
  }
  const { plan, design } = first();
  for (const { id } of [...design.items]) {
    const item = design.items.find((i) => i.id === id);
    for (const other of alternatives(item.type)) {
      const before = structuredClone(item);
      const room = item.floor >= 0 && roomAt(plan.floors[item.floor], item.x, item.y);
      const done = replaceItem(plan, base, design, id, other);
      if (!done) assert.deepEqual(item, before);
      else {
        assert.equal(item.type, other);
        if (room) assert.ok(inside(footprint(item), room), `${before.type} -> ${other}`);
      }
    }
  }
  assert.ok(checkDesign(plan, base, structuredClone(design)));
});

test("rom va eshik almashganda joyi va xonalari o'zgarmaydi", () => {
  const { plan, design } = first();
  for (const o of design.openings.filter((v) => v.a !== 'outside' || v.kind === 'window')) {
    const { a, b, dir, base: fixed } = o;
    for (const other of alternatives(o.type)) if (replaceItem(plan, base, design, o.id, other)) assert.equal(o.type, other);
    assert.deepEqual([o.a, o.b, o.dir, o.base], [a, b, dir, fixed]);
  }
  assert.ok(design.openings.some((o) => ['vitraj', 'panorama'].includes(o.type)));
  assert.ok(checkDesign(plan, base, structuredClone(design)));
});

test("zina yo'li birinchi qavat yo'lagidan ikkinchisiga olib chiqadi", () => {
  const tall = cases.filter((c) => c.plan.floors.length === 2);
  assert.ok(tall.length > 50);
  for (const { plan } of tall) {
    const route = stairRoute(plan);
    const { at, local, room } = stairShape(plan);
    const p = at(0.4, 1.1);
    const back = local(p.x, p.y);
    assert.ok(Math.abs(back.u - 0.4) < 1e-9 && Math.abs(back.v - 1.1) < 1e-9);
    const [a, b] = [route.point(0), route.point(route.length)];
    assert.equal(roomAt(plan.floors[0], a.x, a.y).type, 'corridor');
    assert.equal(roomAt(plan.floors[1], b.x, b.y).type, 'corridor');
    assert.deepEqual([a.h, b.h], [0, STOREY]);
    let last = -1;
    for (let s = 0; s <= route.length; s += 0.1) {
      const q = route.point(s);
      assert.ok(q.h >= last - 1e-9);
      last = q.h;
    }
    assert.equal(roomAt(plan.floors[0], route.point(route.length / 2).x, route.point(route.length / 2).y).id, room.id);
  }
});

test("zinasi yozilmagan eski loyiha ochiladi", () => {
  const { plan, design } = first();
  const old = structuredClone(design);
  delete old.stairs;
  assert.deepEqual(checkDesign(plan, base, old).stairs, design.stairs);
  assert.equal(checkDesign(plan, base, { ...old, stairs: { step: 'yoq-narsa' } }), null);
});
