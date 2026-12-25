// Hisobot oynasi: jami pul, bosqichlar, ustalar va noldan qurish tartibi.
import { report, money, amount, rowCost, priceOf, number, PRICE_DATE } from './cost.js';
import { WORKS } from './works.js';
import { BEFORE, AFTER, HELPERS, ORDER_RULES, SOURCES } from './guide.js';

export const PAGES = { pul: 'Pul va material', usta: 'Ustalar va muddat', tartib: 'Noldan qurish tartibi' };
const facts = (rows) => `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const span = ([a, b], unit) => `${a === b ? a : `${a}-${b}`} ${unit}`;
const months = ([a, b]) => span([Math.max(1, Math.round(a / 26)), Math.max(1, Math.round(b / 26) + 1)], 'oy');
const say = (v) => money(v, '');

/** Miqdor va narx jadvali. Bosqich oynasida ham, chop etishda ham shu. */
export function costTable(rows, own, cost) {
  return `<table class="cost"><thead><tr><th scope="col">Nomi</th><th scope="col">Miqdori</th><th scope="col">Narxi, so'm</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${r.name}</th><td>${amount(r)}</td><td>${r.key ? say(rowCost(r, own)) : ''}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row" colspan="2">Material</th><td>${say(cost.material)}</td></tr><tr><th scope="row" colspan="2">Ish haqi</th><td>${say(cost.labour)}</td></tr>
      <tr class="sum"><th scope="row" colspan="2">Jami</th><td>${say(cost.all)}</td></tr></tfoot></table>`;
}

const priceField = (r, own) => {
  const { low, high, own: mine } = priceOf(r.key, own);
  const range = low === high ? number(low) : `${number(low)}-${number(high)}`;
  return `<input inputmode="numeric" autocomplete="off" data-price="${r.key}" value="${mine ? number(low) : ''}" placeholder="${mine ? '' : range}" aria-label="${r.name}, 1 ${r.unit} narxi, so'm">`;
};

function moneyPage(r, own, open) {
  const mine = Object.keys(own).length;
  return `
    <p class="hint">Bosqichni oching va o'zingiz bilgan narxni yozing, hisob shu zahoti yangilanadi.</p>
    <div class="stages">${r.stages.map((s) => `
      <details data-stage="${s.id}" ${open.has(s.id) ? 'open' : ''}><summary><span>${s.name}</span><b>${say(s.cost.all)}</b></summary>
        <table class="cost edit"><thead><tr><th scope="col">Nomi va miqdori</th><th scope="col">1 birlik narxi</th><th scope="col">Jami, so'm</th></tr></thead><tbody>
          ${s.rows.map((v) => `<tr><th scope="row">${v.name}<small>${amount(v)}</small></th><td>${v.key ? priceField(v, own) : ''}</td><td>${v.key ? say(rowCost(v, own)) : ''}</td></tr>`).join('')}
        </tbody></table></details>`).join('')}</div>
    ${mine ? `<div class="actions"><button type="button" data-act="prices-reset">Mening narxlarimni o'chirish</button></div>` : ''}
    <details class="about"><summary>Narxlar qayerdan olingan</summary>
      <p>Oraliqlar ${PRICE_DATE} holatiga ko'ra. Bir qismi Toshkentdagi sotuvchi e'lonlari va ustalar sahifalaridan, qolgani (masalan mebel, eshik, kabel, plita, garaj, basseyn) bizning taxminimiz. Do'kon va viloyatga qarab farq qiladi. Yer puli, gaz va suvga ulanish puli kirmagan.</p>
      <p>${SOURCES.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`).join(', ')}</p></details>`;
}

function crewPage(r) {
  return `
    <table class="cost"><thead><tr><th scope="col">Usta</th><th scope="col">Muddati</th><th scope="col">Ish haqi, so'm</th></tr></thead>
      <tbody>${r.stages.filter((s) => s.time).map((s) => `<tr><th scope="row">${s.name}<small>${s.job}, ${s.time.people} kishi</small></th><td>${span(s.time.days, 'kun')}</td><td>${s.cost.labour[1] ? say(s.cost.labour) : 'narx ichida'}</td></tr>`).join('')}</tbody></table>
    <p class="note-line">Ketma-ket qilinsa, taxminan ${months(r.days)}. Beton va styajka qurishi uchun yana bir-ikki oy qo'shing. Ustalar bir vaqtda ishlasa, qisqaradi.</p>
    <h4>Yana kimlar kerak bo'ladi</h4>${facts(HELPERS)}`;
}

const step = (n, title, who, text, extra = '') => `<li value="${n}"><h4>${title}<span>${who}</span></h4><p>${text}</p>${extra}</li>`;
function roadPage(r) {
  let n = 0;
  const phase = (name, list) => `<h4 class="phase">${name}</h4><ol class="road">${list.map((v) => step(++n, ...v)).join('')}</ol>`;
  return `
    ${phase('Boshlashdan oldin', BEFORE.map((v) => [v.title, v.who, v.text]))}
    ${phase('Qurilish', WORKS.map((w) => [w.job, w.name, `${w.does.join('. ')}.`, `<p class="hint">${span(r.stages.find((s) => s.id === w.id).time.days, 'kun')}, ${say(r.stages.find((s) => s.id === w.id).cost.all)} so'm</p>`]))}
    ${phase('Uy bitgach', AFTER.map((v) => [v.title, v.who, v.text]))}
    <h4 class="phase">Navbatni buzmaslik uchun</h4>${facts(ORDER_RULES)}`;
}

export function reportPanel(plan, input, design, { own, page, open }) {
  const r = report(plan, input, design, own);
  const missing = [r.guess.bath && 'santexnika', r.guess.mebel && 'mebel', r.guess.yard && 'hovli jihozlari'].filter(Boolean).join(', ').replace(/, ([^,]+)$/, ' va $1');
  return `
    <h3>Uyingiz hisoboti</h3>
    <p class="grand">${money(r.all)}</p>
    <dl class="totals"><div><dt>Material</dt><dd>${say(r.material)}</dd></div><div><dt>Ish haqi</dt><dd>${say(r.labour)}</dd></div>
      <div><dt>Kutilmagan xarajatga, 10%</dt><dd>${say(r.spare)}</dd></div><div><dt>1 m² uchun, ${number(r.area)} m²</dt><dd>${say(r.perM2)}</dd></div></dl>
    ${missing ? `<p class="note-line">Siz hali ${missing} tanlamagansiz, shuning uchun o'rniga tayyor to'plam hisoblandi.</p>` : ''}
    <div class="actions"><button type="button" class="main" data-act="report-copy">Nusxa olish</button><button type="button" data-act="report-csv">Excel uchun yuklash</button><button type="button" data-act="report-print">Chop etish yoki PDF</button></div>
    <div class="chips pages">${Object.entries(PAGES).map(([id, name]) => `<button type="button" data-page="${id}" aria-pressed="${id === page}">${name}</button>`).join('')}</div>
    ${{ pul: () => moneyPage(r, own, open), usta: () => crewPage(r), tartib: () => roadPage(r) }[page]()}
    <p class="hint">Bu taxminiy hisob. Aniq smetani muhandis loyihasi va ustalarning joyida o'lchagani beradi.</p>`;
}

/** Qog'ozga: hamma bosqich ochiq holda. */
export function printable(plan, input, design, own, title) {
  const r = report(plan, input, design, own);
  return `<h1>${title}</h1><p>Jami ${money(r.all)}. Material ${say(r.material)}, ish haqi ${say(r.labour)}. Taxminiy narxlar, ${PRICE_DATE}.</p>
    ${r.stages.map((s) => `<section><h2>${s.name}${s.time ? `, ${span(s.time.days, 'kun')}` : ''}</h2>${costTable(s.rows, own, s.cost)}</section>`).join('')}`;
}
