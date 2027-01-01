// "Rejani o'zim tuzaman" oynasi: chizmadagi xona, rom yoki eshik bosiladi, tagidagi tugmalar bilan o'zgartiriladi.
import { USES, LIMITS } from './layout.js';
import { slide, cross, widen, deepen, retype, remove, insert, cellAt, where } from './tuzish.js';
import { resizeOpening, nudgeOpening, addItem, removeItem, planWithDesign } from './design.js';
import { renderFloor, meters } from './plan-svg.js';

const EXTRA = Object.entries(USES).map(([use, { name }]) => [`extra:${use}`, name]);
const TYPES = [['living', 'Mehmonxona'], ['kitchen', 'Oshxona'], ['bedroom', 'Yotoqxona'], ['bathroom', 'Hammom'], ['boiler', 'Qozonxona'], ['laundry', 'Kirxona'], ['extra:', "Qo'shimcha xona"], ...EXTRA];
const ADD = [['bedroom', 'Yotoqxona'], ['bathroom', 'Hammom'], ...EXTRA, ['boiler', 'Qozonxona'], ['laundry', 'Kirxona'], ['hall', 'Dahliz (kirish xonasi)'], ['extra:', "Boshqa xona"]];
const split = (v) => { const [type, use] = v.split(':'); return [type, use || undefined]; };
const m2 = (v) => String(Math.round(v * 100) / 100);

/**
 * app: plan(), input(), design(), floor(), apply(own) -> xato matni yoki null, touched() - rom/eshik o'zgardi, undo(), canUndo().
 */
export function createOwn(box, sheet, app) {
  let pick = '';
  let note = '';
  let good = false;

  /** Ekrandagi strelka qatorning qaysi tomoniga to'g'ri keladi. */
  const arrows = () => {
    const { turned } = app.plan().recipe;
    if (turned) return [['↑', 1, 'Yuqoriga surish'], ['↓', -1, 'Pastga surish']];
    const s = app.input().flip ? -1 : 1;
    return [['←', -s, 'Chapga surish'], ['→', s, "O'ngga surish"]];
  };
  const step = (act, label, value) => `<div class="own-step"><span>${label}</span><button type="button" data-own="${act}:-1" aria-label="${label}: kamaytirish">−</button><b>${value} m</b><button type="button" data-own="${act}:1" aria-label="${label}: oshirish">+</button></div>`;

  function roomTools(room) {
    const { recipe } = app.plan();
    const cell = cellAt(recipe, pick);
    const wing = where(pick).key === 'wing';
    const across = recipe.turned ? [room.d, room.w] : [room.w, room.d];
    const now = cell.type === 'extra' ? `extra:${cell.use ?? ''}` : cell.type;
    const fixed = ['stairs', 'hall'].includes(cell.type);
    return `<p class="own-title"><b>${room.name}</b> ${meters(room.w)} x ${meters(room.d)} m, ${meters(room.area)} m²</p>
      <div class="own-row">
        ${wing || cell.type === 'stairs' ? '' : arrows().map(([sign, dir, label]) => `<button type="button" data-own="slide:${dir}" aria-label="${label}">${sign}</button>`).join('')}
        ${wing || fixed ? '' : "<button type=\"button\" data-own=\"cross\">Narigi tomonga</button>"}
        ${cell.type === 'stairs' ? '' : step('widen', "Eni, yo'lak bo'ylab", meters(across[0]))}
        ${wing ? '' : step('deepen', 'Ichkariga', meters(across[1]))}
      </div>
      <div class="own-row">
        ${wing || fixed ? '' : `<label>Vazifasi <select data-own-type>${TYPES.map(([v, name]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`}
        ${wing || cell.type === 'stairs' ? '' : `<button type="button" data-own="window">Rom qo'shish</button><button type="button" class="danger" data-own="remove">Xonani olib tashlash</button>`}
      </div>`;
  }
  function openingTools(o) {
    const rooms = app.plan().floors[o.floor].rooms;
    const name = (id) => (id === 'outside' ? "ko'cha" : rooms.find((r) => r.id === id)?.name);
    const side = o.dir === 'h' ? [['←', -1, 'Chapga surish'], ['→', 1, "O'ngga surish"]] : [['↑', -1, 'Yuqoriga surish'], ['↓', 1, 'Pastga surish']];
    return `<p class="own-title"><b>${o.kind === 'window' ? 'Rom' : o.a === 'outside' ? "Ko'cha eshigi" : 'Eshik'}</b> ${o.kind === 'window' ? name(o.b) : `${name(o.a)} va ${name(o.b)} orasida`}</p>
      <div class="own-row">${side.map(([sign, dir, label]) => `<button type="button" data-own="nudge:${dir}" aria-label="${label}">${sign}</button>`).join('')}
        ${step('width', 'Eni', m2(o.width))}${step('height', "Bo'yi", m2(o.height))}${o.kind === 'window' ? step('sill', 'Poldan', m2(o.sill)) : ''}
        ${o.base ? '' : '<button type="button" class="danger" data-own="drop">Olib tashlash</button>'}</div>
      <p class="hint">Turini (shisha, temir, balkon) va rangini 3D oynadagi "Uy ko'rinishi" bo'limidan tanlaysiz.</p>`;
  }

  function draw() {
    const plan = app.plan();
    const floor = app.floor();
    const design = app.design();
    const room = plan.floors[floor].rooms.find((r) => r.cell === pick && r.type !== 'closet') ?? null;
    const opening = design.openings.find((o) => o.id === pick && o.floor === floor) ?? null;
    if (!room && !opening) pick = '';
    sheet.innerHTML = renderFloor(planWithDesign(plan, design), floor, { pick });
    const free = !plan.recipe; // bo'sh qog'ozga chizilgan: xonalari chizish oynasida o'zgaradi
    const inRows = plan.floors.flatMap((f) => f.rooms);
    const has = (t) => inRows.some((r) => r.type === t);
    const used = new Set(inRows.map((r) => r.use).filter(Boolean));
    const add = ADD.filter(([v]) => {
      const [type, use] = split(v);
      if (use) return !used.has(use);
      if (type === 'hall') return floor === 0 && !has('hall');
      if (type === 'bedroom') return inRows.filter((r) => r.type === type).length < LIMITS.bedrooms.max;
      if (type === 'bathroom') return inRows.filter((r) => r.type === type).length < LIMITS.bathrooms.max;
      return !['boiler', 'laundry'].includes(type) || !has(type);
    });
    box.innerHTML = `<p class="own-note${good ? ' fine' : ''}" role="status">${note}</p>
      <div class="own-pick">${room ? roomTools(room) : opening ? openingTools(opening) : free ? "<p class=\"own-title\"><b>Chizmadagi rom yoki eshikni bosing.</b> O'lchamini o'zgartiring. Xonalarni o'zgartirish uchun chizmani oching.</p>" : "<p class=\"own-title\"><b>Chizmadagi xona, rom yoki eshikni bosing.</b> Keyin suring, kattalashtiring, almashtiring yoki olib tashlang.</p>"}</div>
      <div class="own-row own-add">${pick ? '<button type="button" data-own="close">Tayyor</button>' : free ? '<button type="button" data-own="sketch">Chizmani ochish</button>' : `<label>Xona qo'shish <select data-own-add><option value="">Tanlang</option>${add.map(([v, name]) => `<option value="${v}">${name}</option>`).join('')}</select></label>`}
        <button type="button" data-own="undo" ${app.canUndo() ? '' : 'disabled'}>Bekor qilish</button>
        <button type="button" class="main" data-own="show">3D da ko'rish</button></div>`;
    [note, good] = ['', false];
  }
  const say = (text, fine = false) => {
    [note, good] = [text, fine];
    draw();
  };

  /** Yangi rejani qo'yadi, bo'lmasa sababini aytadi. */
  function change(got, done = '') {
    if (got.error) return say(got.error);
    const before = app.plan().house;
    const restart = app.building();
    const error = app.apply(got.own);
    if (error) return say(error);
    if (got.id !== undefined) pick = got.id ?? '';
    const { w, d } = app.plan().house;
    const grew = w * d - before.w * before.d;
    return say([done, restart ? 'Reja o\'zgargani uchun qurilish boshidan boshlanadi, "Bekor qilish" eski rejani qaytaradi.' : '', Math.abs(grew) > 0.5 ? `Uy ${grew > 0 ? 'kattalashdi' : 'kichraydi'}: ${meters(w)} x ${meters(d)} m.` : ''].filter(Boolean).join(' '), true);
  }
  /** Yerda uy uzunligiga qancha joy bor. */
  function room() {
    const { recipe: o } = app.plan();
    const { lotW, lotD, houseSotix } = app.input();
    const free = (o.turned ? lotD - o.d : lotW - o.w) - 2;
    const wide = o.turned ? o.w : o.d;
    return { grow: Math.max(0, Math.min(free, (LIMITS.houseSotix.max * 100 - houseSotix * 100) / wide, 6)), shrink: 6 };
  }

  sheet.addEventListener('click', (e) => {
    const hit = e.target.closest('[data-open], [data-cell]');
    if (!hit) return;
    const id = hit.dataset.open ?? hit.dataset.cell;
    pick = pick === id ? '' : id;
    draw();
  });
  box.addEventListener('change', (e) => {
    const o = app.plan().recipe;
    if (e.target.matches('[data-own-add]') && e.target.value) {
      const [type, use] = split(e.target.value);
      change(insert(o, app.floor(), type, use, room()), "Xona qo'shildi.");
    } else if (e.target.matches('[data-own-type]')) {
      const [type, use] = split(e.target.value);
      change(retype(o, pick, type, use, room()), 'Almashdi.');
    }
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-own]');
    if (!b) return;
    const [act, value] = b.dataset.own.split(':');
    const n = Number(value);
    const o = app.plan().recipe;
    const [plan, input, design] = [app.plan(), app.input(), app.design()];
    const it = design.openings.find((v) => v.id === pick);
    const size = (key, by) => {
      const was = it[key];
      const got = resizeOpening(plan, input, design, pick, { [key]: was + by * n });
      app.touched();
      say(!got || Math.abs(got[key] - was) < 0.005 ? "Bundan ortiq bo'lmaydi: devor yoki shift yetmaydi." : '');
    };
    ({
      slide: () => change(slide(o, pick, n)),
      cross: () => change(cross(o, pick)),
      widen: () => change(widen(o, pick, n * 0.2)),
      deepen: () => change(deepen(o, pick, n * 0.2)),
      remove: () => change(remove(o, pick, room()), 'Xona olib tashlandi.'),
      width: () => size('width', 0.1),
      height: () => size('height', 0.1),
      sill: () => size('sill', 0.1),
      nudge: () => {
        const ok = nudgeOpening(plan, design, pick, n * 0.2);
        app.touched();
        say(ok ? '' : "Bu tomonda bo'sh devor qolmadi.");
      },
      window: () => {
        const r = plan.floors[app.floor()].rooms.find((v) => v.cell === pick);
        const made = addItem(plan, input, design, 'rom1', { floor: app.floor(), room: r });
        app.touched();
        if (made) pick = made.id;
        say(made ? "Rom qo'shildi, o'lchamini shu yerda o'zgartiring." : "Tashqi devorda bo'sh joy yo'q.");
      },
      drop: () => {
        removeItem(design, pick);
        app.touched();
        say('Olib tashlandi.', true);
      },
      undo: () => {
        app.undo();
        say("Oxirgi o'zgarish bekor qilindi.", true);
      },
      close: () => {
        pick = '';
        draw();
      },
      sketch: () => app.sketch(),
      show: () => app.show(),
    })[act]?.();
  });
  return { draw, clear: () => { pick = ''; } };
}
