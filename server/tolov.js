// To'lov buyurtmalari: mijoz "To'lov qildim" deydi, sotuvchi Telegramda tasdiqlaydi yoki rad etadi.
// Kerakli sozlamalar Cloudflare'da turadi, bu yerga yozilmaydi: DB (D1 baza), BOT_TOKEN, ADMIN_ID, KARTA, KARTA_EGASI.
import { SITE, TARIFFS } from '../js/config.js';
import { makeCode } from '../js/license.js';

const NEEDS = ['DB', 'BOT_TOKEN', 'ADMIN_ID', 'KARTA', 'KARTA_EGASI'];
const DAY = 864e5;
const KEEP = 90 * DAY; // ism va telefon bundan ortiq saqlanmaydi
const MANY = 3; // bitta odam bir soatda
const FLOOD = 60; // hammasi bo'lib bir soatda: sotuvchining telefoni jiringlayvermasin
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hex = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const missing = (env) => NEEDS.filter((k) => !env[k]);
const money = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, ' ');
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, max);
/** Toshkent vaqtidagi sana, plus kun. */
const date = (now, plus = 0) => new Date(now + 5 * 36e5 + plus * DAY).toISOString().slice(0, 10);

async function tables(db) {
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS buyurtma (id TEXT PRIMARY KEY, raqam TEXT, tarif TEXT, narx INTEGER, ism TEXT, telefon TEXT, holat TEXT, kod TEXT, kim TEXT, vaqt INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS sozlama (nom TEXT PRIMARY KEY, qiymat TEXT)'),
  ]);
}
const setting = async (db, name) => (await db.prepare('SELECT qiymat FROM sozlama WHERE nom = ?').bind(name).first())?.qiymat ?? null;

/** Kod imzolaydigan kalit birinchi safar shu yerda yasaladi va bazadan chiqmaydi. */
async function signKey(db) {
  let saved = await setting(db, 'kalit');
  if (!saved) {
    const pair = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']);
    const key = await crypto.subtle.exportKey('jwk', pair.privateKey);
    await db.prepare('INSERT OR IGNORE INTO sozlama VALUES (?, ?)').bind('kalit', JSON.stringify(key)).run();
    saved = await setting(db, 'kalit'); // ikki so'rov birga kelsa ham kalit bitta qoladi
  }
  const { kty, crv, x, y, d } = JSON.parse(saved);
  return { secret: { kty, crv, x, y, d }, open: { kty, crv, x, y } };
}

const hookSecret = (env) => hex(`uychi|${env.BOT_TOKEN}`);
async function telegram(env, method, body) {
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const got = await res.json().catch(() => ({}));
  return got.ok === true;
}
/** Bot tugma bosilganini shu saytga aytadi. Token almashsa, qayta ulanadi. */
async function connect(env) {
  const secret = await hookSecret(env);
  if (await setting(env.DB, 'bot') === secret) return true;
  const ok = await telegram(env, 'setWebhook', { url: `${SITE}api/bot`, secret_token: secret, allowed_updates: ['callback_query'], drop_pending_updates: true });
  if (ok) await env.DB.prepare('INSERT OR REPLACE INTO sozlama VALUES (?, ?)').bind('bot', secret).run();
  return ok;
}

const card = (o, state) => `${state}\n\nBuyurtma: ${o.raqam}\nIsm: ${o.ism}\nTelefon: ${o.telefon}\nTarif: ${TARIFFS[o.tarif].name}\nSumma: ${money(o.narx)} so'm`;
const ASK = "\n\nAvval pul kartangizga tushganini bank ilovasidan ko'ring.";
const buttons = (id, both = true) => ({ inline_keyboard: [[{ text: '✅ Tasdiqlash', callback_data: `ha:${id}` }, ...(both ? [{ text: '❌ Rad etish', callback_data: `yoq:${id}` }] : [])]] });

/** GET: ?id bo'lsa buyurtma holati, bo'lmasa to'lov ma'lumoti. */
export async function info(request, env) {
  const id = new URL(request.url).searchParams.get('id');
  const lack = missing(env);
  if (lack.length) return json({ tayyor: false, kerak: lack });
  await tables(env.DB);
  if (id) {
    const o = await env.DB.prepare('SELECT holat, kod, raqam FROM buyurtma WHERE id = ?').bind(id).first();
    return o ? json(o) : json({ xato: 'topilmadi' }, 404);
  }
  await env.DB.prepare('DELETE FROM buyurtma WHERE vaqt < ?').bind(Date.now() - KEEP).run();
  const [key, bot] = [await signKey(env.DB), await connect(env)];
  if (!bot) return json({ tayyor: false, kerak: ['bot ulanmadi'], kalit: key.open });
  return json({ tayyor: true, karta: env.KARTA, egasi: env.KARTA_EGASI, kalit: key.open });
}

/** POST: yangi buyurtma. */
export async function order(request, env, now = Date.now()) {
  if (missing(env).length) return json({ xato: "To'lov hali ulanmagan." }, 503);
  const body = await request.json().catch(() => null);
  const t = Object.hasOwn(TARIFFS, body?.tarif) ? TARIFFS[body.tarif] : null;
  const [name, phone] = [clean(body?.ism, 60), clean(body?.telefon, 24)];
  if (!t?.price) return json({ xato: 'Tarif tanlanmagan.' }, 400);
  if (name.length < 2) return json({ xato: 'Ismingizni yozing.' }, 400);
  if (phone.replace(/\D/g, '').length < 9 || !/^[+\d ()-]+$/.test(phone)) return json({ xato: "Telefon raqamini to'liq yozing." }, 400);
  await tables(env.DB);
  const who = (await hex(`${env.BOT_TOKEN}|${request.headers.get('cf-connecting-ip') ?? ''}`)).slice(0, 24);
  const recent = await env.DB.prepare('SELECT COUNT(*) AS hammasi, SUM(kim = ?) AS shu FROM buyurtma WHERE vaqt > ?').bind(who, now - 36e5).first();
  if (recent.shu >= MANY || recent.hammasi >= FLOOD) return json({ xato: "Juda ko'p so'rov yuborildi. Bir soatdan keyin urinib ko'ring." }, 429);
  const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const o = { id, raqam: id.slice(0, 6).toUpperCase(), tarif: body.tarif, narx: t.price, ism: name, telefon: phone };
  await env.DB.batch([
    env.DB.prepare('DELETE FROM buyurtma WHERE vaqt < ?').bind(now - KEEP),
    env.DB.prepare('INSERT INTO buyurtma VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)').bind(id, o.raqam, o.tarif, o.narx, name, phone, 'kutilmoqda', who, now),
  ]);
  const sent = await telegram(env, 'sendMessage', { chat_id: env.ADMIN_ID, text: card(o, "🔔 Yangi to'lov") + ASK, reply_markup: buttons(id) }).catch(() => false);
  if (!sent) {
    await env.DB.prepare('DELETE FROM buyurtma WHERE id = ?').bind(id).run();
    return json({ xato: "Xabar sotuvchiga yetmadi. Birozdan keyin qayta bosing." }, 502);
  }
  return json({ id, raqam: o.raqam, holat: 'kutilmoqda' });
}

/** Telegram tugmasi bosildi. */
export async function button(request, env, now = Date.now()) {
  if (missing(env).length || request.headers.get('x-telegram-bot-api-secret-token') !== await hookSecret(env)) return json({ xato: "ruxsat yo'q" }, 403);
  const q = (await request.json().catch(() => null))?.callback_query;
  const [, act, id] = /^(ha|yoq):([0-9a-f]{32})$/.exec(q?.data ?? '') ?? [];
  if (!act || String(q.from?.id) !== String(env.ADMIN_ID).trim()) return json({ ok: true });
  const answer = (text) => telegram(env, 'answerCallbackQuery', { callback_query_id: q.id, text });
  const o = await env.DB.prepare('SELECT * FROM buyurtma WHERE id = ?').bind(id).first();
  if (!o) {
    await answer('Bu buyurtma topilmadi: juda eski.');
    return json({ ok: true });
  }
  let state = o.holat;
  if (act === 'ha' && state !== 'tasdiqlandi') {
    const { secret } = await signKey(env.DB);
    const code = await makeCode({ plan: o.tarif, name: o.ism, until: o.tarif === 'pro' ? date(now, 30) : null }, secret);
    await env.DB.prepare("UPDATE buyurtma SET holat = 'tasdiqlandi', kod = ? WHERE id = ? AND holat != 'tasdiqlandi'").bind(code, id).run();
    state = 'tasdiqlandi';
  } else if (act === 'yoq' && state === 'kutilmoqda') {
    await env.DB.prepare("UPDATE buyurtma SET holat = 'rad' WHERE id = ? AND holat = 'kutilmoqda'").bind(id).run();
    state = 'rad';
  }
  const yes = state === 'tasdiqlandi';
  await answer(yes ? 'Tasdiqlandi, mijozda ochildi.' : 'Rad etildi.');
  if (q.message) await telegram(env, 'editMessageText', { chat_id: q.message.chat.id, message_id: q.message.message_id, text: card(o, yes ? '✅ Tasdiqlandi' : "❌ Rad etildi (xato bo'lsa, tasdiqlash mumkin)"), ...(yes ? {} : { reply_markup: buttons(id, false) }) });
  return json({ ok: true });
}
