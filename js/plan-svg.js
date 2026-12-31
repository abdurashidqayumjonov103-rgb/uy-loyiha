// Rejani SVG matniga aylantiradi. Hamma o'lcham metrda.

import { yardPaths } from './garden.js';
import { footprint } from './geometry.js';

const n = (v) => String(Math.round(v * 1000) / 1000);
const escapeName = (v) => v.replace("'", '&#39;');
export const meters = (v) => (Math.round(v * 10) / 10).toFixed(1);

/** Matn xonaga sig'adigan shrift o'lchami. */
const fit = (text, width, max) => Math.min(max, (width - 0.2) / (text.length * 0.7));

function text(x, y, size, value, cls = '') {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" class="${cls}">${value}</text>`;
}

function roomLabel(room, base) {
  const { x, y, w, d, name, type } = room;
  const cx = x + w / 2;
  const cy = y + d / 2;
  const size = `${meters(w)} x ${meters(d)}`;

  // Tor va uzun yo'lakda yozuv yo'lak bo'ylab yoziladi.
  if (type === 'corridor') {
    const long = Math.max(w, d);
    const label = `${name}, ${size} m`;
    const s = Math.min(fit(label, long, base * 0.9), 0.7);
    const turn = d > w ? ` transform="rotate(-90 ${n(cx)} ${n(cy)})"` : '';
    return `<g${turn}>${text(cx, cy + s * 0.35, s, label)}</g>`;
  }
  const s1 = Math.min(fit(name, w, base), d / 3.6);
  const s2 = Math.min(fit(size, w, base * 0.85), d / 3.6);
  return text(cx, cy - s1 * 0.15, s1, name, `room-name on-${type}`) + text(cx, cy + s2 * 1.1, s2, size, `on-${type}`);
}

function stairLines({ x, y, w, d }) {
  const alongX = w > d;
  const count = Math.floor(Math.max(w, d) / 0.3);
  let path = '';
  for (let i = 1; i < count; i++) {
    path += alongX ? `M${n(x + i * 0.3)} ${n(y)}v${n(d)}` : `M${n(x)} ${n(y + i * 0.3)}h${n(w)}`;
  }
  return `<path d="${path}" class="stair-line"/>`;
}

function opening({ x, y, width, dir }, thick, cls) {
  const [w, h] = dir === 'h' ? [width, thick] : [thick, width];
  return `<rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" class="${cls}"/>`;
}

function doorSwing(door, target) {
  const { x, y, width: w, dir } = door;
  if (target.type === 'stairs') return '';
  if (dir === 'h') {
    const s = target.y + target.d / 2 > y ? 1 : -1;
    return `<path class="swing" d="M${n(x - w / 2)} ${n(y)}v${n(s * w)}A${n(w)} ${n(w)} 0 0 ${s > 0 ? 0 : 1} ${n(x + w / 2)} ${n(y)}"/>`;
  }
  const s = target.x + target.w / 2 > x ? 1 : -1;
  return `<path class="swing" d="M${n(x)} ${n(y - w / 2)}h${n(s * w)}A${n(w)} ${n(w)} 0 0 ${s > 0 ? 1 : 0} ${n(x)} ${n(y + w / 2)}"/>`;
}

/** pick: tanlangan xona manzili yoki rom/eshik id si. null bo'lmasa, hammasi bosiladigan bo'ladi. */
export function renderFloor(plan, floorIndex, { small = false, pick = null } = {}) {
  const { w, d } = plan.house;
  const floor = plan.floors[floorIndex];
  const base = Math.max(0.5, Math.min(w / 28, 1));
  const pad = small ? 0 : base * 2;

  const rooms = floor.rooms
    .map((r) => `<rect x="${n(r.x)}" y="${n(r.y)}" width="${n(r.w)}" height="${n(r.d)}" class="room room-${r.type}${pick && r.cell === pick ? ' picked' : ''}"${pick !== null && r.cell ? ` data-cell="${r.cell}"` : ''}/>`)
    .join('');
  const windows = floor.windows.map((v) => opening(v, 0.4, 'window')).join('');
  const doors = floor.doors.map((v) => opening(v, v.a === 'outside' ? 0.42 : 0.22, 'door')).join('');
  let body = `<rect width="${n(w)}" height="${n(d)}" class="walls"/>${rooms}${windows}${doors}`;

  if (pick !== null) {
    // Rom va eshik ingichka: barmoq tegadigan joyi kattaroq
    body += [...floor.windows, ...floor.doors].filter((v) => v.id).map((v) => {
      const [bw, bh] = v.dir === 'h' ? [Math.max(0.9, v.width), 0.9] : [0.9, Math.max(0.9, v.width)];
      return `<rect x="${n(v.x - bw / 2)}" y="${n(v.y - bh / 2)}" width="${n(bw)}" height="${n(bh)}" class="touch${v.id === pick ? ' picked' : ''}" data-open="${v.id}"/>`;
    }).join('');
  }
  if (!small) {
    const byId = new Map(floor.rooms.map((r) => [r.id, r]));
    body += floor.rooms.filter((r) => r.type === 'stairs').map(stairLines).join('');
    body += floor.doors.map((v) => doorSwing(v, byId.get(byId.get(v.b).type === 'closet' ? v.a : v.b))).join('');
    body += floor.rooms.map((r) => roomLabel(r, base)).join('');
    const o = -base * 0.7;
    body += `<path class="dim" d="M0 ${n(o)}H${n(w)}M0 ${n(o - 0.2)}v.4M${n(w)} ${n(o - 0.2)}v.4M${n(o)} 0V${n(d)}M${n(o - 0.2)} 0h.4M${n(o - 0.2)} ${n(d)}h.4"/>`;
    body += text(w / 2, o - base * 0.35, base, `${meters(w)} m`, 'dim-text');
    body += `<g transform="rotate(-90 ${n(o - base * 0.35)} ${n(d / 2)})">${text(o - base * 0.35, d / 2, base, `${meters(d)} m`, 'dim-text')}</g>`;
  }
  const box = [-pad, -pad, w + pad * 1.25, d + pad * 1.25].map(n).join(' ');
  const a11y = small ? 'aria-hidden="true"' : `role="img" aria-label="${plan.name}, ${floorIndex + 1}-qavat rejasi"`;
  return `<svg viewBox="${box}" class="plan" ${a11y}>${body}</svg>`;
}

/** yard: hovlidagi buyumlar, uy burchagidan hisoblangan. */
export function renderSite(plan, input, yard = []) {
  const { lotW, lotD } = input;
  const { x, y, w, d } = plan.house;
  const f = Math.max(lotW, lotD) / 18;
  const entry = plan.floors[0].doors.find((v) => v.a === 'outside');
  const ex = x + entry.x;
  const ey = y + entry.y;
  const a = f * 0.8;
  // Kirish joyini ko'rsatadigan uchburchak uy tomonga qaraydi.
  const mark = entry.dir === 'h'
    ? `M${n(ex)} ${n(ey)}l${n(-a / 2)} ${n(a)}h${n(a)}z`
    : `M${n(ex)} ${n(ey)}l${n(-a)} ${n(-a / 2)}v${n(a)}z`;
  const street = f * 1.7;
  const side = f * 1.6;
  const box = [-side, -side, lotW + side * 1.3, lotD + side + street].map(n).join(' ');
  const NAMES = { garaj: 'Garaj', ikkiGaraj: 'Garaj', navis: 'Navis', kattaHovuz: 'Basseyn', hovuz: 'Basseyn', spa: '' };
  const roads = yardPaths(plan, input).paths.map((p) => `<rect x="${n(x + p.x)}" y="${n(y + p.y)}" width="${n(p.w)}" height="${n(p.d)}" class="road"/>`).join('');
  const extra = yard.map((i) => {
    const s = footprint(i);
    const [cx, cy] = [x + s.x + s.w / 2, y + s.y + s.d / 2];
    if (/^(daraxt|keksaDaraxt|archa|buta|yashilDevor)$/.test(i.type)) {
      return i.type === 'yashilDevor' ? `<rect x="${n(x + s.x)}" y="${n(y + s.y)}" width="${n(s.w)}" height="${n(s.d)}" class="green"/>` : `<circle cx="${n(cx)}" cy="${n(cy)}" r="${i.type === 'buta' ? 0.45 : 1}" class="green"/>`;
    }
    if (NAMES[i.type] === undefined) return '';
    const label = NAMES[i.type];
    const size = Math.min(f * 0.8, fit(label || 'x', Math.max(s.w, s.d), f));
    const turn = s.d > s.w ? ` transform="rotate(-90 ${n(cx)} ${n(cy)})"` : '';
    return `<rect x="${n(x + s.x)}" y="${n(y + s.y)}" width="${n(s.w)}" height="${n(s.d)}" class="${/garaj|navis/i.test(i.type) ? 'garage' : 'pool'}"/>${label ? `<g${turn}>${text(cx, cy + size * 0.35, size, label, /garaj|navis/i.test(i.type) ? 'house-text' : 'pool-text')}</g>` : ''}`;
  }).join('');
  return `<svg viewBox="${box}" class="site" role="img" aria-label="Uyning yerdagi o'rni">
    <rect width="${n(lotW)}" height="${n(lotD)}" class="lot"/>
    ${roads}${extra}
    <rect y="${n(lotD)}" width="${n(lotW)}" height="${n(street)}" class="street"/>
    ${text(lotW / 2, lotD + street * 0.65, f, input.street ? `Ko'cha (${escapeName(input.street)})` : "Ko'cha", 'street-text')}
    <rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(d)}" class="walls"/>
    ${text(x + w / 2, y + d / 2 + f * 0.35, Math.min(f, w / 2), 'Uy', 'house-text')}
    <path d="${mark}" class="entry"/>
    ${text(lotW / 2, -f * 0.5, f, `${meters(lotW)} m`)}
    <g transform="rotate(-90 ${n(-f * 0.5)} ${n(lotD / 2)})">${text(-f * 0.5, lotD / 2, f, `${meters(lotD)} m`)}</g>
  </svg>`;
}
