// Premium: kod, loyiha havolasi, saqlash va do'konlar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlans } from '../js/layout.js';
import { createDesign, autoFurnish, scratchDesign } from '../js/design.js';
import { readCode, makeCode, toB64, today } from '../js/license.js';
import { pack, unpack, escape } from '../js/share.js';
import { PUBLIC_KEY, TARIFFS, SHOPS } from '../js/config.js';
import { ITEMS } from '../js/catalog.js';
import { albumHtml, shots } from '../js/album.js';
import { shopLinks } from '../js/premium.js';

const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const [secret, key] = await Promise.all([crypto.subtle.exportKey('jwk', pair.privateKey), crypto.subtle.exportKey('jwk', pair.publicKey)]);

test("imzolangan kod o'tadi, o'zgartirilgani va begonasi o'tmaydi", async () => {
  const code = await makeCode({ plan: 'pro', name: "Ali o'g'li", until: '2027-01-31' }, secret);
  assert.deepEqual(await readCode(` ${code}\n`, { key, now: '2027-01-31' }), { plan: 'pro', name: "Ali o'g'li", until: '2027-01-31', expired: false });
  assert.equal((await readCode(code, { key, now: '2027-02-01' })).expired, true);
  const [head, , sign] = code.split('.');
  const fake = toB64(new TextEncoder().encode(JSON.stringify({ p: 'pro', n: 'x' })));
  assert.equal(await readCode([head, fake, sign].join('.'), { key }), null);
  assert.equal(await readCode(code), null); // saytning kaliti boshqa
  assert.equal(await readCode(await makeCode({ plan: 'bepul', name: '' }, secret), { key }), null);
  for (const bad of ['', 'UY1', 'UY1..', null, 'salom']) assert.equal(await readCode(bad, { key }), null);
  assert.equal(PUBLIC_KEY.d, undefined, 'maxfiy kalit saytga tushmasin');
  assert.match(today(), /^\d{4}-\d\d-\d\d$/);
});

const base = { lotW: 20, lotD: 20, houseSotix: 2, floors: 2, bedrooms: 5, bathrooms: 2, boiler: true, laundry: true, pool: true, garage: 1, rooms: ['sport'] };
const round = (v) => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 : n)));

test("loyiha havolada butunligicha boradi va Telegramga sig'adi", async () => {
  for (const input of [base, { ...base, floors: 1, rooms: [] }]) {
    for (const plan of generatePlans(input).plans) {
      const full = createDesign(plan, input);
      autoFurnish(plan, input, full);
      for (const design of [full, scratchDesign(plan, input)]) {
        const text = await pack({ input, planId: plan.id, design, prices: { rom: 900000 }, by: { company: '<b>Usta</b>', phone: '+998' } });
        assert.ok(text.length < 3400, String(text.length));
        assert.match(text, /^[\w-]+$/);
        const got = await unpack(text);
        assert.deepEqual(round(got.design), round(design));
        assert.deepEqual([got.input, got.planId, got.prices, got.by.company], [input, plan.id, { rom: 900000 }, '<b>Usta</b>']);
      }
    }
  }
  assert.equal(escape('<b a="1">'), '&lt;b a=&quot;1&quot;&gt;');
});

test('buzilgan yoki yomon niyatli havola ochilmaydi', async () => {
  const plan = generatePlans(base).plans[0];
  const design = createDesign(plan, base);
  autoFurnish(plan, base, design);
  const good = { input: base, planId: plan.id, design };
  assert.equal(await unpack('abc'), null);
  assert.equal(await unpack(''), null);
  const tricks = [
    (g) => { g.design.items[0].color = '"><img src=x>'; },
    (g) => { g.design.items[0].id = '"x'; },
    (g) => { g.input.lotW = 1e9; },
    (g) => { g.planId = '<b>'; },
  ];
  for (const spoil of tricks) {
    const g = structuredClone(good);
    spoil(g);
    assert.equal(await unpack(await pack(g)), null);
  }
  assert.deepEqual((await unpack(await pack({ ...good, prices: { '"><b>': 5, rom: -1 } }))).prices, {});
});

test('tarif va do\'kon sozlamasi joyida', () => {
  assert.equal(TARIFFS.bepul.price, 0);
  assert.ok(TARIFFS.bepul.saves < TARIFFS.paket.saves && TARIFFS.paket.saves < TARIFFS.pro.saves);
  for (const s of SHOPS) for (const [type, g] of Object.entries(s.goods)) assert.ok(Object.hasOwn(ITEMS, type) && g.price > 0 && s.telegram);
});

test("PDF paketda chizma, ustalar va smeta bor, begona matn kod bo'lib qolmaydi", () => {
  for (const input of [base, { ...base, floors: 1 }]) {
    const plan = generatePlans(input).plans[0];
    const design = createDesign(plan, input);
    autoFurnish(plan, input, design);
    const list = shots(plan);
    assert.equal(list.filter((s) => s.mode === 'outside').length, 2);
    assert.equal(list.filter((s) => s.mode === 'top').length, plan.floors.length);
    const walks = list.filter((s) => s.mode === 'walk');
    assert.equal(walks.length, 6);
    assert.equal(new Set(walks.map((s) => s.room)).size, 6);
    const pictures = list.map((s) => ({ ...s, src: 'data:,' }));
    const pay = (extra) => albumHtml({ plan, input, design, prices: {}, pictures, ...extra });
    const own = pay({ brand: { company: '<script>x', phone: '1', logo: '"><b>' }, client: '<img>' });
    assert.ok(!own.includes('<script>x') && !own.includes('<img>') && !own.includes('src=""><b>') && !own.includes('NAMUNA'));
    assert.ok(!/undefined|NaN|\[object/.test(own));
    assert.equal(own.match(/<figure/g).length, list.length);
    assert.ok(own.includes("tasdiqlangan qurilish hujjati emas"));
    assert.ok(pay({ sample: true }).includes('NAMUNA'));
    assert.ok(pay({}).includes('<b>Uychi</b>') && !own.includes('Uychi'), "ustaning PDF ida faqat o'z nomi turadi");
  }
});

test("do'kon faqat o'zi sotadigan buyumda chiqadi", () => {
  const shops = [{ name: "A'lo <b>", telegram: 'alo', city: 'Toshkent', goods: { divan: { name: 'Divan 3', price: 4500000 } } }];
  assert.equal(shopLinks('kravat', shops), '');
  const html = shopLinks('divan', shops);
  assert.ok(html.includes('https://t.me/alo?text=') && html.includes('4 500 000') && !html.includes('<b>\u0022') && html.includes('&lt;b&gt;'));
});
