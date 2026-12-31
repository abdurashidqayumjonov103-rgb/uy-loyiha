// Surat rejimi: qurilgan uy 3D emas, AI chizgan suratdek ko'rinadi (functions/api/surat.js).
// Xonada atrofni to'liq ko'rsatadigan aylana surat, ko'chada uyning to'rt tomonidan surat.
import { digest, recall, remember } from './surat-ombor.js';
import { createSphere, prepare, finish, cutPart, matchPart } from './aylana.js';

const SIDE = 1024; // telefon ekraniga yetadi
const WIDE = 1408; // katta ekranda
/** Bitta telefon yoki kompyuterga kunlik ulush: bepul limit hammaga yetsin. Aylana surat 2, tekis surat va tiniqlangan bo'lak 1 ulush oladi. */
export const DAILY = 48;
const KEY = 'uychi/surat';
const NOTE = "Uychi. AI yordamida, taxminiy ko'rinish";

/** Surat o'lchami: uzun tomoni 1024 yoki 1408, ikkalasi ham 16 ga bo'linadi. */
export function photoSize(w, h) {
  const long = Math.max(w, h) > 1200 ? WIDE : SIDE;
  const k = long / Math.max(w, h);
  const fit = (v) => Math.max(256, Math.min(long, Math.round((v * k) / 16) * 16));
  return [fit(w), fit(h)];
}
/** Bugun yana nechta olish mumkin. saved: {day, n} */
export const left = (saved, day) => Math.max(0, DAILY - (saved?.day === day ? Number(saved.n) || 0 : 0));

const today = () => new Date().toISOString().slice(0, 10);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const count = (share) => {
  const day = today();
  try { localStorage.setItem(KEY, JSON.stringify({ day, n: DAILY - left(read(), day) + share })); } catch { /* xotira yopiq */ }
};
const load = (src) => new Promise((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => no(new Error('rasm ochilmadi'));
  img.src = src;
});
const canvasOf = (img, w, h) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const k = Math.max(w / img.width, h / img.height);
  c.getContext('2d').drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
  return c;
};
const blobOf = (c, q) => new Promise((ok) => { c.toBlob(ok, 'image/jpeg', q); });

/** Surat pastiga AI ekanini yozadi: birov uni haqiqiy uy deb o'ylamasin. */
function sign(c) {
  const x = c.getContext('2d');
  const size = Math.max(13, Math.round(c.width / 62));
  x.font = `600 ${size}px Onest, sans-serif`;
  const w = x.measureText(NOTE).width;
  x.fillStyle = 'rgb(16 22 36 / 0.6)';
  x.fillRect(c.width - w - size * 1.4, c.height - size * 2, w + size * 1.4, size * 2);
  x.fillStyle = '#fff';
  x.fillText(NOTE, c.width - w - size * 0.7, c.height - size * 0.68);
}

/** Kadrni AI ga yuboradi, tayyor suratni canvas qilib qaytaradi. Limit tugagan bo'lsa error.limit bor. */
async function develop(frame, place, share, facts, before = null) {
  const stop = (limit) => Object.assign(new Error('limit'), { limit });
  if (left(read(), today()) < share) throw stop('men');
  const form = new FormData();
  form.append('rasm', await blobOf(frame, 0.92), 'uy.jpg');
  if (before) form.append('oldingi', await blobOf(canvasOf(before, 512, 320), 0.88), 'oldingi.jpg');
  form.append('joy', place);
  for (const [k, v] of Object.entries(facts)) form.append(k, v);
  form.append('w', frame.width);
  form.append('h', frame.height);
  const res = await fetch('/api/surat', { method: 'POST', body: form, signal: AbortSignal.timeout(90000) });
  if (res.status === 429) throw stop('hamma');
  if (!res.ok) throw new Error(await res.text());
  const url = URL.createObjectURL(await res.blob());
  const photo = canvasOf(await load(url), frame.width, frame.height);
  URL.revokeObjectURL(url);
  count(share);
  return photo;
}

/**
 * view: built() - uy bitgan; mode() - 'walk', 'outside', 'top'; scene() - xona va uy holati (o'zgarsa boshqa matn);
 * things() - xonadagi buyumlar [[tur, soni]]; house() - tom turi va ranglar; rested() - mebel va nur tayyor; panorama() - {canvas, yaw}; corner(n) - uyning n-tomoni.
 * onChange(photo) - ekranda surat bormi. rooms() - [{id, name}], now() - turgan joyi, go(id) - boshqa joyga o'tish ('tashqi' - ko'cha).
 */
export function createSurat(stage, view, onChange) {
  const el = (tag, className, extra = {}) => Object.assign(document.createElement(tag), { className, ...extra });
  const layer = el('div', 'surat-layer');
  const round = el('canvas', 'surat-round', { tabIndex: 0 });
  round.setAttribute('role', 'application');
  round.setAttribute('aria-label', "Xonaning surati. Atrofga qarash uchun suring yoki strelkalarni bosing.");
  const flats = [el('img', 'surat-flat', { alt: '' }), el('img', 'surat-flat', { alt: '' })];
  const turns = el('div', 'surat-turns');
  turns.innerHTML = '<button type="button" data-turn="-1" aria-label="Uyning chap tomoni">‹</button><button type="button" data-turn="1" aria-label="Uyning o\'ng tomoni">›</button>';
  layer.append(round, ...flats, turns);
  const badge = el('p', 'overlay surat-badge', { hidden: true });
  badge.setAttribute('role', 'status');
  const strip = el('div', 'surat-strip');
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', 'Xonalar');
  strip.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) view.go(b.dataset.go); });
  // Surat tayyor bo'lguncha 3D ko'rinmaydi: uning o'rnida parda turadi
  const curtain = el('div', 'surat-curtain', { hidden: true });
  curtain.innerHTML = '<p role="status"></p><progress aria-label="Surat tayyorlanyapti"></progress><button type="button" data-do="skip">Kutmasdan 3D da ko\'rish</button>';
  curtain.querySelector('button').addEventListener('click', () => view.edit());
  stage.append(layer, curtain, badge, strip);
  /** Uy bitgan, surat rejimi yoqiq, lekin hali surat yo'q. */
  function veil() {
    const wait = on && !shown && Boolean(sphere) && view.built() && view.mode() !== 'top';
    if (wait) {
      const name = view.mode() === 'walk' ? view.rooms().find((r) => r.id === view.now())?.name ?? 'Xona' : 'Uyingiz';
      const none = missing.has(keyOf());
      const text = none ? `${off}.` : `${name} suratga olinyapti…`;
      curtain.querySelector('progress').hidden = none;
      curtain.querySelector('button').textContent = none ? "Hozircha 3D da ko'rish" : "Kutmasdan 3D da ko'rish";
      const p = curtain.querySelector('p');
      if (p.textContent !== text) p.textContent = text;
    }
    if (curtain.hidden === wait) {
      curtain.hidden = !wait;
      stage.classList.toggle('photo-wait', wait);
    }
    if (wait && stripAt !== view.now()) drawStrip();
  }
  const thumbs = new Map(); // joy -> kichik rasm
  let stripAt = '';
  function drawStrip() {
    const now = view.now();
    stripAt = now;
    const list = [{ id: 'tashqi', name: 'Tashqari' }, ...view.rooms()];
    strip.replaceChildren(...list.map(({ id, name }) => {
      const b = el('button', '', { type: 'button' });
      b.dataset.go = id;
      b.setAttribute('aria-pressed', String(id === now));
      const pic = thumbs.get(id);
      if (pic) b.style.backgroundImage = `url(${pic})`;
      b.append(el('span', '', { textContent: name }));
      return b;
    }));
    strip.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function thumb(canvas, walk) {
    const c = Object.assign(document.createElement('canvas'), { width: 160, height: 120 });
    const [w, h] = walk ? [canvas.width * 0.24, canvas.width * 0.18] : [Math.min(canvas.width, canvas.height * 1.33), Math.min(canvas.height, canvas.width * 0.75)];
    c.getContext('2d').drawImage(canvas, (canvas.width - w) / 2, walk ? canvas.height * 0.36 : (canvas.height - h) / 2, w, h, 0, 0, 160, 120);
    thumbs.set(view.now(), c.toDataURL('image/jpeg', 0.8));
  }
  const sphere = createSphere(round, () => { if (badge.textContent.startsWith('Atrofga')) say(''); });

  const photos = new Map(); // kalit -> {canvas, turn, url}
  const going = new Map(); // kalit -> hozir olinayotgan surat
  let on = true; // surat rejimi: o'chiq bo'lsa, odam 3D da o'zgartiryapti
  let shown = null; // ekrandagi suratning kaliti
  let scene = '';
  let since = 0;
  let side = 0; // tashqarida uyning qaysi tomoni
  const missing = new Set(); // limit tugagani uchun surati yo'q joylar
  let off = ''; // surat olib bo'lmasligining sababi
  let sayTimer;

  function say(text, wait = 0) {
    clearTimeout(sayTimer);
    badge.textContent = text;
    badge.hidden = !text;
    if (wait) sayTimer = setTimeout(() => say(''), wait);
  }
  const keyOf = () => (view.mode() === 'walk' ? scene : `${scene}|${((side % 4) + 4) % 4}`);
  function clear() {
    shown = null;
    layer.classList.remove('on');
    if (!off) say('');
    onChange(false);
  }
  function keep(key, photo) {
    photos.set(key, photo);
    if (photos.size <= 14) return;
    const [old, { url }] = photos.entries().next().value;
    photos.delete(old);
    if (url) URL.revokeObjectURL(url);
  }
  /** Uyning o'zi o'zgarmasa, bu kalit ham o'zgarmaydi: ertaga yoki sahifa yangilanganda ham surat topiladi. */
  const stamp = () => digest([view.whole(), view.mode(), view.mode() === 'walk' ? view.now() : `${((side % 4) + 4) % 4}|${(stage.clientWidth / stage.clientHeight).toFixed(1)}`].join('|'));
  const canvasFrom = async (blob) => {
    const url = URL.createObjectURL(blob);
    try {
      const img = await load(url);
      return canvasOf(img, img.width, img.height);
    } finally { URL.revokeObjectURL(url); }
  };
  async function store(photo) {
    const parts = await Promise.all([...(photo.parts ?? [])].map(async ([i, c]) => [i, await blobOf(c, 0.92)]));
    await remember(photo.stamp, { photo: await blobOf(photo.canvas, 0.94), turn: photo.turn, yaw: photo.yaw, pitch: photo.pitch, parts });
  }
  async function saved(key) {
    const got = await recall(key);
    if (!got) return null;
    const canvas = await canvasFrom(got.photo);
    if (got.turn === undefined) return { stamp: key, canvas, url: URL.createObjectURL(got.photo) };
    const parts = new Map(await Promise.all(got.parts.map(async ([i, b]) => [i, await canvasFrom(b)])));
    return { stamp: key, canvas, turn: got.turn, yaw: got.yaw, pitch: got.pitch, parts };
  }
  async function shootRoom() {
    const frame = view.panorama();
    const { canvas, turn } = prepare(frame.canvas);
    const photo = await develop(canvas, 'aylana', 2, { buyumlar: JSON.stringify(view.things()) });
    return { canvas: finish(photo, canvas), turn, yaw: frame.yaw, pitch: frame.pitch, parts: new Map() };
  }
  async function shootSide(n) {
    const img = await load(view.corner(n));
    const other = [0, 1, 2, 3].map((k) => photos.get(`${scene}|${k}`)).find(Boolean); // to'rttala tomoni bir xil uydek chiqsin
    const canvas = await develop(canvasOf(img, ...photoSize(img.width, img.height)), 'tashqi', 1, view.house(), other?.canvas);
    return { canvas, url: URL.createObjectURL(await blobOf(canvas, 0.94)) };
  }
  function lay(key) {
    const photo = photos.get(key);
    const walk = view.mode() === 'walk';
    if (walk) {
      sphere.set(photo.canvas, photo.yaw - photo.turn, photo.pitch);
      photo.parts.forEach((part, i) => sphere.detail(i, part, 1));
    }
    else {
      const [now, next] = flats[0].classList.contains('now') ? flats : [flats[1], flats[0]];
      next.src = photo.url;
      next.classList.add('now');
      now.classList.remove('now');
    }
    layer.classList.toggle('walk', walk);
    layer.classList.add('on');
    curtain.hidden = true;
    stage.classList.remove('photo-wait');
    const first = !shown;
    shown = key;
    drawStrip();
    say(first ? (walk ? 'Atrofga qarash uchun suring' : 'Boshqa tomonini ko\'rish uchun suring') : '', 4000);
    if (first) onChange(true);
  }
  function take() {
    const key = keyOf();
    if (photos.has(key)) {
      lay(key);
      return;
    }
    if (shown) say('Shu tomoni suratga olinyapti…');
    if (going.has(key)) return;
    const id = stamp();
    const walk = view.mode() === 'walk';
    const n = ((side % 4) + 4) % 4;
    const fresh = async () => {
      if (off) throw Object.assign(new Error('limit'), { limit: 'hamma' });
      const photo = { ...(await (walk ? shootRoom() : shootSide(n))), stamp: id };
      store(photo);
      return photo;
    };
    const job = saved(id).then((photo) => photo ?? fresh())
      .then((photo) => {
        keep(key, photo);
        if (keyOf() === key) thumb(photo.canvas, view.mode() === 'walk');
        if (on && keyOf() === key) lay(key);
      })
      .catch((error) => {
        if (!error.limit) console.warn('Surat chiqmadi', error);
        off = error.limit === 'men' ? 'Bugungi bepul suratlaringiz tugadi. Ertaga ertalab yana ochiladi'
          : error.limit ? "Bugungi bepul suratlar tugadi. Ertaga ertalab yana ochiladi" : "Surat chiqmadi. Keyinroq \"Surat\" ni bosib ko'ring";
        missing.add(key);
        if (shown) say(off, 6000);
      })
      .finally(() => going.delete(key));
    going.set(key, job);
  }
  function watch() {
    if (document.hidden || !stage.clientWidth || stage.closest('[hidden]')) return;
    const now = performance.now();
    if (view.scene() !== scene) {
      [scene, since, side] = [view.scene(), now, 0];
      clear();
    }
    if (on && !shown && view.built() && view.mode() !== 'top' && photos.has(keyOf())) lay(keyOf());
    veil();
    if (shown && view.mode() === 'walk') sharpen();
    if (!on || shown || missing.has(keyOf()) || going.size || !sphere || !view.built() || view.mode() === 'top') return;
    if (now - since < 400 || (!view.rested() && now - since < 6000)) return;
    take();
  }
  let sharpening = false;
  /** Odam to'xtab qaragan tomoni kuchliroq kattalikda qayta olinadi: katta ekranda ham tiniq ko'rinadi. */
  async function sharpen() {
    if (sharpening || off || !sphere.still()) return;
    const [key, photo] = [shown, photos.get(shown)];
    const i = photo && sphere.looking().find((k) => !photo.parts.has(k));
    if (i === undefined || i === null || !photo) return;
    sharpening = true;
    if (badge.hidden) say('Tiniqlashyapti…');
    try {
      const soft = cutPart(photo.canvas, i);
      const part = matchPart(await develop(soft, 'tiniq', 1, {}), soft);
      photo.parts.set(i, part);
      store(photo);
      if (shown === key) sphere.detail(i, part);
    } catch (error) {
      if (!error.limit) console.warn('Tiniqlashmadi', error);
      off = error.limit ? 'Bugungi bepul suratlar tugadi. Ertaga ertalab yana ochiladi' : 'Surat tiniqlashmadi, keyinroq urinib ko\'ring';
      say(off, 5000);
    } finally {
      sharpening = false;
      if (badge.textContent === 'Tiniqlashyapti…') say('');
    }
  }
  setInterval(watch, 150);

  function turn(by) {
    if (!shown || view.mode() !== 'outside') return;
    side += by;
    take();
  }
  let from = null;
  layer.addEventListener('pointerdown', (e) => { if (view.mode() === 'outside' && !e.target.closest('button')) from = e.clientX; });
  layer.addEventListener('pointerup', (e) => {
    if (from !== null && Math.abs(e.clientX - from) > 35) turn(e.clientX < from ? 1 : -1);
    from = null;
  });
  layer.addEventListener('pointercancel', () => { from = null; });
  turns.addEventListener('click', (e) => { const b = e.target.closest('[data-turn]'); if (b) turn(Number(b.dataset.turn)); });

  return {
    /** Surat rejimini yoqadi (true) yoki 3D ga qaytadi (false). */
    set(value) {
      if (value === on && !off) return;
      on = value;
      if (value) {
        off = '';
        missing.clear();
        since = 0;
      } else clear();
      watch();
    },
    isOn: () => on,
    /** Xona yoki ko'rinish almashdi: parda darrov tushadi, 3D ko'rinib qolmaydi. */
    nudge: watch,
    /** Ekrandagi suratni telefonga saqlaydi. */
    async save() {
      if (!shown) return;
      const seen = view.mode() === 'walk' ? round : photos.get(shown).canvas;
      const c = canvasOf(seen, seen.width, seen.height);
      sign(c);
      const url = URL.createObjectURL(await blobOf(c, 0.94));
      Object.assign(document.createElement('a'), { href: url, download: 'uyim.jpg' }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    },
  };
}
