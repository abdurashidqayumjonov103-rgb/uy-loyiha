import test from 'node:test';
import assert from 'node:assert/strict';
import { photoSize, left, DAILY } from '../js/surat.js';
import { onRequestPost } from '../functions/api/surat.js';

test("surat o'lchami har qanday ekranda server qabul qiladigan bo'ladi", () => {
  for (const [w, h] of [[1920, 1080], [360, 640], [1000, 1000], [2400, 500], [961, 601]]) {
    for (const v of photoSize(w, h)) assert.ok(v % 16 === 0 && v >= 256 && v <= 1024, `${w}x${h}: ${v}`);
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
