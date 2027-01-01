import { generatePlans, morePlan, planById, ownCounts, shapeOf, facing, MORE_IDS, LIMITS, USES, NO_WANTS } from './layout.js';
import { insert, remove } from './tuzish.js';
import { createOwn } from './own.js';
import { createSketch } from './chizish.js';
import { draftCounts, okDraft } from './erkin.js';
import { renderFloor, renderSite, meters } from './plan-svg.js';
import {
  scratchDesign, checkDesign, applyGarden, moveDesign, keepSizes, designKey, loadStore, saveStore,
} from './design.js';
import { createStudio } from './studio.js';
import { isPriceKey } from './cost.js';
import { yardPaths, furnishYard } from './garden.js';
import { PLANTS, STEP, WORKS } from './works.js';
import { createPremium } from './premium.js';
import { pack, unpack, escape } from './share.js';
import { SITE, isOldSite } from './config.js';

const $ = (id) => document.getElementById(id);
const form = $('form');

let storage = null;
try {
  storage = window.localStorage;
} catch { /* brauzer xotirani yopgan: saqlamasdan ishlaydi */ }

const store = loadStore(storage);
store.prices = Object.fromEntries(Object.entries(store.prices ?? {}).filter(([k, v]) => isPriceKey(k) && Number.isFinite(v) && v > 0));
const state = { own: null, draw: null, input: null, plans: [], planId: null, floor: 0, view: 'outside', design: null };
let studio = null;
let guest = null; // havola bilan kelgan loyiha: odamning o'zinikini bosib ketmaydi

/** "4,5" ham, "4.5" ham qabul qilinadi. Bo'sh maydon NaN bo'ladi. */
function readNumber(value) {
  const clean = value.trim().replace(',', '.');
  return clean === '' ? NaN : Number(clean);
}

function readInput() {
  return {
    ...Object.fromEntries(Object.keys(LIMITS).map((k) => [k, readNumber(form.elements[k].value)])),
    boiler: form.elements.boiler.checked,
    laundry: form.elements.laundry.checked,
    pool: form.elements.pool.checked,
    garage: Number(form.elements.garage.value),
    rooms: [...form.querySelectorAll('[name="rooms"]:checked')].map((b) => b.value),
    spotX: form.elements.spotX.value, spotY: form.elements.spotY.value, street: form.elements.street.value, flip: form.elements.flip.checked,
    own: state.own, draw: state.draw,
  };
}

/** Saqlangan tanlovlarni formaga qaytaradi. */
function fillForm(input) {
  const all = { ...NO_WANTS, ...input };
  for (const k of Object.keys(LIMITS)) form.elements[k].value = String(all[k]);
  for (const k of ['boiler', 'laundry', 'pool', 'flip']) form.elements[k].checked = all[k];
  form.elements.garage.value = String(all.garage);
  for (const k of ['spotX', 'spotY', 'street']) form.elements[k].value = all[k];
  state.own = all.own;
  state.draw = all.draw;
  for (const b of form.querySelectorAll('[name="rooms"]')) b.checked = all.rooms.includes(b.value);
}

function showErrors(errors) {
  for (const box of form.querySelectorAll('[data-field]')) {
    const error = errors.find((e) => e.field === box.dataset.field);
    const slot = box.querySelector('.error');
    if (!slot) continue;
    slot.textContent = error ? error.message : '';
    for (const input of box.querySelectorAll('input')) input.setAttribute('aria-invalid', String(Boolean(error)));
  }
}

function updateLotTotal({ lotW, lotD }) {
  const total = (lotW * lotD) / 100;
  $('lot-total').textContent = total > 0 && Number.isFinite(total)
    ? `Yer maydoni ${Math.round(total * 100) / 100} sotix.`
    : '';
}

const currentPlan = () => state.plans.find((p) => p.id === state.planId);

function save() {
  if (guest) return true;
  const key = state.design ? designKey(currentPlan(), state.input) : null;
  Object.assign(store, { input: state.input, planId: state.planId });
  return saveStore(storage, store, key, state.design);
}

// ---------- Ekran ----------

function drawVariants() {
  const plan = currentPlan();
  $('variants').innerHTML = state.plans.map((p) => `
    <button type="button" class="variant" data-plan="${p.id}" aria-pressed="${p.id === plan.id}">
      ${renderFloor(p, 0, { small: true })}<span>${p.name}</span>
    </button>`).join('');
  $('build-own').querySelector('b').textContent = plan.recipe ? "Shu rejani o'zgartiraman" : "Rom va eshik o'lchami";
  $('build-draw').querySelector('b').textContent = plan.id === 'chizma' ? 'Chizmamni davom ettiraman' : "Bo'sh qog'ozga o'zim chizaman";
  $('plan-head').innerHTML = `<div><h2>${plan.name}</h2><p>${plan.about}</p></div>`;
  const notes = [];
  if (plan.extras) notes.push(`Joy ortib qoldi, shuning uchun ${plan.extras} ta qo'shimcha xona chizildi. Vazifasini "Qo'shimcha xonalar" dan yoki "Xona ranglari" oynasidan tanlaysiz.`);
  const yard = furnishYard(plan, state.input, 'oddiy').map((i) => i.type);
  if (state.input.garage && !yardPaths(plan, state.input).garage) notes.push("Bu rejada garajga joy yetmadi. Boshqa rejani tanlang yoki uyni kichraytiring.");
  if (state.input.pool && !yard.some((t) => ['kattaHovuz', 'hovuz', 'spa'].includes(t))) notes.push("Hovlida basseynga joy yetmadi. Boshqa rejani tanlang yoki uyni kichraytiring.");
  else if (state.input.pool && yard.includes('spa')) notes.push("Basseynga joy tor, o'rniga jakuzi qo'yildi.");
  $('extras').innerHTML = notes.map((t) => `<p class="note">${t}</p>`).join('');
}

/** Hovli hali qurilmagan bo'lsa, u yerda nima bo'lishi ko'rsatiladi. */
function sitePlan() {
  const plan = currentPlan();
  const { built, garden, items } = state.design;
  const yard = built < STEP.hovli ? furnishYard(plan, state.input, garden) : items.filter((i) => i.floor < 0);
  return renderSite(plan, state.input, yard);
}

function drawDetails() {
  const plan = currentPlan();
  const useful = plan.floors.flatMap((f) => f.rooms).reduce((sum, r) => sum + r.area, 0);
  const { windows } = plan.floors[state.floor];
  const looks = (room) => [...new Set(windows.filter((v) => v.room === room.id).map((v) => facing(state.input.street, v.dir === 'h' ? (v.y < plan.house.d / 2 ? 'n' : 's') : v.x < plan.house.w / 2 ? 'w' : 'e')))].join(', ');
  const rows = plan.floors[state.floor].rooms
    .map((r) => `<tr><th scope="row"><i class="swatch room-${r.type}"></i>${r.name}</th><td>${meters(r.w)} x ${meters(r.d)} m</td><td>${meters(r.area)} m²</td><td class="looks">${looks(r)}</td></tr>`)
    .join('');
  $('details').innerHTML = `
    <div>
      <h3>Xonalar${plan.floors.length > 1 ? `, ${state.floor + 1}-qavat` : ''}</h3>
      <table><tbody>${rows}</tbody></table>
      <p class="hint">Butun uyning ichki maydoni ${Math.round(useful)} m², devorlarsiz. Oxirgi ustun: deraza qaysi tomonga qaraydi. Mehmonxona va bolalar xonasiga janub yoki sharq yaxshi: qishda quyosh kiradi.</p>
    </div>
    <div>
      <h3>Yerdagi o'rni</h3>
      <div id="site">${sitePlan()}</div>
      <p class="hint">Uchburchak uyga kirish joyini ko'rsatadi.</p>
    </div>`;
}

const drawDrawing = () => own.draw();

/** Chizmada ishlanayotganda 3D qayta qurilmaydi, unga o'tilganda bir marta yangilanadi. */
let stale = false;
function load3d() {
  stale = state.view === 'drawing';
  if (stale) return;
  $('studio').hidden = false; // ko'rinib turganda yuklanadi, aks holda o'lchami nol bo'ladi
  studio?.load({ plan: currentPlan(), input: state.input, design: state.design });
}

function showView(view, floor = state.floor) {
  state.view = studio ? view : 'drawing';
  if (stale && state.view !== 'drawing') load3d();
  state.view = studio ? view : 'drawing';
  state.floor = state.view === 'outside' ? state.floor : floor;
  const flat = state.view === 'drawing';
  $('drawing').hidden = !flat;
  $('own').hidden = !flat;
  $('build-own').hidden = flat;
  $('studio').hidden = flat;
  for (const b of $('views').querySelectorAll('[data-view]')) {
    b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
    b.hidden = !studio && b.dataset.view !== 'drawing';
  }
  const plan = currentPlan();
  $('floors').innerHTML = plan.floors.length > 1 && state.view !== 'outside'
    ? `<div class="switch" role="group" aria-label="Qavat">${plan.floors.map((_, i) => `
        <button type="button" data-floor="${i}" aria-pressed="${i === state.floor}">${i + 1}-qavat</button>`).join('')}</div>`
    : '';
  if (flat) drawDrawing();
  else studio.show(state.view, state.floor);
  drawDetails();
}

/** Faqat garaj yoki basseyn almashgan bo'lsa, uy o'z holicha o'tadi, hovli qaytadan joylashadi. */
function carry(before, plan) {
  if (!before?.design || JSON.stringify(before.plan.floors) !== JSON.stringify(plan.floors)) return null;
  const design = JSON.parse(JSON.stringify(before.design));
  applyGarden(plan, state.input, design, design.garden);
  if (design.built < STEP.hovli) design.items = design.items.filter((i) => i.floor >= 0 || PLANTS.includes(i.type));
  return checkDesign(plan, state.input, design);
}

/** Odam tanlagan rom va eshik o'lchamlari yangi rejaga ham o'tadi. */
const resized = (design, before) => (design && before?.design && before.same ? keepSizes(currentPlan(), state.input, design, before.design) : design);

function openPlan(before = null) {
  const plan = currentPlan();
  const saved = store.designs[designKey(plan, state.input)];
  state.design = (saved && checkDesign(plan, state.input, saved)) || carry(before, plan)
    || (before?.keep && resized(moveDesign(plan, state.input, before.design), before)) || resized(scratchDesign(plan, state.input), before);
  drawVariants();
  load3d();
  showView(state.view, state.floor);
}

function update(keep = false) {
  const input = readInput();
  updateLotTotal(input);
  if (countOwn(input)) return;
  const res = generatePlans(input);
  showErrors(res.ok ? [] : res.errors);
  $('empty').hidden = res.ok;
  $('result').hidden = !res.ok;
  if (!res.ok) {
    $('empty').innerHTML = `<h2>Reja chizilmadi</h2>${res.errors.map((e) => `<p>${e.message}</p>`).join('')}`;
    $('status').textContent = 'Reja chizilmadi.';
    state.input = null;
    return;
  }
  if (state.input && JSON.stringify(state.input) === JSON.stringify(input)) return;
  const before = state.input && { plan: currentPlan(), design: state.design, keep, same: state.planId === 'ozim' };
  state.input = input;
  state.plans = res.plans;
  if (MORE_IDS.includes(state.planId)) state.plans.push(...[morePlan(input, state.planId)].filter(Boolean));
  if (!state.plans.some((p) => p.id === state.planId)) state.planId = state.plans[0].id;
  state.floor = Math.min(state.floor, input.floors - 1);
  openPlan(before);
  save();
  loadMore();
}

/** Qolgan variantlar birin-ketin hisoblanadi, sahifa qotmaydi. */
let queue = 0;
function loadMore() {
  const mine = ++queue;
  const { input } = state;
  const next = (ids) => {
    if (mine !== queue || !ids.length) {
      if (mine === queue) $('status').textContent = `${state.plans.length} xil reja chizildi.`;
      return;
    }
    if (!state.plans.some((p) => p.id === ids[0])) {
      const plan = morePlan(input, ids[0]);
      if (plan && !state.plans.some((p) => shapeOf(p) === shapeOf(plan))) {
        state.plans.push(plan);
        drawVariants();
      }
    }
    setTimeout(next, 30, ids.slice(1));
  };
  setTimeout(next, 400, MORE_IDS);
}

// ---------- Rejani qo'lda tuzish ----------

const past = []; // [{own, planId, input}]
/** Odam tuzgan (ozim) yoki chizgan (chizma) rejani qo'yadi. Xato matni yoki null qaytaradi. */
function applyOwn(next, id = 'ozim') {
  const counts = id === 'ozim' ? ownCounts(next) : draftCounts(next);
  const input = { ...state.input, ...counts, houseSotix: Math.round(next.w * next.d) / 100, [id === 'ozim' ? 'own' : 'draw']: next };
  if (next.w > input.lotW - 1.99 || next.d > input.lotD - 1.99) return "Uy yerga sig'maydi: atrofida 1 m joy qolishi kerak.";
  const res = generatePlans(input);
  if (!res.ok || !res.plans.some((p) => p.id === id)) return "Bunday joylashuv chiqmadi.";
  past.push({ input: state.input, planId: state.planId });
  if (past.length > 40) past.shift();
  if (state.planId === id) delete store.designs[designKey(currentPlan(), state.input)];
  const before = { plan: currentPlan(), design: state.design, keep: state.design.built === WORKS.length, same: true };
  fillForm(input);
  Object.assign(state, { input: readInput(), plans: res.plans, planId: id, floor: Math.min(state.floor, input.floors - 1) });
  showErrors([]);
  openPlan(before);
  save();
  loadMore();
  return null;
}
const own = createOwn($('own'), $('drawing'), {
  plan: currentPlan, input: () => state.input, design: () => state.design, floor: () => state.floor,
  apply: (next) => applyOwn(next),
  sketch: () => sketch.open(),
  touched: () => {
    save();
    load3d();
  },
  building: () => state.design.built >= 0 && state.design.built < WORKS.length,
  canUndo: () => past.length > 0,
  undo: () => {
    const was = past.pop();
    if (!was) return;
    const before = { plan: currentPlan(), design: state.design, keep: state.design.built === WORKS.length, same: true };
    const res = generatePlans(was.input);
    fillForm(was.input);
    const plan = res.plans.find((p) => p.id === was.planId) ?? planById(was.input, was.planId);
    if (!res.plans.includes(plan)) res.plans.push(plan);
    Object.assign(state, { input: readInput(), plans: res.plans, planId: was.planId, floor: Math.min(state.floor, was.input.floors - 1) });
    openPlan(before);
    save();
    loadMore();
  },
  show: () => {
    showView('top');
    $('views').scrollIntoView({ block: 'start', behavior: 'smooth' });
  },
});
const sketch = createSketch({
  plan: currentPlan, input: () => state.input,
  saved: () => (state.planId === 'chizma' ? state.input.draw : okDraft(store.sketch) ? store.sketch : null),
  keep: (draft) => {
    store.sketch = draft;
    save();
  },
  apply: (draft) => {
    const error = applyOwn(draft, 'chizma');
    if (!error) {
      showView('top');
      $('views').scrollIntoView({ block: 'start' });
    }
    return error;
  },
});
$('build-draw').addEventListener('click', () => sketch.open());
$('build-own').addEventListener('click', () => {
  showView('drawing');
  $('views').scrollIntoView({ block: 'start', behavior: 'smooth' });
});

/** Qo'lda tuzilgan rejada formadagi sonlar ham o'sha rejaning o'ziga qo'shadi yoki ayiradi. true: ish shu yerda tugadi. */
function countOwn(input) {
  if (state.planId === 'chizma' && state.input?.draw && ['floors', 'bedrooms', 'bathrooms', 'houseSotix', 'boiler', 'laundry'].concat('rooms').some((k) => JSON.stringify(input[k]) !== JSON.stringify(state.input[k]))) {
    fillForm(state.input);
    showErrors([{ field: 'bedrooms', message: "O'zingiz chizgan rejada xonalarni chizmaning o'zida qo'shing yoki o'chiring. Boshqa son kerak bo'lsa, avval tayyor rejani tanlang." }]);
    return true;
  }
  if (state.planId !== 'ozim' || !state.input?.own || input.floors !== state.input.floors) return false;
  const was = state.input;
  const steps = [];
  for (const [key, type] of [['bedrooms', 'bedroom'], ['bathrooms', 'bathroom']]) {
    if (!Number.isInteger(input[key]) || input[key] < LIMITS[key].min || input[key] > LIMITS[key].max) return false;
    for (let n = was[key]; n < input[key]; n++) steps.push([1, type]);
    for (let n = was[key]; n > input[key]; n--) steps.push([-1, type]);
  }
  for (const type of ['boiler', 'laundry']) if (was[type] !== input[type]) steps.push([input[type] ? 1 : -1, type]);
  for (const use of input.rooms) if (!was.rooms.includes(use)) steps.push([1, 'extra', use]);
  for (const use of was.rooms) if (!input.rooms.includes(use)) steps.push([-1, 'extra', use]);
  if (!steps.length) return false;
  let next = currentPlan().recipe;
  let error = null;
  for (const [sign, type, use] of steps) {
    const free = (next.turned ? input.lotD - next.d : input.lotW - next.w) - 2;
    const room = { grow: Math.max(0, Math.min(free, 6)), shrink: 6 };
    let got = null;
    const levels = next.floors.map((_, i) => i).reverse(); // avval yuqori qavat
    if (sign > 0) for (const level of levels) got = got?.own ? got : insert(next, level, type, use, room);
    else {
      const ids = levels.flatMap((level) => ['f', 'b'].flatMap((k) => next.floors[level][k === 'f' ? 'front' : 'back'].map((c, i) => [c, `${level}${k}${i}`])))
        .filter(([c]) => c.type === type && c.use === use).reverse();
      for (const [, id] of ids) got = got?.own ? got : remove(next, id, room);
    }
    if (!got?.own) {
      error = got?.error ?? "Bunday xona topilmadi.";
      break;
    }
    next = got.own;
  }
  error ??= applyOwn(next);
  if (error) {
    fillForm(was);
    $('empty').hidden = true;
    showErrors([{ field: steps[0][1] === 'bedroom' ? 'bedrooms' : steps[0][1] === 'bathroom' ? 'bathrooms' : 'rooms', message: error }]);
  }
  return true;
}

/** Saqlangan yoki havoladagi loyihani ochadi. */
function openProject({ input, planId, design }) {
  const res = generatePlans(input);
  const plan = planById(input, planId);
  const good = plan && checkDesign(plan, input, JSON.parse(JSON.stringify(design)));
  if (!good) return false;
  fillForm(input);
  updateLotTotal(input);
  showErrors([]);
  $('empty').hidden = true;
  $('result').hidden = false;
  Object.assign(state, { input: readInput(), plans: res.plans.some((p) => p.id === planId) ? res.plans : [...res.plans, plan], planId, floor: 0 });
  store.designs[designKey(plan, state.input)] = good;
  openPlan();
  save();
  loadMore();
  return true;
}

/** #loyiha=... havolasi. Faqat ko'rish uchun, "O'zimga saqlash" bosilguncha hech narsa yozilmaydi. */
async function openLink() {
  if (!location.hash.startsWith('#loyiha=')) return;
  const got = await unpack(location.hash.slice(8));
  const bar = $('guest');
  bar.hidden = false;
  if (!got) {
    bar.innerHTML = "<p>Bu havoladagi loyiha ochilmadi. Havola to'liq nusxalanmagan bo'lishi mumkin, yuborgan odamdan qaytadan so'rang.</p>";
    return;
  }
  guest = got;
  for (const k of Object.keys(store.prices)) delete store.prices[k];
  Object.assign(store.prices, got.prices);
  openProject(got);
  const { company = '', phone = '' } = got.by ?? {};
  const tel = phone.replace(/[^\d+]/g, '');
  bar.innerHTML = `<p>${company ? `<b>${escape(company)}</b> siz uchun tayyorlagan loyiha.` : "Sizga yuborilgan loyihani ko'ryapsiz."}${tel ? ` <a href="tel:${tel}">${escape(phone)}</a>` : ''}</p>
    <div class="actions"><button type="button" data-guest="keep">O'zimga saqlash</button><button type="button" data-guest="leave">O'z loyihamga qaytish</button></div>`;
}
$('guest').addEventListener('click', (e) => {
  const what = e.target.closest('[data-guest]')?.dataset.guest;
  if (!what) return;
  if (what === 'keep') {
    const mine = loadStore(storage); // o'z narxlari va kodi joyida qoladi
    Object.assign(mine, { input: state.input, planId: state.planId });
    if (!saveStore(storage, mine, designKey(currentPlan(), state.input), state.design)) {
      $('guest').querySelector('p').textContent = "Saqlanmadi: brauzer xotirasi to'lgan yoki yopiq.";
      return;
    }
  }
  history.replaceState(null, '', location.pathname);
  location.reload();
});
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#loyiha=')) location.reload(); });

// ---------- Hodisalar ----------

let timer;
form.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(update, 350);
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  update();
});
form.addEventListener('click', (e) => {
  const button = e.target.closest('[data-step]');
  if (!button) return;
  const field = button.dataset.for;
  const { min, max } = LIMITS[field];
  const now = Math.round(readNumber(form.elements[field].value)) || min;
  form.elements[field].value = Math.min(max, Math.max(min, now + Number(button.dataset.step)));
  clearTimeout(timer);
  timer = setTimeout(update, 150);
});

$('result').addEventListener('click', (e) => {
  const button = e.target.closest('[data-plan], [data-floor], [data-view]');
  if (!button) return;
  const { plan, floor, view } = button.dataset;
  if (plan) {
    if (plan === state.planId) return;
    state.planId = plan;
    own.clear();
    openPlan();
    save();
    $('variants').querySelector(`[data-plan="${plan}"]`).focus({ preventScroll: true });
  } else if (view) showView(view);
  else {
    showView(state.view, Number(floor));
    $('floors').querySelector(`[data-floor="${floor}"]`)?.focus({ preventScroll: true });
  }
});

// ---------- Boshlash ----------

if (store.input && typeof store.input === 'object' && generatePlans(store.input).ok) {
  fillForm(store.input);
  if (typeof store.planId === 'string') state.planId = store.planId;
}
// Rasmlar chizilishi uchun studio ko'rinib turgan bo'lishi kerak.
try {
  studio = createStudio($('studio'), {
    onChange: () => {
      save();
      if ($('site')) $('site').innerHTML = sitePlan();
    },
    onRooms: () => {
      drawVariants();
      drawDetails();
    },
    onWant: (name, value) => {
      const box = name === 'rooms' ? form.querySelector(`[name="rooms"][value="${value}"]`) : form.elements[name];
      box.checked = true;
      update(state.design.built === WORKS.length);
      form.querySelector('[data-field="rooms"]').scrollIntoView({ block: 'center' });
    },
    prices: store.prices,
    onPrices: () => save(),
    onView: showView,
    onFloor: (floor) => {
      // Zinadan chiqilganda faqat belgi va jadval yangilanadi, kamera joyida qoladi.
      state.floor = floor;
      for (const b of $('floors').querySelectorAll('[data-floor]')) b.setAttribute('aria-pressed', String(Number(b.dataset.floor) === floor));
      drawDetails();
    },
  });
} catch (error) {
  console.warn('3D ochilmadi', error);
  $('studio').innerHTML = '';
  $('views').insertAdjacentHTML('afterend', '<p class="note">Bu brauzer 3D ko\'rsata olmadi, shuning uchun faqat chizma chiqdi. Brauzerni yangilab ko\'ring.</p>');
}
update();
createPremium({
  store,
  save: () => {
    if (!guest) return save();
    const mine = loadStore(storage); // mehmonda faqat premium qismi yoziladi
    return saveStore(storage, Object.assign(mine, { saves: store.saves, brand: store.brand, code: store.code, order: store.order }));
  },
  open: (p) => openProject(p),
  get studio() { return studio; },
  project: () => {
    if (!state.input) return null;
    const plan = currentPlan();
    const { built, garden, items } = state.design;
    return { input: state.input, plan, design: state.design, prices: store.prices, yard: built < STEP.hovli ? furnishYard(plan, state.input, garden) : items.filter((i) => i.floor < 0) };
  },
});
openLink();

/** Eski manzilda qolgan loyiha yangi manzilga havola ichida olib o'tiladi. */
if (isOldSite() && !location.hash.startsWith('#loyiha=')) {
  const bar = $('guest');
  bar.hidden = false;
  bar.innerHTML = `<p><b>Uychi yangi manzilga ko'chdi.</b> O'tsangiz, hozirgi uyingiz ham birga o'tadi, u yerda "O'zimga saqlash"ni bosing.</p><div class="actions"><button type="button" id="move">Yangi manzilga o'tish</button></div>`;
  $('move').addEventListener('click', async () => {
    location.href = state.input ? `${SITE}#loyiha=${await pack({ input: state.input, planId: state.planId, design: state.design, prices: store.prices })}` : SITE;
  });
}
