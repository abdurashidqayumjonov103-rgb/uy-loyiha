import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';
import { checkPlan, EPS } from './reja.js';

const base = { lotW: 20, lotD: 20, houseSotix: 2, floors: 1, bedrooms: 3, bathrooms: 1 };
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
