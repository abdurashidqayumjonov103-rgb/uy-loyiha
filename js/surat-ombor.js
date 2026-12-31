// Olingan suratlar shu brauzerda saqlanadi: sahifa yangilansa ham bepul limit qayta sarflanmaydi.
const NAME = 'uychi-surat';
const KEEP = 40;

/** Uzun matndan qisqa kalit (cyrb53). */
export function digest(text) {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const done = (request) => new Promise((ok, no) => {
  request.onsuccess = () => ok(request.result);
  request.onerror = () => no(request.error);
});
let base;
const open = () => (base ??= (async () => {
  const request = indexedDB.open(NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore('suratlar');
  return done(request);
})());
const store = async (mode) => (await open()).transaction('suratlar', mode).objectStore('suratlar');

/** Saqlangan yozuv yoki undefined. Xotira yopiq bo'lsa ham xato bermaydi. */
export async function recall(key) {
  try { return await done((await store('readonly')).get(key)); } catch { return undefined; }
}
export async function remember(key, value) {
  try {
    await done((await store('readwrite')).put({ ...value, at: Date.now() }, key));
    const s = await store('readonly');
    const [keys, all] = await Promise.all([done(s.getAllKeys()), done(s.getAll())]);
    if (keys.length <= KEEP) return;
    const old = keys.map((k, i) => [k, all[i].at]).sort((a, b) => a[1] - b[1]).slice(0, keys.length - KEEP);
    const w = await store('readwrite');
    old.forEach(([k]) => w.delete(k));
  } catch { /* joy yo'q yoki xotira yopiq: surat baribir ekranda turadi */ }
}
