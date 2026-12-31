// To'lov: buyurtma, Telegramdagi tasdiq va rad, begonalardan himoya.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { info, order, button, setup as install } from '../server/tolov.js';
import { readCode } from '../js/license.js';

/** Cloudflare D1 ning shu yerda ishlatiladigan qismi. */
export function fakeD1() {
  const db = new DatabaseSync(':memory:');
  const prepare = (sql, args = []) => ({
    bind: (...v) => prepare(sql, v),
    first: async () => db.prepare(sql).get(...args) ?? null,
    run: async () => db.prepare(sql).run(...args),
  });
  return { prepare, batch: async (list) => { for (const s of list) await s.run(); } };
}
const setup = () => {
  const sent = [];
  globalThis.fetch = async (url, { body }) => {
    const got = body instanceof FormData ? Object.fromEntries(body) : JSON.parse(body);
    sent.push([String(url).split('/').at(-1), got]);
    return new Response(JSON.stringify({ ok: setup.up, result: String(url).endsWith('getMe') ? { username: 'sinov_bot' } : true }));
  };
  setup.up = true;
  return { sent, env: { DB: fakeD1(), BOT_TOKEN: '1:sinov', ADMIN_ID: '777', KARTA: '8600 0000 0000 0000', KARTA_EGASI: 'SINOV' } };
};
const JPG = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8])]);
const post = (body, ip = '1.1.1.1', chek = JPG) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(body ?? {})) form.append(k, v);
  if (chek) form.append('chek', chek, 'x');
  return new Request('https://x/api/tolov', { method: 'POST', headers: { 'cf-connecting-ip': ip }, body: form });
};
const good = { tarif: 'pro', ism: 'Alisher', telefon: '+998 90 123 45 67' };
const look = async (env, id = '') => (await info(new Request(`https://x/api/tolov${id && `?id=${id}`}`), env)).json();
const press = (secret, data, from = 777) => new Request('https://x/api/bot', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify({ callback_query: { id: 'q', from: { id: from }, data, message: { message_id: 5, chat: { id: 777 }, photo: [{}] } } }) });

test("sozlanmagan bo'lsa yopiq turadi va faqat yetishmagan nomni aytadi", async () => {
  assert.deepEqual(await look({ BOT_TOKEN: 'maxfiy' }), { tayyor: false, kerak: ['DB', 'ADMIN_ID', 'KARTA', 'KARTA_EGASI'] });
  assert.equal((await order(post(good), {})).status, 503);
  assert.equal((await button(press('', 'ha:1'), {})).status, 403);
});

test('tasdiqlansa kod ochiladi, begona tasdiqlay olmaydi', async () => {
  const { env, sent } = setup();
  const about = await look(env);
  assert.equal(about.tayyor, true);
  assert.equal(about.kalit.d, undefined, 'maxfiy kalit chiqmasin');
  assert.doesNotMatch(JSON.stringify(about), /sinov|777/);
  const secret = sent.find(([m]) => m === 'setWebhook')[1].secret_token;
  await look(env);
  assert.equal(sent.filter(([m]) => m === 'setWebhook').length, 1);

  const now = Date.UTC(2027, 0, 31, 20); // Toshkentda 1-fevral
  const { id } = await (await order(post(good), env, now)).json();
  const [how, message] = sent.at(-1);
  assert.equal(how, 'sendPhoto');
  assert.equal(message.photo.size, JPG.size);
  assert.match(message.reply_markup, new RegExp(`ha:${id}`));
  assert.equal(message.chat_id, '777');
  assert.match(message.caption, /Alisher[\s\S]*Usta Pro[\s\S]*149 000/);
  assert.equal((await look(env, id)).holat, 'kutilmoqda');

  assert.equal((await button(press('boshqa', `ha:${id}`), env, now)).status, 403);
  await button(press(secret, `ha:${id}`, 778), env, now);
  assert.deepEqual([(await look(env, id)).holat, (await look(env, id)).kod], ['kutilmoqda', null]);

  await button(press(secret, `ha:${id}`), env, now);
  const done = await look(env, id);
  assert.equal(done.holat, 'tasdiqlandi');
  assert.equal(sent.at(-1)[0], 'editMessageCaption');
  assert.match(sent.at(-1)[1].caption, /^✅/);
  assert.deepEqual(await readCode(done.kod, { key: about.kalit, now: '2027-02-01' }), { plan: 'pro', name: 'Alisher', until: '2027-03-03', expired: false });
  assert.equal(await readCode(done.kod), null); // ochiq kalit saytga yozilmaguncha o'tmaydi
  await button(press(secret, `ha:${id}`), env, now + 9e8);
  await button(press(secret, `yoq:${id}`), env, now);
  assert.equal((await look(env, id)).kod, done.kod); // ikkinchi bosish hech narsani o'zgartirmaydi
});

test("rad etilsa kod yo'q, adashilgan bo'lsa keyin tasdiqlanadi", async () => {
  const { env, sent } = setup();
  await look(env);
  const secret = sent[0][1].secret_token;
  const { id } = await (await order(post({ ...good, tarif: 'paket' }), env)).json();
  await button(press(secret, `yoq:${id}`), env);
  assert.deepEqual([(await look(env, id)).holat, (await look(env, id)).kod], ['rad', null]);
  await button(press(secret, `ha:${id}`), env);
  const { kod } = await look(env, id);
  assert.equal((await readCode(kod, { key: (await look(env)).kalit })).until, null);
});

test("noto'g'ri, ko'p va yetib bormagan so'rov buyurtma bo'lmaydi", async () => {
  const { env } = setup();
  for (const bad of [null, {}, { ...good, tarif: 'bepul' }, { ...good, tarif: '__proto__' }, { ...good, ism: ' ' }, { ...good, telefon: '123' }, { ...good, telefon: 'x998901234567' }]) assert.equal((await order(post(bad), env)).status, 400);
  for (const chek of [null, new Blob([]), new Blob(['<script>alert(1)</script>']), new Blob([await JPG.arrayBuffer(), new Uint8Array(5.1e6)])]) assert.ok((await order(post(good, '3.3.3.3', chek), env)).status >= 400);
  setup.up = false;
  assert.equal((await order(post(good), env)).status, 502);
  setup.up = true;
  for (let i = 0; i < 3; i++) assert.equal((await order(post(good), env)).status, 200);
  assert.equal((await order(post(good), env)).status, 429);
  assert.equal((await order(post(good, '2.2.2.2'), env)).status, 200);
  assert.equal((await info(new Request('https://x/api/tolov?id=yoq'), env)).status, 404);
});

test('bir martalik sozlash: token va karta kiradi, egasi Start bosib ulanadi, keyin havola yopiladi', async () => {
  const { sent, env: { DB } } = setup();
  const env = { DB };
  await look(env);
  const kod = 'bir-martalik';
  const put = (until) => DB.prepare('INSERT OR REPLACE INTO sozlama VALUES (?, ?)').bind('sozlash', `${createHash('sha256').update(kod).digest('hex')}|${until}`).run();
  const token = `12345678:${'a'.repeat(35)}`;
  const form = { kod, token, karta: '8600-1234 1234 1234', egasi: 'Alisher V' };
  const go = (body) => install(new Request('https://x', { method: 'POST', body: JSON.stringify(body) }), env);
  assert.equal((await go(form)).status, 403); // havola hali berilmagan
  await put(Date.now() - 1);
  assert.equal((await go(form)).status, 403);
  await put(Date.now() + 1e6);
  for (const bad of [{ kod: 'x' }, { token: '123' }, { karta: '8600' }, { egasi: '' }]) assert.notEqual((await go({ ...form, ...bad })).status, 200);
  const { havola } = await (await go(form)).json();
  const secret = sent.findLast(([m]) => m === 'setWebhook')[1].secret_token;
  assert.deepEqual((await look(env)).kerak, ['ADMIN_ID']);
  const start = (text, from) => button(new Request('https://x', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify({ message: { text, from: { id: from }, chat: { id: from, type: 'private' } } }) }), env);
  await start('/start', 5);
  await start(`/start ${'0'.repeat(32)}`, 5);
  assert.deepEqual((await look(env)).kerak, ['ADMIN_ID']);
  await start(`/start ${havola.split('=')[1]}`, 777);
  await start(`/start ${havola.split('=')[1]}`, 5); // ikkinchi odam o'tolmaydi
  const about = await look(env);
  assert.deepEqual([about.tayyor, about.karta, about.egasi], [true, '8600 1234 1234 1234', 'ALISHER V']);
  assert.doesNotMatch(JSON.stringify(about), /aaaa|777/);
  await order(post(good), env);
  assert.equal(sent.at(-1)[1].chat_id, '777');
  assert.equal((await go(form)).status, 403);
});
