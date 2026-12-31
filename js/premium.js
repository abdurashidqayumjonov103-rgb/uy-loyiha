// Tariflar, saqlangan loyihalar, PDF paket va mijozga havola.
import { TELEGRAM, TARIFFS, SHOPS, PAY_KEY } from './config.js';
import { readCode } from './license.js';
import { pack, telegram, escape } from './share.js';
import { albumHtml, shots } from './album.js';
import { number } from './cost.js';

const LOGO_SIDE = 320;
const ROWS = [
  ["Uyni 3D da qurish, ichida yurish, mebel va xarajat hisobi", 'Bor', 'Bor', 'Bor'],
  ['Nomi bilan saqlanadigan loyiha', ...Object.values(TARIFFS).map((t) => `${t.saves} ta`)],
  ["PDF paket: o'lchamli chizma, 3D rasmlar, ustalar va smeta", 'Namuna', 'Bor', 'Bor'],
  ["PDF da o'z logotipingiz, nomingiz va mijoz ismi", "Yo'q", "Yo'q", 'Bor'],
  ["Mijozga havola: uyni telefonida 3D ko'radi, smeta sizning narxingizda", "Yo'q", "Yo'q", 'Bor'],
];
const cost = (t) => (t.price ? `${number(t.price)} so'm` : "0 so'm");

/** Buyumni sotadigan hamkor do'konlar. */
export const sellers = (type, shops = SHOPS) => shops.filter((s) => Object.hasOwn(s.goods, type)).map((s) => ({ ...s, item: s.goods[type] }));
export const shopLinks = (type, shops = SHOPS) => sellers(type, shops).map((s) => `<a class="shop" target="_blank" rel="noopener" href="${telegram(s.telegram, `Salom! Uychi saytidan yozyapman. Menga kerak: ${s.item.name}, ${number(s.item.price)} so'm. Bormi?`)}"><b>${escape(s.item.name)}</b><span>${number(s.item.price)} so'm, ${escape(s.name)}, ${escape(s.city)}</span></a>`).join('');

/**
 * app: store, save(), project() -> {input, plan, design, prices, yard} yoki null, open(loyiha), studio, guest() -> bool.
 */
export function createPremium(app) {
  const { store } = app;
  store.saves = Array.isArray(store.saves) ? store.saves.filter((s) => s && s.input && s.design && typeof s.name === 'string') : [];
  store.brand = { company: '', phone: '', logo: '', ...store.brand };
  let license = null;
  let busy = null; // rasm olinayotganda {stop}
  const tariff = () => (license && !license.expired ? license.plan : 'bepul');
  const can = (what) => TARIFFS[tariff()][what];

  const box = document.createElement('dialog');
  box.className = 'sheet-box';
  box.setAttribute('aria-labelledby', 'box-title');
  document.body.append(box);
  let page = null;
  let client = '';

  const PAGES = {
    saves() {
      const limit = can('saves');
      const full = store.saves.length >= limit;
      return ['Loyihalarim', `
        <form class="line" data-form="save"><input name="name" maxlength="60" required aria-label="Loyiha nomi" placeholder="Masalan: Hovlidagi uy"><button class="main" ${full ? 'disabled' : ''}>Hozirgisini saqlash</button></form>
        ${full ? `<p class="note-line">${TARIFFS[tariff()].name} tarifida ${limit} ta loyiha saqlanadi. Eskisini yangilang yoki o'chiring${tariff() === 'pro' ? '' : ", ko'proq kerak bo'lsa tarifni almashtiring"}.</p>` : ''}
        ${store.saves.length ? `<ul class="saves">${store.saves.map((s, i) => `<li><div><b>${escape(s.name)}</b><small>${escape(s.date)}, ${Number(s.input.floors) || 1} qavat, ${Number(s.input.bedrooms) || 1} yotoqxona</small></div>
          <span class="actions"><button type="button" data-do="open" data-i="${i}">Ochish</button><button type="button" data-do="renew" data-i="${i}">Yangilash</button><button type="button" class="danger" data-do="drop" data-i="${i}">O'chirish</button></span></li>`).join('')}</ul>` : '<p class="note-line">Hali saqlangan loyiha yo\'q. Nom yozib saqlang, keyin boshqasini boshlasangiz ham bunga qaytasiz.</p>'}
        <p class="hint">Loyihalar faqat shu brauzerda turadi. Brauzer tozalansa, ular o'chadi.</p>`];
    },
    album() {
      const own = can('album');
      return ['PDF loyiha paketi', `
        <p>Ichida: o'lchamli chizma, uyning ikki tomondan, tepadan va xonalar ichidan 3D rasmlari, ustalar, muddat va to'liq smeta.</p>
        ${can('brand') ? '<label class="field">Mijoz ismi<input data-client maxlength="60" autocomplete="off"></label>' : ''}
        ${own ? '' : '<p class="note-line">Bepul tarifda namunasi chiqadi: hamma sahifada "NAMUNA" yozuvi bo\'ladi.</p>'}
        <div class="actions"><button type="button" class="main" data-do="shoot">${own ? 'PDF tayyorlash' : "Namunani ko'rish"}</button>${own ? '' : '<button type="button" data-do="tariffs">Tariflar</button>'}</div>
        <p class="hint">Rasmlarni olish 1-3 daqiqa vaqt oladi, bu oynani yopmang.</p>`];
    },
    brand() {
      const { company, phone, logo } = store.brand;
      return ['Usta Pro', `
        <label class="field">Firma yoki usta nomi<input data-brand="company" maxlength="80" value="${escape(company)}"></label>
        <label class="field">Telefon<input data-brand="phone" type="tel" maxlength="40" value="${escape(phone)}"></label>
        <label class="field">Logotip<input data-logo type="file" accept="image/png,image/jpeg,image/webp"></label>
        ${logo ? `<p class="logo"><img src="${escape(logo)}" alt="Logotipingiz"><button type="button" data-do="logo-drop">Logotipni olib tashlash</button></p>` : ''}
        <p class="note-line">O'z narxlaringizni "Hisobot" bo'limida yozasiz: PDF va mijoz havolasidagi smeta shu narxda chiqadi.</p>
        <div class="actions"><button type="button" class="main" data-do="client-link">Mijozga havola nusxalash</button><button type="button" data-do="album">PDF paket</button></div>`];
    },
    link() {
      return ['Havola tayyor', `<p>Brauzer o'zi nusxalay olmadi. Matnni belgilab nusxalang.</p><textarea readonly rows="5" aria-label="Havola">${escape(PAGES.url)}</textarea>`];
    },
    progress() {
      return ['Rasmlar olinyapti', '<p id="shoot-say" role="status">Tayyorlanmoqda…</p><progress id="shoot-bar" max="1" value="0"></progress><div class="actions"><button type="button" data-do="stop">To\'xtatish</button></div>'];
    },
    ready() {
      return ['PDF tayyor', `<p>Ochilgan oynada printer o'rniga "PDF qilib saqlash" (Save as PDF) ni tanlang.</p>
        <div class="actions"><button type="button" class="main" data-do="print">PDF qilib saqlash</button></div>`];
    },
  };

  function draw() {
    const [title, body] = PAGES[page]();
    box.innerHTML = `<header><h2 id="box-title">${title}</h2>${page === 'progress' ? '' : '<button type="button" data-do="close" aria-label="Yopish">Yopish</button>'}</header><div class="box-body">${body}</div><p class="box-note" role="status"></p>`;
  }
  function open(name) {
    page = name;
    draw();
    if (!box.open) box.showModal();
  }
  const say = (text) => {
    const slot = box.open ? box.querySelector('.box-note') : document.getElementById('premium-note');
    if (slot) slot.textContent = text;
  };
  /** Xotira to'lsa, o'zgarish bekor qilinadi. */
  function keep(change, message, redraw = true) {
    const before = { saves: [...store.saves], brand: { ...store.brand } };
    change();
    const ok = app.save();
    if (!ok) Object.assign(store, before);
    if (redraw) draw();
    say(ok ? message : "Saqlanmadi: brauzer xotirasi to'lgan yoki yopiq.");
  }
  const snapshot = (name) => {
    const { input, plan, design } = app.project();
    return { name, date: new Date().toLocaleDateString('ru-RU'), input: structuredClone(input), planId: plan.id, design: JSON.parse(JSON.stringify(design)) };
  };

  async function link(withBrand) {
    const { input, plan, design, prices } = app.project();
    const text = await pack({ input, planId: plan.id, design, ...(withBrand ? { prices, by: { company: store.brand.company, phone: store.brand.phone } } : {}) });
    return `${location.origin}${location.pathname}#loyiha=${text}`;
  }
  async function copyLink() {
    const url = await link(true);
    try {
      await navigator.clipboard.writeText(url);
      say('Havola nusxalandi. Mijozga Telegramda yuboring.');
    } catch {
      PAGES.url = url;
      open('link');
      box.querySelector('textarea').select();
    }
  }

  async function makeAlbum() {
    const own = can('album');
    const p = app.project();
    const list = own ? shots(p.plan) : shots(p.plan).filter((s, i) => i < 1 || s.mode === 'walk').slice(0, 2);
    client = box.querySelector('[data-client]')?.value.trim() ?? '';
    busy = { stop: false };
    const job = busy;
    open('progress');
    try {
      const pictures = await app.studio.shoot(list, {
        stop: () => job.stop,
        onStep: (n, all) => {
          if (page !== 'progress') return;
          box.querySelector('#shoot-say').textContent = `${n} / ${all}: ${list[n - 1].name}`;
          Object.assign(box.querySelector('#shoot-bar'), { max: all, value: n - 1 });
        },
      });
      if (job.stop) {
        box.close();
        return;
      }
      const brand = can('brand') ? store.brand : null;
      const paper = document.getElementById('print');
      paper.innerHTML = albumHtml({ ...p, pictures, brand, client, sample: !own });
      await Promise.all([...paper.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
      open('ready');
    } catch (error) {
      console.warn('PDF tayyorlanmadi', error);
      open('album');
      say('Rasm olib bo\'lmadi. Sahifani yangilab, qaytadan urinib ko\'ring.');
    } finally {
      busy = null;
    }
  }
  function print() {
    const was = document.title;
    document.title = `${can('brand') && (store.brand.company || store.brand.logo) ? 'Uy loyihasi' : 'Uychi, uy loyihasi'}${client ? `, ${client}` : ''}`; // PDF fayl nomi shundan olinadi
    window.print();
    document.title = was;
  }

  // ---------- To'lov: mijoz aytadi, sotuvchi Telegramda tasdiqlaydi ----------
  let pay = null; // {karta, egasi}, server tayyor bo'lsa
  let buying = 'paket';
  let timer;
  async function api(query = '', body = null) {
    const res = await fetch(`/api/tolov${query}`, body ? { method: 'POST', body } : { cache: 'no-store' });
    return { status: res.status, ...await res.json() };
  }
  const payReady = PAY_KEY ? api().then((r) => { if (r.tayyor && r.kalit.x === PAY_KEY.x) pay = r; }).catch(() => {}) : Promise.resolve();
  PAGES.pay = () => {
    const o = store.order;
    const t = TARIFFS[o?.tarif ?? buying];
    const help = `<a target="_blank" rel="noopener" href="${telegram(TELEGRAM, `Salom! Buyurtma ${o?.raqam ?? ''} bo'yicha yozyapman.`)}">Telegramda yozish</a>`;
    if (o?.holat === 'kutilmoqda') {
      return ["To'lov tekshirilmoqda", `<p><b>${t.name}</b>, buyurtma ${escape(o.raqam)}.</p><p class="note-line">Chekingiz yuborildi, pul tushgani tekshirilyapti. Tasdiqlangach, tarif shu yerning o'zida ochiladi. Oynani yopsangiz ham bo'ladi, faqat shu brauzerda qayta kiring.</p><p class="hint">Uzoq kutib qoldingizmi? ${help}</p>`];
    }
    if (o?.holat === 'rad') {
      return ["To'lov topilmadi", `<p class="note-line">Buyurtma ${escape(o.raqam)} bo'yicha pul tushmagan. To'lagan bo'lsangiz, bizga yozing: ${help}</p><div class="actions"><button type="button" data-do="pay-again">Qayta urinish</button></div>`];
    }
    return [`${t.name}ni olish`, `
      <p>1. Shu kartaga <b>${number(t.price)} so'm</b> o'tkazing:</p>
      <p class="card-no"><b>${escape(pay.karta)}</b><span>${escape(pay.egasi)}</span><button type="button" data-do="copy-card">Raqamni nusxalash</button></p>
      <p>2. O'tkazib bo'lgach, chek rasmini qo'ying:</p>
      <form data-form="pay"><label class="field">Chek rasmi yoki PDF<input name="chek" type="file" accept="image/*,application/pdf" required></label><img class="check" alt="Tanlangan chek" hidden>
      <label class="field">Ism<input name="ism" maxlength="60" required autocomplete="name"></label><label class="field">Telefon<input name="telefon" type="tel" maxlength="24" required autocomplete="tel" placeholder="+998 90 123 45 67"></label>
      <div class="actions"><button class="main">To'lov qildim</button></div></form>
      <p class="hint">Chekda summa, sana va vaqt ko'rinsin. Chek, ism va telefon faqat to'lovni tekshirish uchun sotuvchiga boradi.</p>`];
  };
  /** Kutilayotgan buyurtma tasdiqlandimi. Avval tez-tez, keyin siyrakroq so'raladi. */
  async function watch(turn = 0) {
    clearTimeout(timer);
    const o = store.order;
    if (o?.holat !== 'kutilmoqda') return;
    if (!document.hidden) {
      const r = await api(`?id=${o.id}`).catch(() => null);
      if (r?.holat === 'tasdiqlandi') {
        if (box.open && page === 'pay') box.close();
        await accept(r.kod);
        store.order = null;
        app.save();
        return;
      }
      if (r?.holat === 'rad' || r?.status === 404) {
        store.order = r.status === 404 ? null : { ...o, holat: 'rad' };
        app.save();
        if (box.open && page === 'pay') open('pay');
        else say("To'lov topilmadi. Tarif tugmasini bosib, batafsil ko'ring.");
        return;
      }
    }
    timer = setTimeout(() => watch(turn + 1), turn < 100 ? 6000 : 30000);
  }
  /** Chek rasmi yengillashadi: telefon surati bir necha MB bo'ladi. Ochib bo'lmasa, asl fayl ketadi. */
  async function light(file) {
    if (!file.type.startsWith('image/')) return file;
    try {
      const pic = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const k = Math.min(1, 1800 / Math.max(pic.width, pic.height));
      const c = document.createElement('canvas');
      [c.width, c.height] = [Math.round(pic.width * k), Math.round(pic.height * k)];
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(pic, 0, 0, c.width, c.height);
      return await new Promise((ok) => { c.toBlob((b) => ok(b ?? file), 'image/jpeg', 0.85); });
    } catch {
      return file;
    }
  }
  async function sendOrder(form) {
    const b = form.querySelector('button.main');
    b.disabled = true;
    b.textContent = 'Yuborilmoqda...';
    const data = new FormData();
    for (const [k, v] of [['tarif', buying], ['ism', form.ism.value], ['telefon', form.telefon.value]]) data.append(k, v);
    data.append('chek', await light(form.chek.files[0]), 'chek');
    const r = await api('', data).catch(() => ({ xato: "Internet yo'q. Qayta urinib ko'ring." }));
    b.disabled = false;
    b.textContent = "To'lov qildim";
    if (!r.id) return say(r.xato ?? "Yuborilmadi. Qayta urinib ko'ring.");
    store.order = { id: r.id, raqam: r.raqam, tarif: buying, holat: 'kutilmoqda' };
    app.save();
    open('pay');
    return watch();
  }

  async function buy(id) {
    if (pay) {
      buying = id;
      open('pay');
      return;
    }
    const t = TARIFFS[id];
    // Oyna darrov ochiladi: keyin ochilsa brauzer to'sib qo'yadi
    const tab = window.open('', '_blank');
    const url = app.project() ? await link(false) : '';
    const text = `Salom! "${t.name}" tarifini olmoqchiman, ${number(t.price)} so'm ${t.period}.${url && url.length < 3600 ? `\n\nLoyiham: ${url}` : ''}`;
    if (tab) tab.location.href = telegram(TELEGRAM, text);
    else location.href = telegram(TELEGRAM, text);
  }

  function logo(file) {
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, LOGO_SIDE / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      [c.width, c.height] = [Math.max(1, Math.round(img.width * k)), Math.max(1, Math.round(img.height * k))];
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      keep(() => { store.brand.logo = c.toDataURL('image/png'); }, 'Logotip qo\'yildi.');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      say('Bu rasm ochilmadi. PNG yoki JPG tanlang.');
    };
    img.src = url;
  }

  box.addEventListener('cancel', (e) => { if (busy) e.preventDefault(); });
  box.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.dataset.form === 'pay') {
      sendOrder(e.target);
      return;
    }
    const name = new FormData(e.target).get('name').trim();
    if (name && store.saves.length < can('saves')) keep(() => store.saves.unshift(snapshot(name)), `"${name}" saqlandi.`);
  });
  box.addEventListener('change', (e) => {
    const { brand } = e.target.dataset;
    if (brand) keep(() => { store.brand[brand] = e.target.value.trim(); }, 'Saqlandi.', false); // qayta chizilsa, keyingi maydonga yozilayotgani o'chib ketadi
    else if (e.target.matches('[data-logo]')) logo(e.target.files[0]);
    else if (e.target.name === 'chek') {
      const show = box.querySelector('img.check');
      URL.revokeObjectURL(show.src);
      const file = e.target.files[0];
      show.hidden = !file?.type.startsWith('image/');
      if (!show.hidden) show.src = URL.createObjectURL(file);
    }
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (!b) return;
    const s = store.saves[b.dataset.i];
    ({
      close: () => box.close(),
      open: () => {
        const ok = app.open(s);
        if (ok) box.close();
        else say('Bu loyiha ochilmadi: ma\'lumoti buzilgan.');
      },
      renew: () => keep(() => { store.saves[b.dataset.i] = snapshot(s.name); }, `"${s.name}" hozirgi uy bilan yangilandi.`),
      drop: () => {
        // Ikki marta bosilsa o'chadi: bexosdan ketib qolmasin
        if (b.dataset.sure) keep(() => store.saves.splice(b.dataset.i, 1), "O'chirildi.");
        else {
          b.dataset.sure = '1';
          b.textContent = "Rostdan o'chirilsinmi?";
        }
      },
      shoot: makeAlbum, stop: () => { if (busy) busy.stop = true; }, print,
      album: () => open('album'),
      'copy-card': () => navigator.clipboard?.writeText(pay.karta.replace(/\D/g, '')).then(() => say('Karta raqami nusxalandi.'), () => say('Nusxalanmadi, raqamni qo\'lda yozing.')),
      'pay-again': () => {
        store.order = null;
        app.save();
        open('pay');
      },
      tariffs: () => {
        box.close();
        document.getElementById('tariflar').scrollIntoView();
      },
      'client-link': copyLink,
      'logo-drop': () => keep(() => { store.brand.logo = ''; }, 'Logotip olib tashlandi.'),
    })[b.dataset.do]?.();
  });

  // ---------- Tariflar bo'limi ----------
  const root = document.getElementById('tariflar');
  function drawTariffs() {
    const now = tariff();
    const all = Object.entries(TARIFFS);
    root.innerHTML = `
      <h2>Tariflar</h2>
      <div class="scroll"><table class="tariffs"><thead><tr><td></td>${all.map(([id, t]) => `<th scope="col" ${id === now ? 'class="now"' : ''}><b>${t.name}</b><span>${cost(t)}</span><small>${id === now ? 'Sizniki' : t.period || 'doim'}</small></th>`).join('')}</tr></thead>
        <tbody>${ROWS.map(([name, ...v]) => `<tr><th scope="row">${name}</th>${v.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${TELEGRAM ? `<div class="actions">${all.filter(([, t]) => t.price).map(([id, t]) => `<button type="button" class="${id === 'paket' ? 'main' : ''}" data-buy="${id}">${t.name}ni olish</button>`).join('')}</div><p class="hint">${pay ? "Kartaga o'tkazasiz, tasdiqlangach tarif shu yerda o'zi ochiladi." : "Telegram ochiladi. To'lovdan keyin sizga kod yuboriladi."}</p>` : '<p class="note-line">Sotuv hali ochilmagan. Hozircha bepul tarif va PDF namunasidan foydalaning.</p>'}
      <form class="line" id="code-form"><input name="code" autocomplete="off" spellcheck="false" aria-label="Premium kod" placeholder="Kodni shu yerga qo'ying"><button>Kodni ochish</button></form>
      ${license ? `<p class="note-line">${TARIFFS[license.plan].name}${license.name ? `, ${escape(license.name)}` : ''}. ${license.expired ? `Muddati ${escape(license.until)} da tugagan.` : license.until ? `${escape(license.until)} gacha ishlaydi.` : 'Muddatsiz.'}</p>` : ''}
      <p id="premium-note" role="status"></p>
      ${TELEGRAM ? `<h3>Do'kon va firmalarga</h3><p>Mebel, rom, kafel yoki santexnika sotasizmi? Mahsulotingiz shu saytda o'z narxi bilan turadi, buyurtma to'g'ridan-to'g'ri sizning Telegramingizga boradi. <a target="_blank" rel="noopener" href="${telegram(TELEGRAM, "Salom! Do'konimni Uychi saytiga qo'shmoqchiman.")}">Hamkor bo'lish</a></p>` : ''}`;
    for (const b of document.querySelectorAll('[data-premium="brand"]')) b.hidden = !can('brand');
  }
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    return accept(new FormData(e.target).get('code'));
  });
  async function accept(code) {
    const got = await readCode(code);
    if (!got) return say("Kod noto'g'ri. Boshidan oxirigacha to'liq nusxalanganini tekshiring.");
    if (got.expired) return say(`Bu kodning muddati ${got.until} da tugagan.`);
    license = got;
    store.code = String(code).replace(/\s+/g, '');
    const kept = app.save();
    drawTariffs();
    return say(kept ? `${TARIFFS[got.plan].name} ochildi.` : `${TARIFFS[got.plan].name} ochildi, lekin brauzer uni eslab qolmadi. Kodni saqlab qo'ying.`);
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (b) buy(b.dataset.buy);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-premium]');
    if (b && app.project()) open(b.dataset.premium);
  });
  drawTariffs();
  payReady.then(() => {
    drawTariffs();
    watch();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(); });
  if (store.code) {
    readCode(store.code).then((got) => {
      license = got;
      drawTariffs();
    });
  }
  return { tariff };
}
