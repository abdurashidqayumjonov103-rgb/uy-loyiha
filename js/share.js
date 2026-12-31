// Loyihani havolaga joylaydi: server kerak emas, hammasi havolaning o'zida turadi.
import { ITEMS } from './catalog.js';
import { planById, withWants, LIMITS, NO_WANTS } from './layout.js';
import { checkDesign } from './design.js';
import { isPriceKey } from './cost.js';
import { toB64, fromB64 } from './license.js';

const MAX = 60000; // ochilgan matn shundan katta bo'lsa, o'qilmaydi
const mm = (v) => Math.round(v * 1000) / 1000;
const ITEM = ['id', 'type', 'floor', 'x', 'y', 'rot', 'color', 'wide'];
const OPENING = ['id', 'kind', 'type', 'floor', 'x', 'y', 'dir', 'width', 'sill', 'height', 'thick', 'a', 'b', 'base'];
/** Obyektlar ro'yxati ustunlarga ajratiladi: bir xil so'zlar yonma-yon tushib, yaxshi siqiladi. */
const columns = (list, keys) => keys.map((k) => list.map((o) => (typeof o[k] === 'number' ? mm(o[k]) : k === 'color' && o[k] === ITEMS[o.type].color ? 0 : o[k] ?? null)));
const objects = (cols, keys) => cols[0].map((_, i) => {
  const o = {};
  keys.forEach((k, c) => { if (cols[c][i] !== null) o[k] = cols[c][i]; });
  if (o.color === 0) o.color = ITEMS[o.type].color;
  return o;
});

const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** by: {company, phone}. prices: ustaning o'z narxlari. */
export async function pack({ input, planId, design, prices = {}, by = null }) {
  const { items, openings, ...rest } = design;
  const data = { i: input, p: planId, d: rest, t: columns(items, ITEM), o: columns(openings, OPENING), ...(Object.keys(prices).length ? { n: prices } : {}), ...(by ? { b: [by.company, by.phone] } : {}) };
  return toB64(await through(new TextEncoder().encode(JSON.stringify(data)), new CompressionStream('deflate-raw')));
}

/** Havola begonadan keladi: hamma narsa tekshiriladi, xatosi bo'lsa null. */
export async function unpack(text) {
  try {
    if (text.length > MAX) return null;
    const raw = await through(fromB64(text), new DecompressionStream('deflate-raw'));
    if (raw.length > MAX * 4) return null;
    const v = JSON.parse(new TextDecoder().decode(raw));
    const wants = withWants(v.i);
    const input = Object.fromEntries([...Object.keys(LIMITS), ...Object.keys(NO_WANTS).filter((k) => ['boiler', 'laundry', 'rooms', 'garage', 'pool'].includes(k) || Object.hasOwn(v.i, k))].map((k) => [k, wants[k]]));
    const plan = planById(input, v.p);
    if (!plan) return null;
    const design = checkDesign(plan, input, { ...v.d, items: objects(v.t, ITEM), openings: objects(v.o, OPENING) });
    if (!design) return null;
    const prices = Object.fromEntries(Object.entries(v.n ?? {}).filter(([k, n]) => isPriceKey(k) && Number.isFinite(n) && n > 0));
    const by = Array.isArray(v.b) ? { company: String(v.b[0] ?? '').slice(0, 80), phone: String(v.b[1] ?? '').slice(0, 40) } : null;
    return { input, planId: plan.id, design, prices, by };
  } catch {
    return null;
  }
}

/** Telegramda tayyor xabar bilan suhbat ochadi. */
export const telegram = (name, text) => `https://t.me/${encodeURIComponent(name)}?text=${encodeURIComponent(text)}`;
export const escape = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
