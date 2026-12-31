// 3D oyna atrofidagi tugmalar: buyum qo'shish, ranglar, bekor qilish, rasm saqlash.
import {
  ITEMS, GROUPS, FLOORS, FACADES, ROOFS, ROOF_KINDS, COLORS, STEPS, RAILS, RUNNERS, TILES, FINISHES, GROUTS, SURFACES, TAPS, PATHS, LAWNS, toneOf, alternatives, isPlumbing, RADIATORS, SIZE_LIST,
} from './catalog.js';
import { createSurat } from './surat.js';
import { addItem, removeItem, rotateItem, replaceItem, createDesign, scratchDesign, autoFurnish, applyStyle, applyGarden, setUse, syncUses, resizeOpening, matchOpenings, placeRadiators,
} from './design.js';
import { clampToRoom, roomAt } from './geometry.js';
import { clampToYard, GARDENS } from './furnish.js';
import { USES } from './layout.js';
import { audit, missing } from './ready.js';
import { createViewer } from './viewer.js';
import { WORKS, STEP, stepsOf } from './works.js';
import { WALLS, FRAME_NOTE, warmth } from './blocks.js';
import { HEATS, HEAT_STEPS, heatTable, warmable, isWarm } from './heating.js';
import { STYLES } from './styles.js';
import { bill, total, crewTime, compareWalls, report, asText, asCsv, money, tidy, number } from './cost.js';
import { reportPanel, costTable, printable } from './report.js';
import { tileIcon, wallIcon } from './tiles.js';
import { shopLinks } from './premium.js';
import { PLUMBING, PRODUCTS, PIPES, TILE_NOTES, TILE_RULES, WARM_FLOOR, YARD_RULES, BOILER_RULES } from './guide.js';

const PANELS = [
  { id: 'add', name: "Narsa qo'shish" },
  { id: 'room', name: 'Xona ranglari' },
  { id: 'house', name: "Uy ko'rinishi" },
  { id: 'yard', name: 'Hovli' },
  { id: 'stairs', name: 'Zina' },
  { id: 'style', name: 'Remont turi' },
  { id: 'crew', name: 'Ustalar' },
  { id: 'ready', name: 'Nima yetishmaydi?' },
  { id: 'report', name: 'Hisobot' },
];
const ICONS = {
  forward: 'M12 5l7 9H5z', back: 'M12 19l7-9H5z', left: 'M5 12l9-7v14z', right: 'M19 12l-9-7v14z',
};

const swatches = (name, list, current, label) => `
  <div class="swatches" role="group" aria-label="${label}">
    ${list.map((c) => `<button type="button" class="dot" style="background:${c}" data-color="${name}" data-value="${c}" aria-label="${c}" aria-pressed="${c.toLowerCase() === current.toLowerCase()}"></button>`).join('')}
    <label class="dot any" title="Boshqa rang"><input type="color" data-color="${name}" value="${current}" aria-label="${label}: boshqa rang"></label>
  </div>`;

const choices = (name, options, current) => `
  <div class="chips">${Object.entries(options).map(([id, o]) => `
    <button type="button" data-choice="${name}" data-value="${id}" aria-pressed="${id === current}">${o.name ?? o}</button>`).join('')}</div>`;

/** hooks: onChange(design), onView(mode, floor), onFloor(floor), onRooms() - xona nomi o'zgarganda, onWant(nom, qiymat) - rejaga xona qo'shish, prices - odam yozgan narxlar, onPrices() */
export function createStudio(root, hooks) {
  root.innerHTML = `
    <div class="stage" id="stage">
      <p class="busy" id="busy" role="status" hidden>Haqiqiy mebel va materiallar yuklanmoqda…</p>
      <div class="overlay top-left"><select id="room-select" aria-label="Xona tanlash"></select></div>
      <div class="overlay top-right">
        <button type="button" data-act="undo">Bekor qilish</button>
        <button type="button" class="main" data-act="surat" hidden>Surat</button>
        <button type="button" data-act="photo">Saqlash</button>
        <button type="button" data-act="full">Katta ekran</button>
      </div>
      <div class="overlay pad" id="pad" hidden>
        ${Object.entries({ forward: 'Oldinga', left: 'Chapga', back: 'Orqaga', right: "O'ngga" }).map(([k, label]) => `
          <button type="button" class="pad-${k}" data-move="${k}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg></button>`).join('')}
      </div>
      <button type="button" class="overlay climb" id="climb" data-act="climb" hidden></button>
      <div class="overlay crew" id="crew" hidden>
        <button type="button" data-act="prev-work" aria-label="Oldingi usta">‹</button>
        <span id="crew-name"></span>
        <button type="button" data-act="next-work" aria-label="Keyingi usta">›</button>
        <div class="wide steps" id="crew-steps" role="group" aria-label="Ish qadamlari"></div>
        <p class="wide say" id="crew-say" aria-live="polite"></p>
        <button type="button" class="wide" data-act="show-work">Ishni ko'rish</button>
      </div>
      <div class="overlay selection" id="selection" hidden></div>
      <p class="overlay toast" id="toast" role="status" hidden></p>
    </div>
    <p class="hint" id="tip"></p>
    <div class="tools">
      <div class="tabs" id="tabs" role="group" aria-label="Asboblar">
        ${PANELS.map((p) => `<button type="button" data-panel="${p.id}">${p.name}</button>`).join('')}
        <button type="button" data-act="rebuild">Noldan qurish</button>
      </div>
      <div class="panel-body" id="panel-body"></div>
    </div>`;

  const $ = (id) => root.querySelector(`#${id}`);
  const stage = $('stage');
  const state = { panel: 'add', group: 'trend', room: null, history: [], swap: false, climbing: false, work: 0, step: 0, playing: null, shelf: 'living', page: 'pul', open: new Set(), outside: true };
  const { prices } = hooks;
  let plan;
  let input;
  let design;

  const viewer = createViewer(stage, {
    onSelect: () => {
      state.swap = false;
      drawSelection();
    },
    onStairs: () => {
      if (state.panel !== 'crew' && !building()) openPanel('stairs');
    },
    onFloor: (floor) => hooks.onFloor(floor),
    onClimb: (on) => {
      state.climbing = on;
      drawClimb();
    },
    onRoom: (id) => setRoom(id),
    onStart: () => remember(),
    onChange: () => changed(),
    onKey,
    onBusy: (message) => {
      $('busy').hidden = !message;
      $('busy').textContent = message ?? '';
    },
  });

  // Bitgan uy surat bo'lib ko'rinadi. O'zgartirish 3D da: odam biror narsani o'zgartirsa, 3D ga qaytadi.
  let edits = 0;
  const surat = createSurat(stage, {
    built: () => Boolean(plan) && !building(),
    mode: () => viewer.view.mode,
    scene: () => (plan ? [plan.id, edits, viewer.view.mode, viewer.view.mode === 'walk' ? state.room : '', stage.clientWidth, stage.clientHeight].join('|') : ''),
    rested: () => viewer.rested(),
    panorama: () => viewer.panorama(),
    house: () => ({ tom: design.house.roof === 'tekis' ? 'tekis' : design.house.roofKind, tomRang: design.house.roofColor, devorRang: design.house.facadeColor }),
    things: () => {
      const { room, floor } = current();
      const count = new Map();
      for (const i of design.items) if (i.floor === floor && i.x > room.x && i.x < room.x + room.w && i.y > room.y && i.y < room.y + room.d) count.set(i.type, (count.get(i.type) ?? 0) + 1);
      return [...count];
    },
    corner: (n) => viewer.corner(n),
    rooms: () => plan.floors.flatMap((f, floor) => f.rooms.filter((r) => r.type !== 'stairs').map((r) => ({ id: r.id, name: plan.floors.length > 1 ? `${r.name}, ${floor + 1}-qavat` : r.name }))),
    edit: () => editMode(),
    whole: () => JSON.stringify([input, plan.id, { ...design, next: 0 }]),
    now: () => (viewer.view.mode === 'walk' ? state.room : 'tashqi'),
    go: (id) => {
      if (id === 'tashqi') {
        hooks.onView('outside', 0);
        return;
      }
      const to = allRooms().find((r) => r.room.id === id);
      setRoom(id);
      hooks.onView('walk', to.floor);
      viewer.enter(id);
    },
  }, (photo) => stage.classList.toggle('photo-on', photo));
  function editMode() {
    surat.set(false);
    syncSurat();
  }
  function syncSurat() {
    const b = root.querySelector('[data-act="surat"]');
    b.textContent = surat.isOn() ? "O'zgartirish" : 'Surat';
    b.hidden = building();
  }

  const allRooms = () => plan.floors.flatMap((f, floor) => f.rooms.map((room) => ({ floor, room })));
  const current = () => allRooms().find((r) => r.room.id === state.room);

  // ---------- O'zgarishlar tarixi ----------

  function remember() {
    state.history.push(JSON.stringify(design));
    if (state.history.length > 40) state.history.shift();
    syncUndo();
  }
  const syncUndo = () => { root.querySelector('[data-act="undo"]').disabled = !state.history.length; };

  function changed() {
    edits++;
    editMode();
    hooks.onChange(design);
    drawSelection();
  }

  function replaceDesign(next) {
    // Tashqaridagi havola saqlanib qolishi uchun ichi almashtiriladi.
    for (const k of Object.keys(design)) delete design[k];
    Object.assign(design, next);
    renamed();
    viewer.select(null);
    viewer.refresh('all');
    changed();
    drawPanel();
  }

  function undo() {
    if (!state.history.length) return;
    const back = JSON.parse(state.history.pop());
    back.built = Math.max(back.built, design.built); // qurilgan bosqich orqaga qaytmaydi
    replaceDesign(back);
    if (!building() && state.panel === 'crew' && state.work < 0) openPanel('add');
    syncUndo();
  }

  /** Qo'shimcha xona vazifasi almashsa, hamma joydagi nomi yangilanadi. */
  function renamed() {
    syncUses(plan, design);
    drawRooms();
    hooks.onRooms();
  }

  /** O'zgarish bo'lmasa tarixga yozilmaydi. */
  function edit(action, what) {
    const before = JSON.stringify(design);
    const result = action();
    if (!result) return result;
    state.history.push(before);
    if (state.history.length > 40) state.history.shift();
    syncUndo();
    viewer.refresh(what);
    changed();
    return result;
  }

  let toastTimer;
  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
  }

  // ---------- Buyum qo'shish ----------

  function add(type) {
    const def = ITEMS[type];
    const yard = def.place === 'yard';
    if (yard && viewer.view.mode !== 'outside') hooks.onView('outside', 0);
    const onWall = ['wall', 'window', 'door', 'ceiling'].includes(def.place);
    // Devorga osiladigan narsa ichkaridan yaxshi ko'rinadi.
    if (!yard && (viewer.view.mode === 'outside' || (onWall && viewer.view.mode === 'top'))) {
      const id = state.room;
      hooks.onView('walk', current().floor);
      viewer.enter(id);
    }
    let { floor, room } = current();
    const look = viewer.focus();
    if (look.room) room = look.room;
    if (!yard && room.type === 'stairs') {
      toast('Zinaga narsa qo\'yilmaydi. Boshqa xonani tanlang.');
      return;
    }
    const wall = look.wall?.room.id === room.id ? look.wall : null;
    const added = edit(() => addItem(plan, input, design, type, {
      floor, room, hint: look.hint, side: wall?.side ?? null, t: wall?.t ?? 0,
    }), ['window', 'door'].includes(def.place) ? 'house' : 'items');
    if (!added) {
      const why = {
        window: 'rom uchun tashqi devorda bo\'sh joy yo\'q',
        door: 'eshik uchun devorda bo\'sh joy yo\'q',
        wall: 'devorda bo\'sh joy yo\'q',
        yard: 'hovlida bo\'sh joy yo\'q',
      }[def.place] ?? 'bu buyum xonaga sig\'maydi';
      toast(`${def.name} qo'shilmadi: ${why}.`);
      return;
    }
    viewer.select(added.id);
    viewer.lookAt(added.id);
    toast(`${def.name} qo'shildi. Surib, joyini o'zgartiring.`);
    if (['crew', 'yard'].includes(state.panel)) drawPanel();
  }

  // ---------- Tanlangan buyum ----------

  const selected = () => {
    const id = viewer.view.selected;
    return id && (design.items.find((i) => i.id === id) ?? design.openings.find((o) => o.id === id));
  };

  const metre = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
  const sizeName = ([w, h]) => `${metre(w)} x ${metre(h)} m`;
  /** Rom yoki eshikning eni, bo'yi va poldan balandligi. */
  function sizeBox(o) {
    const now = [o.width, o.height];
    const list = SIZE_LIST[o.kind];
    const known = list.findIndex((v) => Math.abs(v[0] - now[0]) < 0.005 && Math.abs(v[1] - now[1]) < 0.005);
    const step = (key, label) => `<div class="stepper" role="group" aria-label="${label}"><span>${label}</span><button type="button" data-size="${key}:-0.1" aria-label="${label}: kamaytirish">−</button><b>${metre(o[key])} m</b><button type="button" data-size="${key}:0.1" aria-label="${label}: oshirish">+</button></div>`;
    return `<div class="sizes">
        <select id="size-list" aria-label="Tayyor o'lchamlar">${known < 0 ? `<option selected>${sizeName(now)}</option>` : ''}${list.map((v, i) => `<option value="${i}" ${i === known ? 'selected' : ''}>${sizeName(v)}</option>`).join('')}</select>
        ${step('width', 'Eni')}${step('height', "Bo'yi")}${o.kind === 'window' ? step('sill', 'Poldan') : ''}
        ${o.kind === 'door' && o.a === 'outside' ? '' : `<button type="button" data-act="match">${o.kind === 'window' ? 'Hamma romni shunday qilish' : 'Hamma ichki eshikni shunday qilish'}</button>`}
      </div>`;
  }
  function resize(want) {
    const it = selected();
    if (!it?.kind) return;
    const { id } = it;
    let got = null;
    edit(() => { got = resizeOpening(plan, input, design, id, want); return got; }, 'all');
    viewer.select(id);
    if (!got) toast("Bu o'lcham devorga sig'maydi.");
    else if (want.width && got.width < want.width - 0.005) toast(`Devorga ${metre(got.width)} m sig'di. Kengroq bo'lishi uchun uzunroq devor kerak.`);
    else if (want.height && got.height < want.height - 0.005) toast(`Shift 2,8 m, eng baland ${it.kind === 'window' ? 'rom' : 'eshik'} ${metre(got.height)} m bo'ladi.`);
  }
  /** Hammasini bir xil qilish: turi va o'lchami. */
  function matchAll(kind, type, size = null, entrance = false) {
    let n = 0;
    edit(() => { n = matchOpenings(plan, input, design, kind, type, size, entrance); return n; }, 'all');
    const all = design.openings.filter((o) => o.kind === kind && (kind === 'window' || (o.a === 'outside') === entrance)).length;
    toast(n ? `${n} ta ${kind === 'window' ? 'rom' : 'eshik'} o'zgardi.${n < all && kind === 'window' ? " Hammom va xizmat xonalariniki o'zicha qoldi." : ''}` : "Hech qaysi devorga sig'madi.");
    reveal();
    drawPanel();
  }
  function sizeAll(kind, [width, height]) {
    let [n, tight] = [0, 0];
    edit(() => {
      const skip = kind === 'window' ? ['bathroom', 'closet', 'boiler', 'laundry', 'stairs'] : ['stairs'];
      for (const o of [...design.openings]) {
        if (o.kind !== kind || (kind === 'door' && o.a === 'outside')) continue;
        if ([o.a, o.b].some((id) => skip.includes(plan.floors[o.floor].rooms.find((r) => r.id === id)?.type))) continue;
        const got = resizeOpening(plan, input, design, o.id, { width, height });
        if (got) n++;
        if (got && got.width < width - 0.005) tight++;
      }
      return n;
    }, 'all');
    toast(n ? `${n} ta ${kind === 'window' ? 'rom' : 'eshik'}: ${sizeName([width, height])}.${tight ? ` ${tight} tasiga joy tor, sig'adigani qo'yildi.` : ''}` : "Bu o'lcham sig'madi.");
    reveal();
    drawPanel();
  }
  function hangRadiators(type) {
    let n = 0;
    edit(() => { n = placeRadiators(plan, input, design, type); return n; }, 'items');
    toast(n ? `${n} ta ${ITEMS[type].name.toLowerCase()} osildi: avval rom tagiga.` : "Bo'sh joy topilmadi.");
    reveal();
    drawPanel();
  }
  const ENTRANCE = ['temirEshik', 'eshik', 'klassikEshik', 'tekisEshik', 'shishaEshik', 'balkonEshik'];
  const swaps = (it) => alternatives(it.type).filter((t) => it.a !== 'outside' || it.kind !== 'door' || [...ENTRANCE, 'ikkiEshik'].includes(t));
  /** Rom yoki eshiklarni tanlash: turi, o'lchami va uydagi har biri alohida. */
  function openingPicks(kind) {
    const types = Object.keys(ITEMS).filter((t) => ITEMS[t].place === kind);
    const roomOf = (o) => [o.b, o.a].map((id) => plan.floors[o.floor].rooms.find((r) => r.id === id)).find(Boolean);
    const list = design.openings.filter((o) => o.kind === kind && !(kind === 'door' && [o.a, o.b].some((id) => plan.floors[o.floor].rooms.find((r) => r.id === id)?.type === 'stairs')));
    const many = plan.floors.length > 1;
    const inner = kind === 'window' ? types : types.filter((t) => t !== 'temirEshik');
    const used = (t, entrance) => { const l = list.filter((o) => kind === 'window' || (o.a === 'outside') === entrance); return l.length > 0 && l.every((o) => o.type === t); };
    const shelf = (names, entrance) => `<div class="shelf small">${names.map((t) => `<button type="button" class="ware" data-match="${kind}:${t}:${entrance ? 1 : ''}" aria-pressed="${used(t, entrance)}"><img src="assets/thumbs/${t}.webp" alt="" width="200" height="150" loading="lazy"><span>${ITEMS[t].name}</span></button>`).join('')}</div>`;
    return `<div class="wide"><h4>${kind === 'window' ? "Hamma romning turi" : 'Hamma ichki eshikning turi'}</h4>${shelf(inner, false)}</div>
      ${kind === 'door' ? `<div class="wide"><h4>Ko'cha eshigi</h4>${shelf(ENTRANCE, true)}</div>` : ''}
      <div class="wide"><h4>${kind === 'window' ? "Hamma romning o'lchami, eni x bo'yi" : "Hamma ichki eshikning o'lchami, eni x bo'yi"}</h4><div class="chips">${SIZE_LIST[kind].map((v, i) => `<button type="button" data-allsize="${kind}:${i}">${sizeName(v)}</button>`).join('')}</div>
        <p class="note-line">${kind === 'window' ? "Shift balandligi 2,8 m, shuning uchun eng baland rom 2,6 m bo'ladi. Devorga sig'masa, sig'adigan eng kengi qo'yiladi." : "Odatda xonaga 80-90 sm, hammomga 70 sm, kirishga 1 m va undan keng eshik qo'yiladi."}</p></div>
      <div class="wide"><h4>Har birini alohida</h4><div class="chips">${list.map((o) => `<button type="button" data-goto="${o.id}">${o.a === 'outside' && kind === 'door' ? "Ko'cha eshigi" : roomOf(o)?.name ?? ''}${many ? `, ${o.floor + 1}-qavat` : ''}: ${sizeName([o.width, o.height])}</button>`).join('')}</div>
        <p class="note-line">Bossangiz, o'sha joyga olib boradi. Pastdagi oynadan eni, bo'yi va turini o'zgartirasiz.</p></div>`;
  }
  /** Tanlangan rom yoki eshik oldiga olib boradi. */
  function goTo(id) {
    const o = design.openings.find((v) => v.id === id);
    if (!o) return;
    reveal();
    const f = plan.floors[o.floor];
    const room = f.rooms.find((r) => r.id === o.b) ?? f.rooms.find((r) => r.id === o.a);
    hooks.onView('walk', o.floor);
    viewer.enter(room.id);
    viewer.select(id);
    viewer.lookAt(id);
    stage.scrollIntoView({ block: 'nearest' });
  }

  function drawSelection() {
    const it = selected();
    const el = $('selection');
    el.hidden = !it;
    if (it) stopShow();
    stage.classList.toggle('has-selection', Boolean(it));
    if (!it) return;
    const def = ITEMS[it.type];
    const opening = Boolean(it.kind);
    const turn = !opening && def.place !== 'wall';
    el.innerHTML = `
      <strong>${it.a === 'outside' && it.base ? "Ko'cha eshigi" : def.name}</strong>
      <span class="actions">
        <button type="button" data-act="swap" aria-expanded="${state.swap}">Almashtirish</button>
        ${turn ? '<button type="button" data-act="rotate">Burish</button>' : ''}
        ${opening ? '' : '<button type="button" data-act="copy">Nusxa</button>'}
        ${it.base ? '' : '<button type="button" data-act="remove" class="danger">O\'chirish</button>'}
        <button type="button" data-act="close">Yopish</button>
      </span>
      ${opening && !state.swap ? sizeBox(it) : ''}
      ${state.swap ? '' : shopLinks(it.type)}
      ${state.swap ? `<div class="swap" role="group" aria-label="O'rniga qo'yish">${swaps(it).map((t) => ware(t, 'swap')).join('')}</div>` : ''}
      ${state.swap || opening || ITEMS[it.type].fixed ? '' : swatches('item', COLORS.item, it.color, 'Buyum rangi')}`;
  }

  const ware = (value, what, t = value) => `
          <button type="button" class="ware" data-${what}="${value}"><img src="assets/thumbs/${t}.webp" alt="" width="200" height="150" loading="lazy"><span>${ITEMS[t].name}</span></button>`;

  function swap(type) {
    const it = selected();
    if (!it) return;
    const { id } = it;
    if (!edit(() => replaceItem(plan, input, design, id, type), it.kind ? 'house' : 'items')) {
      toast(`${ITEMS[type].name} bu joyga sig'maydi.`);
      return;
    }
    viewer.select(id);
    // Ro'yxat ochiq qoladi: ketma-ket bir nechtasini kiyib ko'rsa bo'ladi.
    state.swap = true;
    drawSelection();
    $('selection').querySelector('.ware')?.focus({ preventScroll: true });
    toast(`${ITEMS[type].name} qo'yildi.`);
  }

  /** Zinadan chiqish tugmasi faqat ikki qavatli uy ichida. */
  function drawClimb() {
    const el = $('climb');
    el.hidden = viewer.view.mode !== 'walk' || plan.floors.length < 2 || state.climbing;
    el.textContent = viewer.view.floor === 0 ? '2-qavatga chiqish' : '1-qavatga tushish';
  }

  function onKey(e) {
    const it = selected();
    if (e.key === 'Escape') viewer.select(null);
    else if (it && (e.key === 'Delete' || e.key === 'Backspace')) act('remove');
    else if (it && e.code === 'KeyR') act('rotate');
    else return;
    e.preventDefault();
  }

  function act(name) {
    const it = selected();
    if (name === 'undo') undo();
    else if (name === 'climb') viewer.takeStairs();
    else if (name === 'prev-work') showWork(state.work - 1);
    else if (name === 'next-work') showWork(state.work + 1);
    else if (name === 'next-step') nextStep();
    else if (name === 'furnish') furnish(false);
    else if (name === 'furnish-all') furnish(true);
    else if (name === 'skip') {
      remember();
      if (!design.style) applyStyle(plan, input, design, 'minimalizm', false);
      autoFurnish(plan, input, design);
      viewer.refresh('all');
      finishHouse('Uy tayyor. Endi istagan joyini o\'zgartirsangiz bo\'ladi.');
    } else if (name === 'rebuild') {
      remember();
      replaceDesign(scratchDesign(plan, input));
      state.panel = 'crew';
      showWork(-1);
      toast('Yer bo\'shatildi. Eski uyni "Bekor qilish" bilan qaytarsa bo\'ladi.');
    } else if (name === 'heat-view') {
      const { floor } = current();
      hooks.onView('top', floor);
      stage.scrollIntoView({ block: 'nearest' });
    } else if (name === 'style-outside') {
      state.outside = !state.outside;
      drawPanel();
      root.querySelector('[data-act="style-outside"]').focus({ preventScroll: true });
    } else if (name === 'prices-reset') {
      for (const k of Object.keys(prices)) delete prices[k];
      hooks.onPrices();
      drawPanel();
    } else if (name === 'report-copy') {
      const text = asText(report(plan, input, design, prices), title());
      (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('clipboard'))).then(
        () => toast("Hisobot nusxalandi. Telegram yoki eslatmaga qo'ying."),
        () => toast("Brauzer nusxalashga ruxsat bermadi. \"Excel uchun yuklash\"ni bosing."),
      );
    } else if (name === 'report-csv') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([asCsv(report(plan, input, design, prices), prices)], { type: 'text/csv' }));
      a.download = 'uy-hisobot.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } else if (name === 'report-print') {
      document.getElementById('print').innerHTML = printable(plan, input, design, prices, title());
      window.print();
    } else if (name === 'show-work') {
      if (state.playing) stopShow();
      else playWork(atEnd() ? 0 : state.step);
    } else if (name === 'match') {
      if (it?.kind) matchAll(it.kind, it.type, { width: it.width, height: it.height, sill: it.sill });
    } else if (name === 'spread') {
      const { wall, finish } = design.rooms[state.room];
      edit(() => {
        for (const { room } of allRooms()) if (room.type !== 'bathroom') Object.assign(design.rooms[room.id], { wall, finish });
        return true;
      }, 'house');
      toast("Hammomdan boshqa hamma xona bo'yaldi.");
    }
    else if (name === 'stairs') {
      hooks.onView('walk', current().floor);
      viewer.takeStairs();
    }
    else if (name === 'close') viewer.select(null);
    else if (name === 'surat') {
      surat.set(!surat.isOn());
      syncSurat();
      if (surat.isOn() && viewer.view.mode === 'top') hooks.onView('outside', 0);
      viewer.select(null);
    } else if (name === 'photo' && stage.classList.contains('photo-on')) surat.save();
    else if (name === 'photo') {
      const a = document.createElement('a');
      a.href = viewer.picture();
      a.download = 'uy-loyiha.png';
      a.click();
    } else if (name === 'full') {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => toast('Katta ekran ochilmadi.'));
      else toast('Bu brauzerda katta ekran yo\'q.');
    } else if (name === 'reset') {
      remember();
      replaceDesign(createDesign(plan, input));
      toast('Hammasi boshidagi holatga qaytdi. "Bekor qilish" bilan qaytarsa bo\'ladi.');
    } else if (name === 'enter') {
      const id = state.room;
      hooks.onView('walk', current().floor);
      viewer.enter(id);
    } else if (!it) return;
    else if (name === 'swap') {
      state.swap = !state.swap;
      drawSelection();
      if (state.swap) viewer.warm(alternatives(it.type).filter((t) => !['window', 'door'].includes(ITEMS[t].place)));
      $('selection').querySelector('[data-act="swap"]').focus({ preventScroll: true });
    } else if (name === 'rotate') {
      if (it.kind || ITEMS[it.type].place === 'wall') return;
      if (!edit(() => rotateItem(plan, input, design, it.id), 'items')) toast('Burishga joy yetmaydi.');
      else viewer.select(it.id);
    } else if (name === 'remove') {
      if (!edit(() => removeItem(design, it.id), it.kind ? 'house' : 'items')) toast("Rejadagi eshik o'chirilmaydi: xonaga kirib bo'lmay qoladi.");
      viewer.select(null);
    } else if (name === 'copy' && !it.kind) {
      const copy = edit(() => duplicate(it), 'items');
      if (copy) viewer.select(copy.id);
      else toast('Nusxa uchun joy yetmaydi.');
    }
  }

  const title = () => `Uy loyihasi: ${plan.name}, ${number(plan.house.w * plan.house.d * plan.floors.length)} m²`;

  /** Narx yozilganda: bo'sh qoldirilsa, taxminiysi qaytadi. */
  function setPrice(key, value) {
    const v = Number(value.replace(/[^\d]/g, ''));
    if (v > 0) prices[key] = v;
    else delete prices[key];
    hooks.onPrices();
    drawPanel();
  }

  function setStyle(id) {
    edit(() => applyStyle(plan, input, design, id, state.outside), 'all');
    toast(building() ? `${STYLES[id].name} tanlandi. Keyingi bosqichlarda ranglar shunday chiqadi.` : `${STYLES[id].name} uslubi qo'yildi.`);
    drawPanel();
    root.querySelector(`[data-style="${id}"]`)?.focus({ preventScroll: true });
  }

  function duplicate(it) {
    const def = ITEMS[it.type];
    if (def.place === 'wall') {
      const room = roomAt(plan.floors[it.floor], it.x, it.y);
      const side = { 0: 'n', 90: 'w', 180: 's', 270: 'e' }[it.rot];
      const made = addItem(plan, input, design, it.type, { floor: it.floor, room, side, t: side === 'n' || side === 's' ? it.x : it.y });
      if (made) made.color = it.color;
      return made;
    }
    const moved = { ...it, id: `in${design.next++}`, x: it.x + 0.5, y: it.y + 0.5 };
    const pos = it.floor < 0
      ? clampToYard(moved, plan, input) ?? clampToYard({ ...moved, x: it.x - 0.5, y: it.y - 0.5 }, plan, input)
      : clampToRoom(moved, roomAt(plan.floors[it.floor], it.x, it.y));
    if (!pos) return null;
    Object.assign(moved, pos);
    design.items.push(moved);
    return moved;
  }

  // ---------- Ustalar ----------

  const crewRoom = () => {
    const { room: type } = WORKS[state.work];
    const now = current();
    const fits = (r) => (type === 'living' ? !['bathroom', 'closet', 'stairs'].includes(r.type) : r.type === type);
    return fits(now.room) ? now : allRooms().find((r) => r.room.type === type) ?? now;
  };
  /** Odam uyni hali qurib bo'lmagan. */
  const building = () => design.built < WORKS.length;
  /** Ko'rsatiladigan bosqich. Bitgan holi: qurilayotganda faqat shu ish tugagan holat. */
  const steps = () => (state.work < 0 ? [] : stepsOf(plan, design, state.work));
  const atEnd = () => state.step >= steps().length - 1;
  /** [bosqich, qadam]: oxirgi qadam - shu ish bitgan holat. */
  function lookAt() {
    const now = steps()[state.step];
    if (!now) return [state.work, null];
    if (now.id) return [state.work, now.id];
    return [building() ? (state.work === WORKS.length - 1 ? state.work : state.work + 0.5) : state.work === WORKS.length - 1 ? null : state.work + 0.5, null];
  }
  /** Ishning shu qadamini ko'rsatadi. */
  function showStep(i, quiet = false) {
    state.step = Math.min(steps().length - 1, Math.max(0, i));
    viewer.setWork(...lookAt(), quiet);
    if (steps()[state.step].id === 'zina') viewer.faceStairs();
    drawCrew();
  }
  function stopShow() {
    if (!state.playing) return;
    clearTimeout(state.playing);
    state.playing = null;
    drawCrew();
  }
  /** Usta ishini boshidan oxirigacha o'zi ko'rsatib chiqadi. */
  function playWork(from = 0) {
    clearTimeout(state.playing);
    const next = () => {
      state.playing = null;
      if (state.panel !== 'crew' || state.work < 0) return;
      const last = state.step + 1 >= steps().length - 1;
      if (!last) state.playing = setTimeout(next, 4200);
      showStep(state.step + 1, !last);
    };
    state.playing = setTimeout(next, 4200);
    showStep(from);
  }
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Santexnik va mebelchi ishi ko'rinishi uchun uy bo'm-bo'sh bo'lsa, tayyor to'plam qo'yiladi. */
  function prepareWork(w) {
    if (!building() || state.work !== design.built) return;
    const mine = { santexnik: isPlumbing, mebel: (t) => ITEMS[t].place !== 'yard' && !isPlumbing(t) }[w?.id];
    if (!mine || design.items.some((i) => i.floor >= 0 && mine(i.type) && ITEMS[i.type].place === 'floor')) return;
    const before = JSON.stringify(design);
    if (!autoFurnish(plan, input, design, null, mine)) return;
    state.history.push(before);
    syncUndo();
    viewer.refresh('items');
    changed();
    toast(`Tayyor ${w.id === 'mebel' ? 'mebel' : 'santexnika'} qo'yildi. Bosib almashtirsangiz yoki "Bekor qilish"ni bossangiz bo'ladi.`);
  }

  /** Uyni shu usta ishlayotgan paytiga o'tkazadi va ishi ko'rinadigan joyga olib boradi. */
  function showWork(index) {
    state.work = Math.min(WORKS.length - 1, Math.max(design.built < 0 ? -1 : 0, building() ? Math.min(index, design.built) : index));
    clearTimeout(state.playing);
    state.playing = null;
    state.step = 0;
    const w = WORKS[state.work];
    prepareWork(w);
    // Avval ish bitgan holat: kamera keyin qo'yiladigan jihoz ichida qolmasin
    if (w?.view === 'walk') {
      state.step = steps().length - 1;
      viewer.setWork(...lookAt(), true);
    } else viewer.setWork(...lookAt());
    if (building() && state.work === STEP.hovli && autoFurnish(plan, input, design, null, (t) => ITEMS[t].place === 'yard')) {
      viewer.refresh('items');
      changed();
    }
    if (!w || w.view === 'outside') hooks.onView('outside', 0);
    else {
      const { floor, room } = crewRoom();
      hooks.onView('walk', floor);
      viewer.enter(room.id);
      state.step = 0;
      viewer.setWork(...lookAt());
    }
    if (w && !calm()) playWork();
    drawPanel();
  }
  /** Shu bosqich tugadi, keyingi usta keladi. */
  function nextStep() {
    design.built = Math.max(design.built, state.work + 1);
    changed();
    if (building()) {
      showWork(state.work + 1);
      stage.scrollIntoView({ block: 'nearest' });
    } else finishHouse('Uyingiz bitdi. Endi istagan joyini o\'zgartirsangiz bo\'ladi.');
  }
  function finishHouse(message) {
    design.built = WORKS.length;
    changed();
    surat.set(true);
    syncSurat();
    openPanel('add');
    hooks.onView('outside', 0);
    toast(message);
  }
  /** Xonani tayyor to'plam bilan jihozlaydi. */
  function furnish(everywhere) {
    const only = WORKS[state.work]?.id === 'santexnik' ? isPlumbing : building() ? (t) => ITEMS[t].place !== 'yard' : () => true;
    const rooms = everywhere ? null : state.room;
    if (edit(() => autoFurnish(plan, input, design, rooms, only), 'items')) toast('Jihozlandi. Narsani bosib, surish yoki almashtirish mumkin.');
    else toast("Qo'shadigan joy yoki narsa qolmadi.");
    drawPanel();
  }
  function drawCrew() {
    const on = state.panel === 'crew';
    $('crew').hidden = !on;
    stage.classList.toggle('has-crew', on);
    if (!on) return;
    if (state.work < 0) {
      $('crew').hidden = true;
      return;
    }
    $('crew-name').innerHTML = `<b>${state.work + 1}. ${WORKS[state.work].name}</b><small>${WORKS[state.work].job}</small>`;
    const list = steps();
    const now = list[state.step];
    $('crew-steps').innerHTML = list.map((s, i) => `<button type="button" data-step="${i}" aria-current="${i === state.step ? 'step' : 'false'}" class="${i <= state.step ? 'done' : ''}" aria-label="${i + 1}-qadam: ${s.name}"></button>`).join('');
    $('crew-say').innerHTML = `<b>${state.step + 1}/${list.length}. ${now.name}</b><span>${now.text}</span>`;
    root.querySelector('[data-act="show-work"]').textContent = state.playing ? "To'xtatish" : atEnd() ? "Boshidan ko'rish" : 'Davom ettirish';
    for (const b of root.querySelectorAll('.process [data-step]')) b.setAttribute('aria-current', Number(b.dataset.step) === state.step ? 'step' : 'false');
    root.querySelector('[data-act="prev-work"]').disabled = state.work === 0;
    root.querySelector('[data-act="next-work"]').disabled = state.work === (building() ? design.built : WORKS.length - 1);
  }

  const picture = (name, value, on, src, label) => `
    <button type="button" class="ware" data-choice="${name}" data-value="${value}" aria-pressed="${on}"><img src="${src}" alt="" width="200" height="150"><span>${label}</span></button>`;
  const dry = Object.fromEntries(Object.entries(FLOORS).filter(([, f]) => !f.wet));
  const wet = Object.entries(FLOORS).filter(([, f]) => f.wet);
  const tones = (name, tile, tone) => {
    const now = toneOf(tile, tone);
    return `<div class="shelf small">${Object.entries(TILES[tile].tones).map(([id, t]) => picture(name, id, id === now, tileIcon(tile, id), t.name)).join('')}</div>`;
  };
  /** Hammom devori: turi, rangi, choki va yuzasi. */
  const wallTiles = (style) => `
    <div class="wide"><h4>Devor kafeli turi</h4><div class="shelf small">${Object.entries(TILES).map(([id, t]) => picture('tile', id, id === style.tile, tileIcon(id), t.name)).join('')}</div>
      <p class="note-line">${TILE_NOTES[style.tile]}</p></div>
    <div class="wide"><h4>Devor kafeli rangi</h4>${TILES[style.tile].tint ? swatches('wall', COLORS.wall, style.wall, 'Kafel rangi') : tones('tone', style.tile, style.tone)}</div>
    <div><h4>Yuzasi</h4>${choices('surface', SURFACES, style.surface)}</div>
    <div><h4>Chok (zatirka) rangi</h4>${choices('grout', GROUTS, style.grout)}</div>`;
  const floorTiles = (style) => `
    <div class="wide"><h4>Pol kafeli turi</h4><div class="shelf small">${wet.map(([id, f]) => (f.tile ? picture('floor', id, id === style.floor, tileIcon(f.tile), f.name)
    : `<button type="button" class="ware" data-choice="floor" data-value="${id}" aria-pressed="${id === style.floor}"><i class="photo" style="background-color:${f.color};background-image:url(assets/textures/${f.texture}.webp)"></i><span>${f.name}</span></button>`)).join('')}</div>
      ${FLOORS[style.floor].tile ? `<p class="note-line">${TILE_NOTES[FLOORS[style.floor].tile]}</p>` : ''}</div>
    ${FLOORS[style.floor].tile ? `<div class="wide"><h4>Pol kafeli rangi</h4>${tones('floorTone', FLOORS[style.floor].tile, style.floorTone)}</div>` : ''}`;

  const facts = (rows) => `<dl class="facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  /** Santexnika do'koni: har bir mol, qayerga qo'yilishi va nimaga e'tibor berish kerakligi. */
  const heatPicks = () => {
    const h = design.house;
    const many = plan.floors.length > 1;
    const piped = h.heat === 'suvli' || h.heat === 'elektr';
    const rows = piped ? heatTable(plan, design) : [];
    const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
    return `<div class="wide heat"><h4>Isitish</h4>${choices('heat', HEATS, h.heat)}
      ${h.heat === 'suvli' ? `<h4>Quvurlar oralig'i</h4>${choices('heatStep', HEAT_STEPS, String(h.heatStep))}<p class="note-line">10 sm: hammom va rom yoni, eng issiq. 15 sm: ko'p xonaga mos. 20 sm: quvur kam ketadi, lekin issiq va sovuq joylari seziladi.</p>` : ''}
      ${piped ? `<h4>Qaysi xonalarda</h4><div class="chips">${allRooms().filter((r) => warmable(r.room)).map(({ floor, room }) => `<button type="button" data-warm="${room.id}" aria-pressed="${isWarm(design, room)}">${room.name}${many ? `, ${floor + 1}-qavat` : ''}</button>`).join('')}</div>` : ''}
      ${rows.length ? `<table class="cost"><thead><tr><th scope="col">Xona</th><th scope="col">Qator</th>${h.heat === 'suvli' ? '<th scope="col">Kontur</th>' : ''}<th scope="col">${h.heat === 'suvli' ? 'Quvur' : 'Kabel'}</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><th scope="row">${r.room.name}</th><td>${r.rows}</td>${h.heat === 'suvli' ? `<td>${r.loops}</td>` : ''}<td>${number(r.length)} m</td></tr>`).join('')}</tbody>
        <tfoot><tr class="sum"><th scope="row">Jami</th><td>${sum('rows')}</td>${h.heat === 'suvli' ? `<td>${sum('loops')}</td>` : ''}<td>${number(sum('length'))} m</td></tr></tfoot></table>
        <div class="actions"><button type="button" data-act="heat-view">Quvurlarni tepadan ko'rish</button></div>
        <p class="note-line">${h.heat === 'suvli' ? "Qizil: issiq suv borishi, ko'k: sovib qaytishi. Metriga xonadan kollektorgacha bo'lgan yo'l ham kirgan." : "Mat faqat ochiq polga yotqiziladi, har xonada alohida termostat bo'ladi. Elektr ko'proq sarflanadi: asosiy isitishga emas, hammomga qulay."}</p>` : ''}
      ${h.heat === 'radiator' ? `<h4>Butun uyga qaysi batareya</h4><div class="shelf small">${RADIATORS.map((t) => `<button type="button" class="ware" data-radiator="${t}" aria-pressed="${design.items.some((i) => i.type === t)}"><img src="assets/thumbs/${t}.webp" alt="" width="200" height="150" loading="lazy"><span>${ITEMS[t].name}</span></button>`).join('')}</div>
        <h4>Har xonaga nechta seksiya</h4><table class="cost"><thead><tr><th scope="col">Xona</th><th scope="col">Maydoni</th><th scope="col">Quvvati</th><th scope="col">Alyuminiy seksiya</th></tr></thead>
        <tbody>${allRooms().filter((r) => !['stairs', 'closet'].includes(r.room.type)).map(({ floor, room }) => { const a = room.w * room.d; return `<tr><th scope="row">${room.name}${many ? `, ${floor + 1}-qavat` : ''}</th><td>${number(a)} m²</td><td>${number(Math.ceil(a) * 100)} W</td><td>${Math.ceil((a * 100) / 180)}</td></tr>`; }).join('')}</tbody></table>
        <p class="note-line">Hisob: 1 m² ga 100 W, bitta seksiya 180 W. Burchak xona yoki katta romli xonaga 20-30% ko'proq oling. Aniq hisobni isitish ustasi qiladi.</p>` : ''}</div>`;
  };
  /** Devor ashyosi: turi, tushuntirishi va shu uyga solishtirish. */
  const wallPicks = () => {
    const kind = design.house.wallKind;
    const w = WALLS[kind];
    const cm = (v) => tidy(v * 100);
    return `<div class="wide"><h4>Devor nimadan bo'lsin</h4><div class="shelf small">${Object.entries(WALLS).map(([id, v]) => picture('wallKind', id, id === kind, wallIcon(id), v.name)).join('')}</div></div>
      <div class="wide"><h4>${w.name}, ${w.size.map(cm).join('x')} sm</h4><p>${w.what}</p>${facts([['Yaxshi tomoni', w.good], ['Kamchiligi', w.bad], ['Qayerga', w.use]])}</div>
      <div class="wide scroll"><h4>Shu uyga solishtirish</h4><table class="cost"><thead><tr><th scope="col">Ashyo</th><th scope="col">Dona</th><th scope="col">Material va ish, so'm</th><th scope="col">Og'irligi</th><th scope="col">Issiq saqlashi</th></tr></thead>
        <tbody>${compareWalls(plan, design, prices).map((c) => `<tr ${c.kind === kind ? 'class="on"' : ''}><th scope="row">${WALLS[c.kind].name}</th><td>${number(c.count)}</td><td>${money(c.cost, '')}</td><td>${number(c.weight)} t</td><td>${tidy(warmth(c.kind))} barobar</td></tr>`).join('')}</tbody></table>
        <p class="note-line">Issiq saqlashi pishiq g'ishtga nisbatan. ${FRAME_NOTE}</p></div>`;
  };
  const plumbingPicks = () => `${heatPicks()}
    <div class="wide actions"><button type="button" data-act="furnish">Shu xonaga tayyor to'plam</button></div>
    <div class="wide"><h4>Kran va dush rangi</h4>${choices('tap', TAPS, design.house.tap)}</div>
    ${PLUMBING.map((g) => `<div class="wide"><h4>${g.name}</h4><div class="goods">${g.items.map((t) => {
    const p = PRODUCTS[t];
    return `<article class="good">
          <img src="assets/thumbs/${t}.webp" alt="" width="200" height="150" loading="lazy">
          <div><h5>${ITEMS[t].name}</h5><p>${p.what}</p>
            <button type="button" data-add="${t}">Shu xonaga qo'yish</button>
            <details><summary>Qayerga va qanday qo'yiladi</summary>${facts([['Joyi', p.where], ['Nima kerak', p.need], ['Yaxshi tomoni', p.good], ['Kamchiligi', p.bad]])}</details></div>
        </article>`;
  }).join('')}</div></div>`).join('')}`;
  /** Ustaga xos qo'shimcha maslahatlar. */
  const EXTRA = {
    santexnik: [['Quvur turlari', PIPES], ['Qozonxona talablari', BOILER_RULES], ['Tyopliy pol qatlamlari', WARM_FLOOR]],
    hovli: [['Garaj, basseyn va hovli qoidalari', YARD_RULES]],
    kafel: [['Qayerga qanday kafel', TILE_RULES]],
  };

  /** Xonadagi jihozlar va ularning o'rniga qo'yiladiganlari. */
  function fittings(test) {
    const { floor, room } = current();
    const list = design.items.filter((i) => i.floor === floor && roomAt(plan.floors[floor], i.x, i.y) === room && test(i.type));
    return list.map((i) => `<div class="wide"><h4>${ITEMS[i.type].name} o'rniga</h4>
      <div class="shelf small">${alternatives(i.type).map((t) => ware(`${i.id}:${t}`, 'fit', t)).join('')}</div></div>`).join('');
  }
  function fit(value) {
    const [id, type] = value.split(':');
    if (!edit(() => replaceItem(plan, input, design, id, type), 'items')) toast(`${ITEMS[type].name} bu joyga sig'maydi.`);
    else {
      toast(`${ITEMS[type].name} qo'yildi.`);
      drawPanel();
    }
  }

  /** Hovli: tayyor landshaft, yo'lak, gazon va bitta-bitta qo'shiladigan narsalar. */
  const yardPicks = () => {
    const h = design.house;
    const shelf = (group) => `<div class="shelf small">${Object.keys(ITEMS).filter((t) => ITEMS[t].group === group).map((t) => ware(t, 'add')).join('')}</div>`;
    return `<div class="wide"><h4>Tayyor landshaft</h4><div class="gardens">${Object.entries(GARDENS).map(([id, g]) => `<button type="button" data-garden="${id}" aria-pressed="${id === design.garden}"><b>${g.name}</b>${g.about}</button>`).join('')}</div>
        <p class="note-line">Tanlasangiz, hovlidagi narsalar shu uslubda qaytadan joylashadi. Garaj va basseyn formada belgilangan bo'lsa, joyida qoladi.</p></div>
      <div class="wide"><h4>Yo'lak va mashina yo'li</h4><div class="shelf small">${Object.entries(PATHS).map(([id, p]) => `<button type="button" class="ware" data-choice="path" data-value="${id}" aria-pressed="${id === h.path}"><i class="photo" style="background-color:${p.color};background-image:url(assets/textures/${p.texture}.webp)"></i><span>${p.name}</span></button>`).join('')}</div></div>
      <div class="wide"><h4>Maysa</h4>${choices('lawn', LAWNS, h.lawn)}</div>
      <div class="wide"><h4>Garaj va basseyn</h4>${shelf('garage')}</div>
      <div class="wide"><h4>Hovliga qo'shish</h4>${shelf('yard')}<p class="hint">Turgan narsani 3D oynada bosing: surish, burish yoki almashtirish mumkin.</p></div>`;
  };
  function setGarden(id) {
    edit(() => applyGarden(plan, input, design, id), 'items');
    if (viewer.view.mode !== 'outside') hooks.onView('outside', 0);
    toast(`${GARDENS[id].name} hovli tayyor.`);
    drawPanel();
    root.querySelector(`[data-garden="${id}"]`)?.focus({ preventScroll: true });
  }

  // ---------- Nima yetishmaydi? ----------

  let lacks = [];
  function readyPanel() {
    const groups = audit(plan, input, design);
    const n = missing(groups);
    lacks = groups.flatMap((g) => g.rows).filter((r) => !r.ok);
    const button = (r) => {
      const i = lacks.indexOf(r);
      return `<button type="button" data-lack="${i}" aria-label="${r.name}: ${r.want ? "rejaga qo'shish" : "qo'shish"}">${r.want ? "Rejaga qo'shish" : r.heat ? 'Isitishni tanlash' : "Qo'shish"}</button>`;
    };
    return `<h3>${n ? `Uyingizga yana ${n} ta narsa kerak` : "Hammasi bor, uyingiz to'liq"}</h3>
      <p>Yashashga tayyor uyda odatda bo'ladigan narsalar. Keraksizini shundayligicha qoldiring.</p>
      <div class="ready">${groups.map((g) => {
    const good = g.rows.filter((r) => r.ok);
    return `<section><h4>${g.name}</h4><ul>${g.rows.filter((r) => !r.ok).map((r) => `<li><span><b>${r.name}${r.optional ? ', xohlasangiz' : ''}</b>${r.why}</span>${button(r)}</li>`).join('')}</ul>
        ${good.length ? `<p class="have">Bor: ${good.map((r) => r.name.toLowerCase()).join(', ')}.</p>` : ''}</section>`;
  }).join('')}</div>`;
  }
  function fixLack(i) {
    const r = lacks[i];
    if (!r) return;
    if (r.want) {
      hooks.onWant(...r.want);
      return;
    }
    if (r.heat) {
      design.house.heat = 'suvli';
      edit(() => true, 'house');
    } else {
      const at = r.add.room ? allRooms().find((v) => v.room.id === r.add.room) : current();
      let done = null;
      edit(() => {
        for (const t of r.add.types) {
          done = addItem(plan, input, design, t, { floor: at.floor, room: at.room });
          if (done) break;
        }
        return done;
      }, 'items');
      toast(done ? `${ITEMS[done.type].name} qo'yildi.` : `${r.name}: bo'sh joy topilmadi. Avval biror narsani suring yoki olib tashlang.`);
    }
    drawPanel();
    ($('panel-body').querySelector(`[data-lack="${Math.min(i, lacks.length - 1)}"]`) ?? $('panel-body').querySelector('h3')).focus?.({ preventScroll: true });
  }

  /** Usta bilan kelishiladigan tanlovlar. */
  function crewChoices() {
    const { room } = current();
    const style = design.rooms[room.id];
    const h = design.house;
    const bath = room.type === 'bathroom';
    const shelf = (test) => `<div class="shelf small">${Object.keys(ITEMS).filter(test).map((t) => ware(t, 'add')).join('')}</div>`;
    const same = "<div class=\"actions\"><button type=\"button\" data-act=\"spread\">Hamma xonani shunday bo'yash</button></div>";
    return {
      gisht: wallPicks,
      tom: () => `<div><h4>Tom shakli</h4>${choices('roof', ROOFS, h.roof)}${h.roof === 'tekis' ? '' : `<h4>Tom qoplamasi</h4>${choices('roofKind', ROOF_KINDS, h.roofKind)}`}</div><div><h4>Tom rangi</h4>${swatches('roofColor', COLORS.roof, h.roofColor, 'Tom rangi')}</div>`,
      akfa: () => `<div><h4>Rom rangi</h4>${swatches('frame', COLORS.frame, h.frame, 'Rom rangi')}</div>
        ${openingPicks('window')}
        <div class="wide"><h4>Yangi rom qo'shish</h4>${shelf((t) => ITEMS[t].place === 'window')}<p class="hint">Turgan romni 3D oynada bossangiz, o'lchamini o'zgartirish, almashtirish yoki surish mumkin.</p></div>`,
      elektrik: () => fittings((t) => ITEMS[t].place === 'ceiling') || `<div class="wide"><h4>Shu xonaga chiroq</h4>${shelf((t) => ITEMS[t].place === 'ceiling')}</div>`,
      santexnik: plumbingPicks,
      kafel: () => `${bath ? wallTiles(style) : ''}${floorTiles(style)}`,
      malyar: () => (bath ? "<p>Hammom devori kafel bo'ladi. Boshqa xonani tanlang.</p>"
        : `<div><h4>Devor rangi</h4>${swatches('wall', COLORS.wall, style.wall, 'Devor rangi')}</div><div><h4>Pardoz turi</h4>${choices('finish', FINISHES, style.finish)}</div>${same}`)
        + '<div class="wide"><h4>Butun uyni bitta uslubda qilish</h4><p>Hi-tech, klassika, loft va boshqalar: rang, pol, kafel va mebel birga tanlanadi.</p><div class="actions"><button type="button" data-panel="style">Remont turini tanlash</button></div></div>',
      pol: () => `<div><h4>Pol turi</h4>${choices('floor', dry, style.floor)}</div><p class="wide">Laminat quruq xonaga: 32-33 sinf, qalinligi 8-12 mm. Hammom va oshxonaga kafel yaxshi.</p>`,
      eshik: () => `<div><h4>Eshik rangi</h4>${swatches('door', COLORS.door, h.door, 'Eshik rangi')}</div>
        ${openingPicks('door')}
        ${plan.floors.length > 1 ? `<div><h4>Zinapoyalar</h4>${choices('step', STEPS, design.stairs.step)}</div><div><h4>Tutqich va panjara</h4>${choices('rail', RAILS, design.stairs.rail)}</div>` : ''}`,
      fasad: () => `<div><h4>Qoplama</h4>${choices('facade', FACADES, h.facade)}</div><div><h4>Rangi</h4>${swatches('facadeColor', COLORS.facade, h.facadeColor, 'Tashqi devor rangi')}</div>`,
      mebel: () => `<div class="wide actions"><button type="button" data-act="furnish">Shu xonani jihozlab ber</button><button type="button" data-act="furnish-all">Butun uyni jihozlab ber</button></div>
        <div class="wide"><h4>O'zim tanlayman</h4><div class="chips">${GROUPS.filter((g) => !['trend', 'opening', 'bath', 'boiler', 'garage', 'yard'].includes(g.id)).map((g) => `<button type="button" data-shelf="${g.id}" aria-pressed="${g.id === state.shelf}">${g.name}</button>`).join('')}</div>${shelf((t) => ITEMS[t].group === state.shelf)}</div>
        ${fittings((t) => /garnitur|shkaf|stenka|tvTumba|tvReyka|vitrina|javon/i.test(t) && ITEMS[t].place === 'floor')}`,
      hovli: yardPicks,
    }[WORKS[state.work].id]?.() ?? '';
  }

  /** Qurilishning eng boshi: bo'sh yer. */
  const startPanel = () => `
    <h3>Yer tayyor, uyni o'zingiz quring</h3>
    <p>Poydevordan hovligacha ${WORKS.length} qadam. Har qadamda tomni, romni, kafelni, rangni o'zingiz tanlaysiz va uy ko'z oldingizda ko'tariladi. Oq chiziqlar xonalar o'rni. Boshqa reja kerak bo'lsa, tepadan tanlang.</p>
    <div class="actions"><button type="button" class="main" data-act="next-step">Qurishni boshlash</button><button type="button" data-act="skip">Tayyor uyni ko'rsat</button></div>
    <div class="actions"><button type="button" data-panel="style">Remont turini tanlash</button><button type="button" data-page="tartib">Nimadan boshlanadi, qaysi ustalar kerak</button></div>`;

  function crewPanel() {
    if (state.work < 0) return startPanel();
    const w = WORKS[state.work];
    const picks = crewChoices();
    const rows = bill(plan, design, w.id, input);
    const time = crewTime(w.id, rows);
    const list = (items) => `<ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`;
    return `
      <ol class="works">${WORKS.map((v, i) => `<li><button type="button" data-work="${i}" aria-pressed="${i === state.work}" ${building() && i > design.built ? 'disabled' : ''}><b>${i + 1}</b>${v.name}</button></li>`).join('')}</ol>
      <h3>${w.name}<span>${w.job}</span></h3>
      ${building() ? `<div class="actions"><button type="button" class="main" data-act="next-step">${WORKS[state.work + 1] ? `Bo'ldi, keyingisi: ${WORKS[state.work + 1].name}` : 'Uy bitdi'}</button><button type="button" data-act="skip">Qolganini tayyor qilib ber</button></div>` : ''}
      <div class="crew-picks"><h4>Ish qanday ketadi</h4><ol class="process">${steps().map((s, i) => `<li><button type="button" data-step="${i}" aria-current="${i === state.step ? 'step' : 'false'}"><b>${s.name}</b>${s.text}</button></li>`).join('')}</ol><p class="note-line">Qadamni bossangiz, 3D oynada o'sha payti ko'rinadi.</p></div>
      ${picks ? `<div class="crew-picks">${w.view === 'walk' ? `<p class="hint">Xona: ${current().room.name}. Boshqasini 3D oynaning chap tepasidan tanlang.</p>` : ''}<div class="options">${picks}</div></div>` : ''}
      <div class="options crew-info">
        <div><h4>Nima ish qiladi</h4>${list(w.does)}</div>
        <div><h4>Ishni qabul qilishda qarang</h4>${list(w.check)}</div>
        <div class="wide"><h4>Sizning uyingizga qancha ketadi</h4>${rows.length ? costTable(rows, prices, total(rows, prices)) : "<p>Hali hech narsa tanlanmagan.</p>"}
          <p class="note-line">${time.people} kishi, taxminan ${time.days.join('-')} kun. Narxlar taxminiy, o'zingiznikini hisobotda yozasiz.</p>
          <div class="actions"><button type="button" data-report="${w.id}">Butun uy hisoboti</button></div></div>
        ${(EXTRA[w.id] ?? []).map(([name, rowsOf]) => `<div class="wide"><h4>${name}</h4>${facts(rowsOf)}</div>`).join('')}
      </div>`;
  }

  // ---------- Panellar ----------

  /** Ustalardan chiqilsa, uy yana bitgan holda ko'rinadi. */
  function openPanel(id) {
    state.panel = id;
    if (id !== 'crew') stopShow();
    if (id !== 'crew' && !building()) viewer.setWork(null);
    drawPanel();
  }

  function drawPanel() {
    if (state.panel === 'stairs' && plan.floors.length < 2) state.panel = 'add';
    for (const b of root.querySelectorAll('[data-panel]')) {
      b.setAttribute('aria-pressed', String(b.dataset.panel === state.panel));
    }
    // Qurilayotganda faqat keraklilari turadi
    for (const b of $('tabs').children) {
      const { panel } = b.dataset;
      b.hidden = building() ? !['crew', 'style', 'report'].includes(panel) : panel === 'stairs' && plan.floors.length < 2;
      if (panel === 'crew') b.textContent = building() ? 'Qurish' : 'Ustalar';
    }
    const body = $('panel-body');
    drawCrew();
    if (state.panel === 'add') {
      const types = Object.keys(ITEMS).filter((t) => (state.group === 'trend' ? ITEMS[t].trend : ITEMS[t].group === state.group));
      viewer.warm(types.filter((t) => !['window', 'door'].includes(ITEMS[t].place)));
      body.innerHTML = `
        <div class="chips">${GROUPS.map((g) => `<button type="button" data-group="${g.id}" aria-pressed="${g.id === state.group}">${g.name}</button>`).join('')}</div>
        <div class="shelf">${types.map((t) => ware(t, 'add')).join('')}</div>`;
    } else if (state.panel === 'room') {
      const { room } = current();
      const style = design.rooms[room.id];
      body.innerHTML = `
        <h3>${room.name}</h3>
        <div class="options">
          ${room.type === 'extra' ? `<div class="wide"><h4>Bu qanaqa xona bo'lsin</h4>${choices('use', USES, room.use)}</div>` : ''}
          ${room.type === 'bathroom' ? '' : `<div><h4>Devor rangi</h4>${swatches('wall', COLORS.wall, style.wall, 'Devor rangi')}</div>`}
          ${room.type === 'bathroom' ? '' : `<div><h4>Devor pardozi</h4>${choices('finish', FINISHES, style.finish)}</div>`}
          <div><h4>Quruq pol</h4>${choices('floor', dry, style.floor)}</div>
          ${room.type === 'bathroom' ? wallTiles(style) : ''}${floorTiles(style)}
        </div>
        <div class="actions"><button type="button" data-act="enter">Shu xonaga kirish</button></div>`;
    } else if (state.panel === 'yard') {
      body.innerHTML = `<h3>Hovli</h3><div class="options">${yardPicks()}</div>`;
    } else if (state.panel === 'ready') {
      body.innerHTML = readyPanel();
    } else if (state.panel === 'crew') {
      body.innerHTML = crewPanel();
    } else if (state.panel === 'report') {
      body.innerHTML = reportPanel(plan, input, design, { own: prices, page: state.page, open: state.open });
    } else if (state.panel === 'style') {
      const now = STYLES[design.style];
      body.innerHTML = `
        <h3>Remont turi</h3>
        <p>Uslubni bossangiz, butun uyning rangi, poli, kafeli, eshigi, krani va mebeli shunga moslanadi. Keyin har birini alohida o'zgartirsangiz bo'ladi.</p>
        <div class="styles">${Object.entries(STYLES).map(([id, s]) => `<button type="button" class="ware" data-style="${id}" aria-pressed="${id === design.style}"><img src="assets/styles/${id}.webp" alt="" width="480" height="320" loading="lazy"><span><b>${s.name}</b>${s.about}</span></button>`).join('')}</div>
        <div class="chips outside"><button type="button" data-act="style-outside" aria-pressed="${state.outside}">${state.outside ? "Tom va fasad ham o'zgaradi" : "Faqat ichkarisi o'zgaradi"}</button></div>
        ${now ? `<h4>${now.name}: nimaga e'tibor berish kerak</h4><ul class="tips">${now.tips.map((t) => `<li>${t}</li>`).join('')}</ul>` : ''}`;
    } else if (state.panel === 'stairs') {
      const st = design.stairs;
      body.innerHTML = `
        <div class="options">
          <div><h4>Zinapoyalar</h4>${choices('step', STEPS, st.step)}</div>
          <div><h4>Tutqich va panjara</h4>${choices('rail', RAILS, st.rail)}</div>
          <div><h4>Yo'lakcha gilam</h4>${choices('runner', RUNNERS, st.runner)}</div>
        </div>
        <div class="actions"><button type="button" data-act="stairs">Zinadan yurib ko'rish</button></div>`;
    } else {
      const h = design.house;
      body.innerHTML = `
        <div class="options">
          <div><h4>Tashqi devor</h4>${choices('facade', FACADES, h.facade)}${swatches('facadeColor', COLORS.facade, h.facadeColor, 'Tashqi devor rangi')}</div>
          <div><h4>Tom shakli</h4>${choices('roof', ROOFS, h.roof)}${h.roof === 'tekis' ? '' : `<h4>Tom qoplamasi</h4>${choices('roofKind', ROOF_KINDS, h.roofKind)}`}${swatches('roofColor', COLORS.roof, h.roofColor, 'Tom rangi')}</div>
          <div><h4>Akfa romlar</h4>${swatches('frame', COLORS.frame, h.frame, 'Rom rangi')}</div>
          <div><h4>Eshiklar</h4>${swatches('door', COLORS.door, h.door, 'Eshik rangi')}</div>
          ${openingPicks('window')}${openingPicks('door')}
        </div>
        <div class="actions"><button type="button" data-act="reset">Boshidagi holatga qaytarish</button></div>`;
    }
  }

  /** Rang yoki material tanlansa, natijasi ko'rinsin: shu ish bitgan holga o'tadi. */
  function reveal() {
    if (state.panel !== 'crew' || state.work < 0) return;
    stopShow();
    if (!atEnd()) showStep(steps().length - 1);
  }

  function setColor(name, value) {
    const it = selected();
    if (name === 'item') {
      if (!it || it.kind) return;
      const { id } = it;
      edit(() => { it.color = value; return true; }, 'items');
      viewer.select(id);
    } else if (name === 'wall') {
      edit(() => { design.rooms[state.room].wall = value; return true; }, 'house');
    } else {
      edit(() => { design.house[name] = value; return true; }, 'house');
    }
    if (name !== 'item') {
      reveal();
      drawPanel();
    }
  }

  function setChoice(name, value) {
    if (name === 'use') {
      edit(() => setUse(plan, input, design, state.room, value), 'items');
      renamed();
      toast(`Xona endi: ${USES[value].name}.`);
      drawPanel();
      return;
    }
    edit(() => {
      if (['floor', 'tile', 'finish', 'tone', 'floorTone', 'grout', 'surface'].includes(name)) design.rooms[state.room][name] = value;
      else if (Object.hasOwn(design.stairs, name)) design.stairs[name] = value;
      else {
        design.house[name] = name === 'heatStep' ? Number(value) : value;
        if (name === 'roofKind') design.house.roofColor = ROOF_KINDS[value].color;
        if (name === 'facade') design.house.facadeColor = FACADES[value].color;
      }
      if (name === 'heat') {
        // Batareya tanlansa, xonalarga osiladi. Boshqasiga o'tilsa, olib tashlanadi
        if (value === 'radiator') placeRadiators(plan, input, design, 'radiator');
        else design.items = design.items.filter((i) => !RADIATORS.includes(i.type));
      }
      return true;
    }, name === 'heat' ? 'all' : ['path', 'lawn'].includes(name) ? 'items' : 'house');
    reveal();
    drawPanel();
  }

  function setRoom(id) {
    if (state.room === id) return;
    state.room = id;
    $('room-select').value = id;
    surat.nudge();
    if (['room', 'crew'].includes(state.panel)) drawPanel();
  }

  function drawRooms() {
    const many = plan.floors.length > 1;
    const option = ({ room }) => `<option value="${room.id}">${room.name}</option>`;
    $('room-select').innerHTML = plan.floors.map((f, i) => {
      const list = allRooms().filter((r) => r.floor === i && r.room.type !== 'stairs').map(option).join('');
      return many ? `<optgroup label="${i + 1}-qavat">${list}</optgroup>` : list;
    }).join('');
    $('room-select').value = state.room;
  }

  // ---------- Hodisalar ----------

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.act) act(d.act);
    else if (d.step) {
      stopShow();
      showStep(Number(d.step));
      if (b.closest('.process')) stage.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
      else $('crew-steps').children[state.step].focus({ preventScroll: true });
    } else if (d.size) {
      const [key, by] = d.size.split(':');
      const it = selected();
      if (it) resize({ [key]: Math.round((it[key] + Number(by)) * 100) / 100 });
      root.querySelector(`[data-size="${d.size}"]`)?.focus({ preventScroll: true });
    } else if (d.match) {
      const [kind, type, entrance] = d.match.split(':');
      matchAll(kind, type, null, Boolean(entrance));
    } else if (d.allsize) {
      const [kind, i] = d.allsize.split(':');
      sizeAll(kind, SIZE_LIST[kind][i]);
    } else if (d.goto) goTo(d.goto);
    else if (d.radiator) hangRadiators(d.radiator);
    else if (d.add) add(d.add);
    else if (d.swap) swap(d.swap);
    else if (d.fit) fit(d.fit);
    else if (d.style) setStyle(d.style);
    else if (d.garden) setGarden(d.garden);
    else if (d.lack) fixLack(Number(d.lack));
    else if (d.warm) {
      edit(() => { design.rooms[d.warm].warm = !(design.rooms[d.warm].warm ?? true); return true; }, 'house');
      drawPanel();
      root.querySelector(`[data-warm="${d.warm}"]`)?.focus({ preventScroll: true });
    } else if (d.page || d.report) {
      if (d.page) state.page = d.page;
      if (d.report) {
        state.page = 'pul';
        state.open.add(d.report);
      }
      openPanel('report');
      (d.page ? root.querySelector(`[data-page="${d.page}"]`) : $('panel-body').querySelector('h3')).scrollIntoView({ block: 'nearest' });
    }
    else if (d.shelf) {
      state.shelf = d.shelf;
      drawPanel();
      root.querySelector(`[data-shelf="${d.shelf}"]`).focus({ preventScroll: true });
    }
    else if (d.work) {
      showWork(Number(d.work));
      root.querySelector(`[data-work="${state.work}"]`).focus({ preventScroll: true });
    } else if (d.panel) {
      if (d.panel === 'crew' && state.panel !== 'crew') {
        state.panel = 'crew';
        showWork(state.work);
      } else openPanel(d.panel);
    } else if (d.group) {
      state.group = d.group;
      drawPanel();
      root.querySelector(`[data-group="${d.group}"]`).focus({ preventScroll: true });
    } else if (d.color) setColor(d.color, d.value);
    else if (d.choice) setChoice(d.choice, d.value);
  });
  // Rang oynasi yopilganda bir marta yoziladi, shunda "Bekor qilish" bitta qadam bo'ladi.
  root.addEventListener('change', (e) => {
    if (e.target.matches('input[type="color"]')) setColor(e.target.dataset.color, e.target.value);
    if (e.target.dataset.price) setPrice(e.target.dataset.price, e.target.value);
    if (e.target.id === 'size-list') {
      const v = SIZE_LIST[selected()?.kind]?.[e.target.value];
      if (v) resize({ width: v[0], height: v[1] });
    }
    if (e.target.id === 'room-select') {
      const id = e.target.value; // qavat almashganda ro'yxat o'zgarib qoladi
      hooks.onView('walk', allRooms().find((r) => r.room.id === id).floor);
      viewer.enter(id);
    }
  });
  // Ochilgan bosqich qayta chizilganda ham ochiq qoladi
  root.addEventListener('toggle', (e) => {
    const id = e.target.dataset?.stage;
    if (id) state.open[e.target.open ? 'add' : 'delete'](id);
  }, true);
  for (const b of root.querySelectorAll('[data-move]')) {
    const off = () => viewer.hold(b.dataset.move, false);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      viewer.hold(b.dataset.move, true);
    });
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && viewer.hold(b.dataset.move, true));
    b.addEventListener('keyup', off);
    b.addEventListener('blur', off);
  }

  const TIPS = {
    outside: "Aylantirish uchun suring, yaqinlashtirish uchun g'ildirakni yoki ikki barmoqni ishlating. Hovlidagi narsani bosib tanlang.",
    top: "Narsani bosib tanlang, keyin surib joyini o'zgartiring. Xonani bossangiz, ranglari ochiladi.",
    walk: "Atrofga qarash uchun suring, yurish uchun strelkalarni bosing. Narsani bosib tanlang, keyin suring yoki almashtiring.",
  };

  return {
    viewer,
    /** PDF uchun rasmlar. Tugagach odam turgan joyga qaytadi. */
    async shoot(list, options) {
      stopShow();
      const hidden = root.hidden;
      root.hidden = false;
      const { room } = state;
      try {
        return await viewer.shoot(list, options);
      } finally {
        root.hidden = hidden;
        setRoom(room);
        if (building() || state.panel === 'crew') drawCrew();
      }
    },
    load(next) {
      ({ plan, input, design } = next);
      state.history = [];
      edits++;
      syncUndo();
      const rooms = plan.floors[0].rooms;
      state.room = rooms.find((r) => r.type === 'living').id;
      const site = building();
      if (site || state.work < 0) state.work = Math.max(site ? -1 : 0, Math.min(design.built, WORKS.length - 1));
      if (site) state.panel = 'crew';
      else if (state.panel === 'crew') state.panel = 'add';
      clearTimeout(state.playing);
      state.playing = null;
      state.step = 0;
      surat.set(!site);
      syncSurat();
      viewer.load(next, site ? state.work : null);
      drawRooms();
      drawSelection();
      if (site) showWork(state.work);
      else drawPanel();
    },
    show(mode, floor) {
      viewer.setMode(mode, floor);
      surat.nudge();
      const here = plan.floors[floor].rooms;
      if (!here.some((r) => r.id === state.room)) setRoom((here.find((r) => r.type === 'living') ?? here.find((r) => r.type === 'bedroom') ?? here[0]).id);
      $('pad').hidden = mode !== 'walk';
      drawClimb();
      $('tip').textContent = TIPS[mode];
      drawSelection();
    },
  };
}
