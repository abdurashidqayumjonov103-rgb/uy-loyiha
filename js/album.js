// Loyiha paketi: chizma, 3D rasmlar, ustalar va smeta bitta PDF da.
import { report, money, number, PRICE_DATE } from './cost.js';
import { costTable } from './report.js';
import { renderFloor, renderSite, meters } from './plan-svg.js';
import { planWithDesign } from './design.js';
import { escape } from './share.js';
import { WORKS } from './works.js';
import { WALLS } from './blocks.js';
import { ROOFS, ROOF_KINDS, FACADES } from './catalog.js';
import { HEATS } from './heating.js';

const ORDER = ['living', 'kitchen', 'bedroom', 'bathroom', 'extra', 'hall'];
/** Qaysi joylar suratga olinadi: ikki tomondan uy, har qavat tepadan va asosiy xonalar. */
export function shots(plan, { rooms = 6 } = {}) {
  const all = plan.floors.flatMap((f, floor) => f.rooms.map((room) => ({ floor, room })));
  const first = ORDER.map((t) => all.find((r) => r.room.type === t)).filter(Boolean);
  const more = all.filter((r) => ['bedroom', 'extra', 'bathroom'].includes(r.room.type) && !first.includes(r));
  return [
    { mode: 'outside', name: "Ko'cha tomondan" },
    { mode: 'outside', back: true, name: 'Orqa tomondan' },
    ...plan.floors.map((_, floor) => ({ mode: 'top', floor, name: plan.floors.length > 1 ? `${floor + 1}-qavat, tepadan` : 'Tepadan' })),
    ...[...first, ...more].slice(0, rooms).map(({ room, floor }) => ({ mode: 'walk', floor, room: room.id, name: room.name })),
  ];
}

const span = ([a, b], unit) => `${a === b ? a : `${a}-${b}`} ${unit}`;
const figure = (p, cls = '') => `<figure class="${cls}"><img src="${p.src}" alt=""><figcaption>${escape(p.name)}</figcaption></figure>`;

/** pictures: [{name, mode, src}]. brand: {company, phone, logo}. sample: pulsiz namuna, ustiga yozuv tushadi. */
export function albumHtml({ plan, input, design, prices, pictures, brand = null, client = '', sample = false, yard = [], date = new Date() }) {
  const r = report(plan, input, design, prices);
  const real = planWithDesign(plan, design);
  const day = `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.${date.getFullYear()}`;
  const [front, ...rest] = pictures;
  const rooms = plan.floors.flatMap((f) => f.rooms);
  const h = design.house;
  const facts = [
    ['Yer', `${meters(input.lotW)} x ${meters(input.lotD)} m`],
    ['Uy', `${meters(plan.house.w)} x ${meters(plan.house.d)} m, ${plan.floors.length} qavat`],
    ['Xonalar', `${rooms.filter((v) => v.type === 'bedroom').length} yotoqxona, ${rooms.filter((v) => v.type === 'bathroom').length} hammom`],
    ['Ichki maydoni', `${Math.round(rooms.reduce((s, v) => s + v.area, 0))} m²`],
    ['Devor', WALLS[h.wallKind].name],
    ['Tom', `${ROOFS[h.roof]}${h.roof === 'tekis' ? '' : `, ${ROOF_KINDS[h.roofKind].name.toLowerCase()}`}`],
    ['Fasad', FACADES[h.facade].name ?? FACADES[h.facade]],
    ['Isitish', HEATS[h.heat].name ?? HEATS[h.heat]],
  ];
  const guessed = [r.guess.bath && 'santexnika', r.guess.mebel && 'mebel', r.guess.yard && 'hovli jihozlari'].filter(Boolean);
  const floors = plan.floors.map((f, i) => `
    <section class="page"><h2>${plan.floors.length > 1 ? `${i + 1}-qavat rejasi` : 'Uy rejasi'}</h2>
      ${renderFloor(real, i)}
      <table class="rooms"><tbody>${f.rooms.map((v) => `<tr><th scope="row">${v.name}</th><td>${meters(v.w)} x ${meters(v.d)} m</td><td>${meters(v.area)} m²</td></tr>`).join('')}</tbody></table>
    </section>`).join('');
  const pages = [];
  for (let i = 0; i < rest.length; i += 2) pages.push(rest.slice(i, i + 2));
  return `<div class="album${sample ? ' sample' : ''}">
    ${sample ? '<div class="mark" aria-hidden="true">NAMUNA</div>' : ''}
    <section class="page cover">
      ${brand?.company || brand?.logo ? `<header>${brand.logo ? `<img src="${escape(brand.logo)}" alt="">` : ''}<div><b>${escape(brand.company ?? '')}</b><span>${escape(brand.phone ?? '')}</span></div></header>` : '<header><div><b>Uychi</b></div></header>'}
      <h1>Uy loyihasi</h1><p>${escape(plan.name)}${client ? `. Buyurtmachi: ${escape(client)}` : ''}. ${day}</p>
      ${front ? figure(front) : ''}
      <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <p class="sum">Taxminiy narxi ${money(r.all)}</p>
    </section>
    ${floors}
    <section class="page"><h2>Yerdagi o'rni</h2>${renderSite(plan, input, yard)}</section>
    ${pages.map((two) => `<section class="page photos">${two.map((p) => figure(p)).join('')}</section>`).join('')}
    <section class="page"><h2>Ustalar va muddat</h2>
      <table><thead><tr><th>Ish</th><th>Usta</th><th>Muddati</th><th>Jami, so'm</th></tr></thead><tbody>
      ${WORKS.map((w) => r.stages.find((s) => s.id === w.id)).map((s, i) => `<tr><th scope="row">${i + 1}. ${s.job}</th><td>${s.name}, ${s.time.people} kishi</td><td>${span(s.time.days, 'kun')}</td><td>${money(s.cost.all, '')}</td></tr>`).join('')}
      </tbody></table>
      <p>Material ${money(r.material)}. Ish haqi ${money(r.labour)}. Kutilmagan xarajatga yana 10%: ${money(r.spare)}. 1 m² uchun ${money(r.perM2)}, jami ${number(r.area)} m².</p>
    </section>
    <h2 class="start">Material va ish haqi</h2>
    ${r.stages.map((s) => `<section class="stage-cost"><h3>${s.name}</h3>${costTable(s.rows, prices, s.cost)}</section>`).join('')}
    <section class="end"><h3>Muhim</h3>
      <p>Bu eskiz loyiha va taxminiy smeta, tasdiqlangan qurilish hujjati emas. Qurishdan oldin poydevor, yuk ko'taruvchi devorlar, gaz va elektr qismini litsenziyali muhandis tekshirishi kerak. Narxlar ${PRICE_DATE} holatiga ko'ra${Object.keys(prices).length ? ", bir qismini loyiha tuzuvchi o'zi yozgan" : ''}.</p>
      ${guessed.length ? `<p>Hali tanlanmagan ${guessed.join(', ')} o'rniga tayyor to'plam hisoblandi, rasmlarda u ko'rinmaydi.</p>` : ''}
    </section></div>`;
}
