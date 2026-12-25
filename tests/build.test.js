import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';
import { createDesign, scratchDesign, autoFurnish, checkDesign } from '../js/design.js';
import { ITEMS, TILES, FLOORS, GROUPS, toneOf } from '../js/catalog.js';
import { PLUMBING, PRODUCTS, TILE_NOTES } from '../js/guide.js';
import { WORKS, present, STEP } from '../js/works.js';
import { roomTone, lightness } from '../js/tone.js';

const input = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 };
const [plan] = generatePlans(input).plans;
const copy = (d) => JSON.parse(JSON.stringify(d));

test("bo'sh yerda faqat daraxtlar bor va saqlangan bosqich tiklanadi", () => {
  const d = scratchDesign(plan, input);
  assert.equal(d.built, -1);
  assert.ok(d.items.every((i) => i.floor < 0));
  d.built = 5;
  assert.equal(checkDesign(plan, input, copy(d)).built, 5);
  assert.equal(checkDesign(plan, input, { ...copy(d), built: 99 }), null);
});

test("tayyor to'plam uyni jihozlaydi va ikkinchi marta ortiqcha narsa qo'shmaydi", () => {
  const d = scratchDesign(plan, input);
  assert.ok(autoFurnish(plan, input, d, null, (t) => ITEMS[t].group === 'bath') > 2);
  assert.ok(d.items.filter((i) => i.floor >= 0).every((i) => ITEMS[i.type].group === 'bath'));
  assert.ok(autoFurnish(plan, input, d) > 10);
  assert.equal(autoFurnish(plan, input, d), 0);
  assert.ok(checkDesign(plan, input, copy(d)));
});

test("eski loyihada och ranglar to'qlashadi, odam tanlagani qoladi", () => {
  const old = copy(createDesign(plan, input));
  delete old.look;
  delete old.built;
  delete old.house.tap;
  const id = (type) => plan.floors[0].rooms.find((r) => r.type === type).id;
  for (const r of Object.values(old.rooms)) for (const k of ['tone', 'floorTone', 'grout', 'surface']) delete r[k];
  old.rooms[id('living')].wall = '#e6dfd0';
  old.rooms[id('kitchen')].wall = '#123456';
  old.rooms[id('bathroom')].tile = 'marmarQora';
  old.rooms[id('bathroom')].floor = 'qoraMarmar';
  old.house.frame = '#ffffff';
  const d = checkDesign(plan, input, old);
  assert.ok(d);
  assert.equal(d.built, WORKS.length);
  assert.notEqual(d.rooms[id('living')].wall, '#e6dfd0');
  assert.equal(d.rooms[id('kitchen')].wall, '#123456');
  assert.deepEqual([d.rooms[id('bathroom')].tile, d.rooms[id('bathroom')].tone], ['marmarOq', 'qora']);
  assert.equal(d.rooms[id('bathroom')].floor, 'marmarKafel');
  assert.notEqual(d.house.frame, '#ffffff');
  // Yangi nashrda oq romni o'zi tanlasa, qayta almashmaydi.
  d.house.frame = '#ffffff';
  assert.equal(checkDesign(plan, input, copy(d)).house.frame, '#ffffff');
});

test("har bir kafelning rangi va tushuntirishi bor", () => {
  for (const [id, t] of Object.entries(TILES)) {
    assert.ok(TILE_NOTES[id], id);
    if (!t.tint) assert.ok(Object.keys(t.tones).length >= 3, id);
    assert.equal(toneOf(id, "yo'q"), Object.keys(t.tones)[0] ?? '');
  }
  for (const f of Object.values(FLOORS)) if (f.tile) assert.ok(TILES[f.tile]);
});

test("santexnika mollarining hammasi tushuntirilgan va o'z bosqichida o'rnatiladi", () => {
  const listed = PLUMBING.flatMap((g) => g.items).sort();
  assert.deepEqual(listed, Object.keys(ITEMS).filter((t) => ITEMS[t].group === 'bath').sort());
  for (const t of listed) {
    assert.ok(['what', 'where', 'need', 'good', 'bad'].every((k) => PRODUCTS[t][k]), t);
    assert.ok(present(t, STEP.santexnik) && !present(t, STEP.elektrik), t);
  }
});

test("to'q xona uchun kamera kamroq yorishadi", () => {
  const room = { type: 'bedroom' };
  const at = (wall) => lightness(roomTone(room, { wall, floor: 'eman' }));
  assert.ok(at('#2b2d30') < at('#6b7680') && at('#6b7680') < at('#f1ece0'));
});
