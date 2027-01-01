// Har qanday reja bajarishi shart bo'lgan qoidalar.
import assert from 'node:assert/strict';

export const EPS = 1e-6;

/** free: odam chizgan reja, unda xona cho'ziq yoki derazasiz ham bo'lishi mumkin. */
export function checkPlan(plan, input, { free = false } = {}) {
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
  assert.equal(all.filter((r) => r.type === 'extra' && !r.use).length, plan.extras, label);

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
      if (!free && ['living', 'kitchen', 'bedroom', 'extra'].includes(r.type)) {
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
