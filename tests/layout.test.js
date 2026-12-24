import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';

const base = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 };
const EPS = 1e-6;

function checkPlan(plan, input) {
  const label = `${plan.id} ${JSON.stringify(input)}`;
  const { house } = plan;
  assert.ok(house.x >= 1 - EPS && house.y >= 1 - EPS, label);
  assert.ok(house.x + house.w <= input.lotW - 1 + EPS, label);
  assert.ok(house.y + house.d <= input.lotD - 1 + EPS, label);
  assert.ok(Math.abs(house.w * house.d - input.houseSotix * 100) < input.houseSotix * 2, label);
  assert.equal(plan.floors.length, input.floors);

  const all = plan.floors.flatMap((f) => f.rooms);
  const count = (type) => all.filter((r) => r.type === type).length;
  assert.equal(count('bedroom'), input.bedrooms, label);
  assert.equal(count('bathroom'), input.bathrooms, label);
  assert.equal(count('living'), 1, label);
  assert.equal(count('kitchen'), 1, label);
  assert.equal(count('extra'), plan.extras, label);

  // Hamma xonaga ko'chadan eshik orqali borsa bo'ladi. Qavatlar zina bilan ulanadi.
  const reached = new Set(['outside']);
  const links = plan.floors.flatMap((f) => f.doors.map((d) => [d.a, d.b]));
  const stairs = all.filter((r) => r.type === 'stairs');
  if (stairs.length === 2) links.push([stairs[0].id, stairs[1].id]);
  for (let i = 0; i <= all.length; i++) {
    for (const [a, b] of links) {
      if (reached.has(a)) reached.add(b);
      if (reached.has(b)) reached.add(a);
    }
  }
  for (const r of all) assert.ok(reached.has(r.id), `${label}: ${r.id} ga yo'l yo'q`);
  assert.ok(plan.floors[0].doors.some((d) => d.a === 'outside'), label);

  for (const floor of plan.floors) {
    const { rooms } = floor;
    for (const r of rooms) {
      assert.ok(r.x >= 0.4 - EPS && r.y >= 0.4 - EPS, `${label}: ${r.id}`);
      assert.ok(r.x + r.w <= house.w - 0.4 + EPS, `${label}: ${r.id}`);
      assert.ok(r.y + r.d <= house.d - 0.4 + EPS, `${label}: ${r.id}`);
      assert.ok(Math.abs(r.area - r.w * r.d) < EPS);
      if (['living', 'kitchen', 'bedroom', 'extra'].includes(r.type)) {
        assert.ok(Math.min(r.w, r.d) >= 2.3, `${label}: ${r.id} tor`);
        assert.ok(Math.max(r.w, r.d) / Math.min(r.w, r.d) <= 2.5 + EPS, `${label}: ${r.id} cho'zilgan`);
        assert.ok(floor.windows.some((w) => w.room === r.id), `${label}: ${r.id} derazasiz`);
      }
    }
    // Oradagi devor kamida 0.2 m.
    for (let i = 0; i < rooms.length; i++) {
      for (let j = i + 1; j < rooms.length; j++) {
        const [a, b] = [rooms[i], rooms[j]];
        const gapX = Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w);
        const gapY = Math.max(a.y, b.y) - Math.min(a.y + a.d, b.y + b.d);
        assert.ok(Math.max(gapX, gapY) >= 0.2 - EPS, `${label}: ${a.id} va ${b.id}`);
      }
    }
    // Har bir eshik aynan o'zi ulagan xonalar devorida turadi.
    for (const d of floor.doors) {
      for (const id of [d.a, d.b].filter((v) => v !== 'outside')) {
        const r = rooms.find((v) => v.id === id);
        const [c, lo, hi, cross, e1, e2] = d.dir === 'h'
          ? [d.x, r.x, r.x + r.w, d.y, r.y, r.y + r.d]
          : [d.y, r.y, r.y + r.d, d.x, r.x, r.x + r.w];
        assert.ok(c - d.width / 2 >= lo - EPS && c + d.width / 2 <= hi + EPS, `${label}: ${d.a}-${d.b}`);
        assert.ok(Math.min(Math.abs(cross - e1), Math.abs(cross - e2)) <= 0.2 + EPS, `${label}: ${d.a}-${d.b}`);
      }
    }
  }
}

test("4 sotix yerga 2 sotix uy: kamida 2 xil reja chiqadi", () => {
  const res = generatePlans(base);
  assert.ok(res.ok);
  assert.ok(res.plans.length >= 2);
  assert.equal(new Set(res.plans.map((p) => p.id)).size, res.plans.length);
  res.plans.forEach((p) => checkPlan(p, base));
});

test("turli o'lchamlarda har bir reja to'g'ri", () => {
  let made = 0;
  for (const [lotW, lotD] of [[20, 20], [12, 50], [40, 15], [30, 40]]) {
    for (const houseSotix of [0.7, 1, 1.5, 2, 3]) {
      for (const floors of [1, 2]) {
        for (const bedrooms of [1, 2, 3, 5, 8]) {
          for (const bathrooms of [1, 2, 3]) {
            const input = { lotW, lotD, houseSotix, floors, bedrooms, bathrooms };
            const res = generatePlans(input);
            if (res.ok) {
              made++;
              assert.ok(res.plans.length > 0);
              res.plans.forEach((p) => checkPlan(p, input));
            } else {
              assert.ok(res.errors.length > 0 && res.errors.every((e) => e.field && e.message));
            }
          }
        }
      }
    }
  }
  assert.ok(made > 200, `atigi ${made} ta holatda reja chiqdi`);
});

test('zina ikkala qavatda bir joyda turadi', () => {
  const res = generatePlans({ ...base, floors: 2, houseSotix: 1.2, bedrooms: 4, bathrooms: 2 });
  assert.ok(res.ok);
  for (const p of res.plans) {
    const [a, b] = p.floors.map((f) => f.rooms.find((r) => r.type === 'stairs'));
    for (const k of ['x', 'y', 'w', 'd']) assert.ok(Math.abs(a[k] - b[k]) < EPS);
  }
});

test("tor va uzun yerda sababi aytiladi", () => {
  const res = generatePlans({ ...base, lotW: 8, lotD: 50 });
  assert.equal(res.ok, false);
  assert.equal(res.errors[0].field, 'lotW');
  assert.match(res.errors[0].message, /tor/);
});

test("uy yerga sig'masa, eng katta o'lcham aytiladi", () => {
  const res = generatePlans({ ...base, houseSotix: 3.9 });
  assert.equal(res.ok, false);
  assert.equal(res.errors[0].field, 'houseSotix');
  assert.match(res.errors[0].message, /3\.2 sotix/);
});

test("kichik uyga ko'p xona so'ralsa, sig'adigan son aytiladi va u ishlaydi", () => {
  const input = { ...base, houseSotix: 0.8, bedrooms: 8 };
  const res = generatePlans(input);
  assert.equal(res.ok, false);
  assert.equal(res.errors[0].field, 'bedrooms');
  const n = Number(res.errors[0].message.match(/(\d+) ta yotoqxona/)[1]);
  assert.ok(generatePlans({ ...input, bedrooms: n }).ok);
});

test("katta uyda xona kam bo'lsa ham reja chiqadi", () => {
  const input = { ...base, floors: 2, houseSotix: 2, bedrooms: 2 };
  const res = generatePlans(input);
  assert.ok(res.ok);
  res.plans.forEach((p) => checkPlan(p, input));
  assert.ok(res.plans[0].extras > 0);
});

test("xona kamligi sabab reja chiqmay qolmaydi", () => {
  const input = { ...base, lotW: 12, lotD: 50, houseSotix: 3, floors: 2, bedrooms: 4 };
  const res = generatePlans(input);
  assert.ok(res.ok, res.errors?.[0].message);
  res.plans.forEach((p) => checkPlan(p, input));
});

test("bo'sh, manfiy va noto'g'ri qiymatlar maydoni bilan qaytadi", () => {
  for (const [field, bad] of [
    ['lotW', NaN], ['lotD', -5], ['houseSotix', 0], ['floors', 3],
    ['bedrooms', 2.5], ['bedrooms', 0], ['bathrooms', 9], ['lotW', Infinity], ['lotW', undefined],
  ]) {
    const res = generatePlans({ ...base, [field]: bad });
    assert.equal(res.ok, false, `${field}=${bad}`);
    assert.ok(res.errors.some((e) => e.field === field), `${field}=${bad}`);
  }
});
