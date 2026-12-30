// "Haqiqiy surat": ekrandagi 3D ko'rinishdan AI suratdek rasm oladi (functions/api/surat.js).
const SIDE = 1024;
export const DAILY = 8; // bitta telefon yoki kompyuterga kuniga nechta: bepul limit hammaga yetsin
const SPARE = 2; // o'zi chiqadigan suratlar shunchasini tugma uchun qoldiradi
const KEY = 'uychi/surat';
const NOTE = "Uychi. AI yordamida, taxminiy ko'rinish";

/** Surat o'lchami: uzun tomoni 1024, ikkalasi ham 16 ga bo'linadi. */
export function photoSize(w, h) {
  const k = SIDE / Math.max(w, h);
  const fit = (v) => Math.max(256, Math.min(SIDE, Math.round((v * k) / 16) * 16));
  return [fit(w), fit(h)];
}
/** Bugun yana nechta olish mumkin. saved: {day, n} */
export const left = (saved, day) => Math.max(0, DAILY - (saved?.day === day ? Number(saved.n) || 0 : 0));

const today = () => new Date().toISOString().slice(0, 10);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const count = () => {
  const day = today();
  try { localStorage.setItem(KEY, JSON.stringify({ day, n: DAILY - left(read(), day) + 1 })); } catch { /* xotira yopiq */ }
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

/** 3D kadrdan surat: {file, url}. Limit tugagan bo'lsa error.limit = 'men' yoki 'hamma'. */
async function develop(picture, place) {
  const stop = (limit) => Object.assign(new Error('limit'), { limit });
  if (!left(read(), today())) throw stop('men');
  const img = await load(picture);
  const [w, h] = photoSize(img.width, img.height);
  const form = new FormData();
  form.append('rasm', await blobOf(canvasOf(img, w, h), 0.92), 'uy.jpg');
  form.append('joy', place);
  form.append('w', w);
  form.append('h', h);
  const res = await fetch('/api/surat', { method: 'POST', body: form, signal: AbortSignal.timeout(90000) });
  if (res.status === 429) throw stop('hamma');
  if (!res.ok) throw new Error(await res.text());
  const raw = URL.createObjectURL(await res.blob());
  const c = canvasOf(await load(raw), w, h);
  URL.revokeObjectURL(raw);
  sign(c);
  const file = await blobOf(c, 0.94);
  count();
  return { file, url: URL.createObjectURL(file) };
}

/**
 * view: ekranda nima turgani - pose() (kamera va uy o'zgarsa boshqa matn), rested() (nur va mebel tayyor),
 * place() ('ichki', 'tashqi' yoki null), scene() (xona va uslub), picture().
 */
export function createSurat(stage, view) {
  const box = document.createElement('dialog');
  box.className = 'sheet-box surat';
  box.setAttribute('aria-labelledby', 'surat-title');
  document.body.append(box);
  const over = Object.assign(document.createElement('img'), { className: 'surat-over', alt: '' });
  const badge = Object.assign(document.createElement('p'), { className: 'overlay surat-badge', hidden: true });
  badge.setAttribute('role', 'status');
  stage.append(over, badge);

  const ready = new Map(); // pose -> {file, url}: shu joyga qaytilsa, surat qayta olinmaydi
  const tried = new Set(); // xonaga birinchi kirilganda o'zi suratga oladi, keyin faqat tugma bilan
  let waiting = null; // hozir olinayotgan surat: {pose, promise}
  let pose = '';
  let since = 0;
  let closed = false; // odam suratni surib qo'ydi
  let off = false; // bugungi limit tugadi yoki xizmat ishlamayapti

  function get(at) {
    if (ready.has(at)) return Promise.resolve(ready.get(at));
    if (waiting?.pose === at) return waiting.promise;
    const job = { pose: at };
    job.promise = develop(view.picture(), view.place()).then((photo) => {
      ready.set(at, photo);
      if (ready.size > 12) {
        const [old, { url }] = ready.entries().next().value;
        ready.delete(old);
        URL.revokeObjectURL(url);
      }
      return photo;
    }).finally(() => { if (waiting === job) waiting = null; });
    waiting = job;
    return job.promise;
  }
  const say = (text) => {
    if (badge.textContent !== text) badge.textContent = text;
    badge.hidden = !text;
  };
  const shown = () => over.classList.contains('on');
  function hide() {
    over.classList.remove('on');
    say('');
  }
  function lay(photo) {
    over.src = photo.url;
    over.classList.add('on');
    say('Surat. Sursangiz, 3D ga qaytadi');
  }
  /** Ko'rinish to'xtab tursa, 3D o'rnida surat chiqadi. */
  function watch() {
    if (document.hidden || box.open || !stage.clientWidth || stage.closest('[hidden]')) return;
    const at = view.pose();
    const now = performance.now();
    if (at !== pose) {
      [pose, since, closed] = [at, now, false];
      hide();
      return;
    }
    if (shown() || closed || !view.place()) return;
    if (ready.has(at)) {
      if (now - since > 500) lay(ready.get(at));
      return;
    }
    if (off || waiting || tried.has(view.scene()) || left(read(), today()) <= SPARE) return;
    if (now - since < 1500 || (!view.rested() && now - since < 20000)) return;
    tried.add(view.scene());
    say('Surat tayyorlanyapti…');
    get(at).then((photo) => {
      if (pose === at && !closed) lay(photo);
    }).catch((error) => {
      off = true;
      if (!error.limit) console.warn('Surat chiqmadi', error);
      if (pose === at) say('');
    });
  }
  setInterval(watch, 300);
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, select')) return;
    closed = true;
    hide();
  });

  const show = (title, body) => {
    box.innerHTML = `<header><h2 id="surat-title">${title}</h2><button type="button" data-do="close" aria-label="Yopish">Yopish</button></header><div class="box-body">${body}</div>`;
    if (!box.open) box.showModal();
  };
  const fail = (text) => show('Surat chiqmadi', `<p role="alert">${text}</p>`);
  let job = 0;
  /** Tugma: surat katta oynada, saqlash va ulashish bilan. */
  async function open() {
    const mine = ++job;
    const at = view.pose();
    if (!ready.has(at)) show('Haqiqiy surat', `<div class="surat-wait"><img src="${view.picture()}" alt=""><p role="status">Suratga olinyapti, bir necha soniya kuting…</p></div>`);
    try {
      const { file, url } = await get(at);
      if (mine !== job) return;
      const pack = { files: [new File([file], 'uyim.jpg', { type: 'image/jpeg' })] };
      show('Uyingizning surati', `
        <img class="surat-out" src="${url}" alt="Uyingizning suratdek ko'rinishi">
        <div class="actions"><a class="main" href="${url}" download="uyim.jpg">Saqlash</a>${navigator.canShare?.(pack) ? '<button type="button" data-do="share">Ulashish</button>' : ''}</div>
        <p class="hint">AI mayda narsalarni biroz o'zgartirishi mumkin, aniq o'lcham va mebel 3D ko'rinishda. Bugun yana ${left(read(), today())} ta surat olish mumkin.</p>`);
      box.querySelector('[data-do="share"]')?.addEventListener('click', () => { navigator.share(pack).catch(() => {}); });
    } catch (error) {
      if (mine !== job) return;
      if (error.limit === 'men') fail(`Bugungi ${DAILY} ta bepul suratingiz tugadi. Ertaga yana olishingiz mumkin.`);
      else if (error.limit) fail("Bugungi bepul suratlar tugadi. Ertaga qayta urinib ko'ring.");
      else {
        console.warn('Surat chiqmadi', error);
        fail("Internetni tekshirib, qayta urinib ko'ring.");
      }
    }
  }
  box.addEventListener('close', () => { job++; });
  box.addEventListener('click', (e) => { if (e.target.closest('[data-do="close"]')) box.close(); });
  return { open, hide };
}
