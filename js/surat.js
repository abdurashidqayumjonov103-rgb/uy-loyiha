// "Haqiqiy surat": ekrandagi 3D ko'rinishdan AI suratdek rasm oladi (functions/api/surat.js).
const SIDE = 1024;
export const DAILY = 5; // bitta telefon yoki kompyuterga kuniga nechta: bepul limit hammaga yetsin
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

export function createSurat() {
  const box = document.createElement('dialog');
  box.className = 'sheet-box surat';
  box.setAttribute('aria-labelledby', 'surat-title');
  document.body.append(box);
  let url = null;
  let job = 0;
  const show = (title, body) => {
    box.innerHTML = `<header><h2 id="surat-title">${title}</h2><button type="button" data-do="close" aria-label="Yopish">Yopish</button></header><div class="box-body">${body}</div>`;
    if (!box.open) box.showModal();
  };
  const fail = (text) => show('Surat chiqmadi', `<p role="alert">${text}</p>`);

  /** picture: 3D kadr (data URL). place: 'ichki' yoki 'tashqi'. */
  async function take(picture, place) {
    const mine = ++job;
    if (!left(read(), today())) {
      fail(`Bugun ${DAILY} ta bepul suratni olib bo'ldingiz. Ertaga yana olishingiz mumkin.`);
      return;
    }
    show('Haqiqiy surat', `<div class="surat-wait"><img src="${picture}" alt=""><p role="status">Suratga olinyapti, bir necha soniya kuting…</p></div>`);
    try {
      const img = await load(picture);
      const [w, h] = photoSize(img.width, img.height);
      const form = new FormData();
      form.append('rasm', await blobOf(canvasOf(img, w, h), 0.92), 'uy.jpg');
      form.append('joy', place);
      form.append('w', w);
      form.append('h', h);
      const res = await fetch('/api/surat', { method: 'POST', body: form, signal: AbortSignal.timeout(90000) });
      if (mine !== job) return;
      if (res.status === 429) {
        fail("Bugungi bepul suratlar tugadi. Ertaga qayta urinib ko'ring.");
        return;
      }
      if (!res.ok) throw new Error(await res.text());
      const raw = URL.createObjectURL(await res.blob());
      const c = canvasOf(await load(raw), w, h);
      URL.revokeObjectURL(raw);
      sign(c);
      const file = await blobOf(c, 0.94);
      if (mine !== job) return;
      count();
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(file);
      const share = navigator.canShare?.({ files: [new File([file], 'uyim.jpg', { type: 'image/jpeg' })] });
      show('Uyingizning surati', `
        <img class="surat-out" src="${url}" alt="Uyingizning suratdek ko'rinishi">
        <div class="actions"><a class="main" href="${url}" download="uyim.jpg">Saqlash</a>${share ? '<button type="button" data-do="share">Ulashish</button>' : ''}</div>
        <p class="hint">AI mayda narsalarni biroz o'zgartirishi mumkin, aniq o'lcham va mebel 3D ko'rinishda. Bugun yana ${left(read(), today())} ta olishingiz mumkin.</p>`);
      box.querySelector('[data-do="share"]')?.addEventListener('click', () => {
        navigator.share({ files: [new File([file], 'uyim.jpg', { type: 'image/jpeg' })] }).catch(() => {});
      });
    } catch (error) {
      if (mine !== job) return;
      console.warn('Surat chiqmadi', error);
      fail("Internetni tekshirib, qayta urinib ko'ring. Kunlik limitingizdan hisoblanmadi.");
    }
  }
  box.addEventListener('close', () => { job++; });
  box.addEventListener('click', (e) => { if (e.target.closest('[data-do="close"]')) box.close(); });
  return { take };
}
