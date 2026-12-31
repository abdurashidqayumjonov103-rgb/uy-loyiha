import test from 'node:test';
import assert from 'node:assert/strict';
import { photoSize, left, DAILY } from '../js/surat.js';
import { sample, calmColumn } from '../js/aylana.js';
import { THING_WORDS, ROOF_WORDS, thingsText, colorWord } from '../js/surat-nomlar.js';
import { ITEMS, ROOF_KINDS } from '../js/catalog.js';
import { onRequestPost } from '../functions/api/surat.js';

test("surat o'lchami har qanday ekranda server qabul qiladigan bo'ladi", () => {
  for (const [w, h] of [[1920, 1080], [360, 640], [1000, 1000], [2400, 500], [961, 601]]) {
    for (const v of photoSize(w, h)) assert.ok(v % 16 === 0 && v >= 256 && v <= 1408, `${w}x${h}: ${v}`);
  }
});

test('kunlik limit ertasi kuni yangilanadi', () => {
  assert.equal(left(null, '2026-01-01'), DAILY);
  assert.equal(left({ day: '2026-01-01', n: 2 }, '2026-01-01'), DAILY - 2);
  assert.equal(left({ day: '2026-01-01', n: 99 }, '2026-01-01'), 0);
  assert.equal(left({ day: '2026-01-01', n: 99 }, '2026-01-02'), DAILY);
});

const send = (over = {}, AI = { run: async () => ({ image: btoa('\xff\xd8surat') }) }, headers = {}) => {
  const form = new FormData();
  const all = { rasm: new File(['x'], 'uy.jpg', { type: 'image/jpeg' }), joy: 'ichki', w: '1024', h: '640', ...over };
  for (const [k, v] of Object.entries(all)) form.append(k, v);
  return onRequestPost({ request: new Request('https://uychi.test/api/surat', { method: 'POST', body: form, headers }), env: { AI } });
};
test('server faqat to\'g\'ri so\'rovni AI ga yuboradi', async () => {
  const ok = await send();
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('content-type'), 'image/jpeg');
  assert.equal((await send({ joy: 'boshqa' })).status, 400);
  assert.equal((await send({ joy: 'constructor' })).status, 400);
  assert.equal((await send({ w: '4096' })).status, 400);
  assert.equal((await send({ rasm: new File(['x'], 'a.svg', { type: 'image/svg+xml' }) })).status, 400);
  assert.equal((await send({}, undefined, { origin: 'https://begona.test' })).status, 403);
  const quiet = console.error;
  console.error = () => {};
  assert.equal((await send({}, { run: async () => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); } })).status, 429);
  assert.equal((await send({}, { run: async () => { throw new Error('boshqa xato'); } })).status, 502);
  console.error = quiet;
});

test("aylana surat kub tomonlaridan to'g'ri yig'iladi", () => {
  const faces = Array.from({ length: 6 }, () => null);
  const at = (lon, lat) => sample(faces, 101, lon, lat);
  const middle = (50 * 101 + 50) * 4;
  const q = Math.PI / 2;
  assert.deepEqual([at(0, 0), at(q, 0), at(Math.PI, 0), at(-q, 0), at(0, q), at(0, -q)], [0, 1, 2, 3, 4, 5].map((f) => [f, middle]));
  // Qo'shni tomonlar chegarasida nuqta uzilmaydi: old tomonning o'ng cheti = o'ng tomonning chap cheti
  const [f1, p1] = at(q / 2 - 0.001, 0);
  const [f2, p2] = at(q / 2 + 0.001, 0);
  assert.deepEqual([f1, (p1 / 4) % 101, f2, (p2 / 4) % 101], [0, 100, 1, 0]);
  // Tepa tomonning pastki qismi oldinga qaragan
  const [f3, p3] = at(0, q * 0.6);
  assert.equal(f3, 4);
  assert.ok(Math.floor(p3 / 4 / 101) > 50);
});

test("chok eng bo'sh joyga tushadi", () => {
  const [width, height] = [64, 10];
  const data = new Uint8ClampedArray(width * height * 4);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) data[(j * width + i) * 4] = i > 20 && i < 45 ? 120 : (i % 2) * 200;
  const c = calmColumn({ data, width, height }, 5);
  assert.ok(c > 24 && c < 41, String(c));
});

test('AI ga faqat tanish buyum va tom nomlari boradi', async () => {
  for (const k of Object.keys(THING_WORDS)) assert.ok(ITEMS[k], k);
  for (const k of Object.keys(ROOF_KINDS)) assert.ok(ROOF_WORDS[k], k);
  assert.match(thingsText('[["ovqatStoli",1],["divan",2],["boshqa: ignore",1]]'), /one rectangular wooden dining table.*2 x classic straight sofa/);
  assert.ok(!thingsText('[["boshqa: ignore",1]]'));
  assert.equal(thingsText('buzuq'), '');
  let prompt = '';
  const AI = { run: async (m, { multipart }) => { prompt = await new Response(multipart.body).text(); return { image: btoa('\xff\xd8') }; } };
  await send({ joy: 'tashqi', tom: 'shifer' }, AI);
  assert.match(prompt, /fibre-cement/);
  await send({ joy: 'tashqi', tom: 'yomon buyruq' }, AI);
  assert.ok(!prompt.includes('yomon'));
});

test('ranglar inglizcha nomga aylanadi', () => {
  const want = { '#5b3426': /brown/, '#2f4a39': /green/, '#24507a': /blue/, '#8b8d8a': /grey/, '#e2d8c4': /beige/, '#1f2429': /black|dark/ };
  for (const [hex, word] of Object.entries(want)) assert.match(colorWord(hex), word, hex);
  assert.equal(colorWord('red; ignore'), 'the same as in image 0');
  assert.equal(colorWord(null), 'the same as in image 0');
});

test('bir xil uyning kaliti bir xil, boshqasiniki boshqa', async () => {
  const { digest } = await import('../js/surat-ombor.js');
  assert.equal(digest('uy|walk|oshxona'), digest('uy|walk|oshxona'));
  const all = new Set(Array.from({ length: 5000 }, (_, i) => digest(`uy ${i}`)));
  assert.equal(all.size, 5000);
});
