import { generatePlans, LIMITS } from './layout.js';
import { renderFloor, renderSite, meters } from './plan-svg.js';

const form = document.getElementById('form');
const result = document.getElementById('result');
const status = document.getElementById('status');

const state = { input: null, plans: [], planId: null, floor: 0 };

/** "4,5" ham, "4.5" ham qabul qilinadi. Bo'sh maydon NaN bo'ladi. */
function readNumber(value) {
  const clean = value.trim().replace(',', '.');
  return clean === '' ? NaN : Number(clean);
}

function readInput() {
  return Object.fromEntries(Object.keys(LIMITS).map((k) => [k, readNumber(form.elements[k].value)]));
}

function showErrors(errors) {
  for (const box of form.querySelectorAll('[data-field]')) {
    const error = errors.find((e) => e.field === box.dataset.field);
    const slot = box.querySelector('.error');
    if (!slot) continue;
    slot.textContent = error ? error.message : '';
    box.querySelector('input').setAttribute('aria-invalid', String(Boolean(error)));
  }
}

function updateLotTotal({ lotW, lotD }) {
  const total = (lotW * lotD) / 100;
  document.getElementById('lot-total').textContent = total > 0 && Number.isFinite(total)
    ? `Yer maydoni ${Math.round(total * 100) / 100} sotix.`
    : '';
}

function roomRows(floor) {
  return floor.rooms
    .map((r) => `<tr><th scope="row"><i class="swatch room-${r.type}"></i>${r.name}</th><td>${meters(r.w)} x ${meters(r.d)} m</td><td>${meters(r.area)} m²</td></tr>`)
    .join('');
}

function draw() {
  const plan = state.plans.find((p) => p.id === state.planId);
  const floor = plan.floors[state.floor];
  const useful = plan.floors.flatMap((f) => f.rooms).reduce((sum, r) => sum + r.area, 0);

  const variants = state.plans.map((p) => `
    <button type="button" class="variant" data-plan="${p.id}" aria-pressed="${p.id === plan.id}">
      ${renderFloor(p, 0, { small: true })}<span>${p.name}</span>
    </button>`).join('');
  const floors = plan.floors.length > 1
    ? `<div class="switch floors" role="group" aria-label="Qavat">${plan.floors.map((_, i) => `
        <button type="button" data-floor="${i}" aria-pressed="${i === state.floor}">${i + 1}-qavat</button>`).join('')}</div>`
    : '';
  const extras = plan.extras
    ? `<p class="note">Joy ortib qoldi, shuning uchun ${plan.extras} ta qo'shimcha xona chizildi. Ular kabinet yoki bolalar xonasi bo'lishi mumkin. Kerak bo'lmasa, uy maydonini kichraytiring.</p>`
    : '';

  result.innerHTML = `
    <div class="variants" role="group" aria-label="Reja variantlari">${variants}</div>
    <div class="plan-head"><div><h2>${plan.name}</h2><p>${plan.about}</p></div>${floors}</div>
    ${extras}
    <div class="sheet">${renderFloor(plan, state.floor)}</div>
    <div class="details">
      <div>
        <h3>Xonalar</h3>
        <table><tbody>${roomRows(floor)}</tbody></table>
        <p class="hint">Butun uyning ichki maydoni ${Math.round(useful)} m², devorlarsiz.</p>
      </div>
      <div>
        <h3>Yerdagi o'rni</h3>
        ${renderSite(plan, state.input)}
        <p class="hint">Uchburchak uyga kirish joyini ko'rsatadi.</p>
      </div>
    </div>`;
}

function update() {
  const input = readInput();
  updateLotTotal(input);
  const res = generatePlans(input);
  showErrors(res.ok ? [] : res.errors);
  if (!res.ok) {
    result.innerHTML = `<div class="empty"><h2>Reja chizilmadi</h2>${res.errors.map((e) => `<p>${e.message}</p>`).join('')}</div>`;
    status.textContent = 'Reja chizilmadi.';
    return;
  }
  state.input = input;
  state.plans = res.plans;
  if (!res.plans.some((p) => p.id === state.planId)) state.planId = res.plans[0].id;
  state.floor = Math.min(state.floor, input.floors - 1);
  draw();
  status.textContent = `${res.plans.length} xil reja chizildi.`;
}

let timer;
form.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(update, 250);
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
  update();
});

result.addEventListener('click', (e) => {
  const button = e.target.closest('[data-plan], [data-floor]');
  if (!button) return;
  const { plan, floor } = button.dataset;
  if (plan) state.planId = plan;
  else state.floor = Number(floor);
  draw();
  // Qayta chizilgandan keyin klaviatura fokusi o'z tugmasida qoladi.
  result.querySelector(plan ? `[data-plan="${plan}"]` : `[data-floor="${floor}"]`).focus({ preventScroll: true });
});

update();
