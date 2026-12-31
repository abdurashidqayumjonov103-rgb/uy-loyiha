// To'lov buyurtmalari: mijoz "To'lov qildim" deydi, sotuvchi Telegramda tasdiqlaydi yoki rad etadi.
// Bot tokeni, karta va sotuvchining Telegram raqami bu yerga yozilmaydi: ular bir martalik sozlash.html sahifasida
// kiritilib, D1 bazada (DB) turadi. Xohlansa, Cloudflare o'zgaruvchisi qilib ham qo'yiladi.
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
const put = (db, name, value) => db.prepare('INSERT OR REPLACE INTO sozlama VALUES (?, ?)').bind(name, value);
const drop = (db, name) => db.prepare('DELETE FROM sozlama WHERE nom = ?').bind(name);
const random = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Cloudflare o'zgaruvchilari va bazadagi sozlamalar birga. */
async function full(env) {
  if (!env.DB) return env;
  await tables(env.DB);
  const all = { ...env, DB: env.DB };
  for (const k of NEEDS) all[k] ??= await setting(env.DB, `env:${k}`);
  return all;
}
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
async function telegram(env, method, body, file = null) {
  let sent = { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  if (file) {
    const form = new FormData();
    for (const [k, v] of Object.entries(body)) form.append(k, typeof v === 'string' ? v : JSON.stringify(v));
    form.append(file.kind, new Blob([file.bytes], { type: file.type }), file.name);
    sent = { body: form };
  }
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, { method: 'POST', ...sent });
  const got = await res.json().catch(() => ({}));
  return got.ok === true && (got.result ?? true);
}
/** Bot tugma bosilganini shu saytga aytadi. Token almashsa, qayta ulanadi. */
async function connect(env) {
  const secret = await hookSecret(env);
  if (await setting(env.DB, 'bot') === secret) return true;
  const ok = await telegram(env, 'setWebhook', { url: `${SITE}api/bot`, secret_token: secret, allowed_updates: ['callback_query', 'message'], drop_pending_updates: true });
  if (ok) await env.DB.prepare('INSERT OR REPLACE INTO sozlama VALUES (?, ?)').bind('bot', secret).run();
  return ok;
}

const card = (o, state) => `${state}\n\nBuyurtma: ${o.raqam}\nIsm: ${o.ism}\nTelefon: ${o.telefon}\nTarif: ${TARIFFS[o.tarif].name}\nSumma: ${money(o.narx)} so'm`;
const ASK = "\n\nChek rasmini yasash oson: avval pul kartangizga tushganini bank ilovasidan ko'ring.";
const HEAVY = 5e6; // chekning eng katta hajmi, bayt
/** Chek: turi nomiga emas, faylning boshiga qarab aniqlanadi. Saqlanmaydi, to'g'ri Telegramga ketadi. */
async function receipt(file) {
  if (!file || typeof file === 'string' || !file.size || file.size > HEAVY) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = String.fromCharCode(...bytes.subarray(0, 12));
  if (head.startsWith('\xff\xd8\xff')) return { bytes, kind: 'photo', type: 'image/jpeg', name: 'chek.jpg' };
  if (head.startsWith('\x89PNG')) return { bytes, kind: 'photo', type: 'image/png', name: 'chek.png' };
  if (head.startsWith('RIFF') && head.endsWith('WEBP')) return { bytes, kind: 'photo', type: 'image/webp', name: 'chek.webp' };
  if (head.startsWith('%PDF-')) return { bytes, kind: 'document', type: 'application/pdf', name: 'chek.pdf' };
  return null;
}
const buttons = (id, both = true) => ({ inline_keyboard: [[{ text: '✅ Tasdiqlash', callback_data: `ha:${id}` }, ...(both ? [{ text: '❌ Rad etish', callback_data: `yoq:${id}` }] : [])]] });

/** GET: ?id bo'lsa buyurtma holati, bo'lmasa to'lov ma'lumoti. */
export async function info(request, raw) {
  const env = await full(raw);
  const id = new URL(request.url).searchParams.get('id');
  const lack = missing(env);
  if (lack.length) return json({ tayyor: false, kerak: lack });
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
export async function order(request, raw, now = Date.now()) {
  const env = await full(raw);
  if (missing(env).length) return json({ xato: "To'lov hali ulanmagan." }, 503);
  if (Number(request.headers.get('content-length')) > HEAVY * 1.1) return json({ xato: 'Chek fayli juda katta, 5 MB dan oshmasin.' }, 413);
  const form = await request.formData().catch(() => null);
  const body = form && { tarif: form.get('tarif'), ism: form.get('ism'), telefon: form.get('telefon') };
  const t = Object.hasOwn(TARIFFS, body?.tarif) ? TARIFFS[body.tarif] : null;
  const [name, phone] = [clean(body?.ism, 60), clean(body?.telefon, 24)];
  if (!t?.price) return json({ xato: 'Tarif tanlanmagan.' }, 400);
  if (name.length < 2) return json({ xato: 'Ismingizni yozing.' }, 400);
  if (phone.replace(/\D/g, '').length < 9 || !/^[+\d ()-]+$/.test(phone)) return json({ xato: "Telefon raqamini to'liq yozing." }, 400);
  const check = await receipt(form.get('chek'));
  if (!check) return json({ xato: "Chek rasmini qo'ying: rasm yoki PDF, 5 MB gacha." }, 400);
  const who = (await hex(`${env.BOT_TOKEN}|${request.headers.get('cf-connecting-ip') ?? ''}`)).slice(0, 24);
  const recent = await env.DB.prepare('SELECT COUNT(*) AS hammasi, SUM(kim = ?) AS shu FROM buyurtma WHERE vaqt > ?').bind(who, now - 36e5).first();
  if (recent.shu >= MANY || recent.hammasi >= FLOOD) return json({ xato: "Juda ko'p so'rov yuborildi. Bir soatdan keyin urinib ko'ring." }, 429);
  const id = random();
  const o = { id, raqam: id.slice(0, 6).toUpperCase(), tarif: body.tarif, narx: t.price, ism: name, telefon: phone };
  await env.DB.batch([
    env.DB.prepare('DELETE FROM buyurtma WHERE vaqt < ?').bind(now - KEEP),
    env.DB.prepare('INSERT INTO buyurtma VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)').bind(id, o.raqam, o.tarif, o.narx, name, phone, 'kutilmoqda', who, now),
  ]);
  const sent = await telegram(env, check.kind === 'photo' ? 'sendPhoto' : 'sendDocument', { chat_id: String(env.ADMIN_ID), caption: card(o, "🔔 Yangi to'lov") + ASK, reply_markup: buttons(id) }, check).catch(() => false);
  if (!sent) {
    await env.DB.prepare('DELETE FROM buyurtma WHERE id = ?').bind(id).run();
    return json({ xato: "Xabar sotuvchiga yetmadi. Birozdan keyin qayta bosing." }, 502);
  }
  return json({ id, raqam: o.raqam, holat: 'kutilmoqda' });
}

/** Telegram tugmasi bosildi. */
export async function button(request, raw, now = Date.now()) {
  const env = await full(raw);
  if (!env.DB || !env.BOT_TOKEN || request.headers.get('x-telegram-bot-api-secret-token') !== await hookSecret(env)) return json({ xato: "ruxsat yo'q" }, 403);
  const update = await request.json().catch(() => null);
  if (update?.message) return owner(update.message, env);
  if (missing(env).length) return json({ ok: true });
  const q = update?.callback_query;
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
  const withFile = q.message?.photo || q.message?.document;
  if (q.message) await telegram(env, withFile ? 'editMessageCaption' : 'editMessageText', { chat_id: q.message.chat.id, message_id: q.message.message_id, [withFile ? 'caption' : 'text']: card(o, yes ? '✅ Tasdiqlandi' : "❌ Rad etildi (xato bo'lsa, tasdiqlash mumkin)"), ...(yes ? {} : { reply_markup: buttons(id, false) }) });
  return json({ ok: true });
}

/** Sotuvchi bir martalik havola bilan "Start" bosdi: buyurtmalar endi unga keladi. */
async function owner(message, env) {
  const [, code] = /^\/start ([0-9a-f]{32})$/.exec(message.text ?? '') ?? [];
  const want = await setting(env.DB, 'egalik');
  if (!code || !want || message.chat?.type !== 'private' || await hex(code) !== want) return json({ ok: true });
  await env.DB.batch([put(env.DB, 'env:ADMIN_ID', String(message.from.id)), drop(env.DB, 'egalik'), drop(env.DB, 'sozlash')]);
  await telegram(env, 'sendMessage', { chat_id: message.from.id, text: "✅ Ulandi! Mijoz to'lov qilganini aytsa, shu yerga xabar keladi. Pul tushganini bank ilovasidan ko'rib, keyin tasdiqlang." });
  return json({ ok: true });
}

/** Bir martalik sozlash. Kodning o'zi emas, xeshi va muddati bazaga oldindan yozib qo'yiladi: "xesh|muddat". */
export async function setup(request, raw, now = Date.now()) {
  if (!raw.DB) return json({ xato: 'Baza ulanmagan.' }, 503);
  await tables(raw.DB);
  const body = await request.json().catch(() => null);
  const [want, until] = (await setting(raw.DB, 'sozlash') ?? '').split('|');
  if (!want || now > Number(until) || await hex(String(body?.kod ?? '')) !== want) return json({ xato: "Havola eskirgan yoki ishlatib bo'lingan. Yangisini so'rang." }, 403);
  const token = clean(body.token, 100);
  const number = String(body.karta ?? '').replace(/\D/g, '');
  const name = clean(body.egasi, 60);
  if (!/^\d{5,}:[\w-]{30,}$/.test(token)) return json({ xato: "Token to'liq emas. BotFather yozgan qatorni boshidan oxirigacha nusxalang." }, 400);
  if (number.length !== 16) return json({ xato: "Karta raqami 16 ta raqam bo'lishi kerak." }, 400);
  if (name.length < 3) return json({ xato: 'Karta egasining ismini yozing.' }, 400);
  const env = { ...raw, DB: raw.DB, BOT_TOKEN: token };
  const me = await telegram(env, 'getMe', {}).catch(() => false);
  if (!me) return json({ xato: "Telegram bu tokenni tanimadi. Uni BotFather'dan qayta nusxalang." }, 400);
  if (!await connect(env).catch(() => false)) return json({ xato: "Bot ulanmadi. Bir daqiqadan keyin qayta bosing." }, 502);
  const claim = random();
  await raw.DB.batch([
    put(raw.DB, 'env:BOT_TOKEN', token), put(raw.DB, 'env:KARTA', number.replace(/(\d{4})(?=\d)/g, '$1 ')), put(raw.DB, 'env:KARTA_EGASI', name.toUpperCase()),
    put(raw.DB, 'egalik', await hex(claim)), drop(raw.DB, 'env:ADMIN_ID'),
  ]);
  return json({ havola: `https://t.me/${me.username}?start=${claim}`, bot: me.username });
}
