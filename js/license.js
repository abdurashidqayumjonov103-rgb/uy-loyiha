// Premium kod: sotuvchi imzolagan qisqa matn. Sayt faqat imzoni tekshiradi.
import { PUBLIC_KEY, PAY_KEY, TARIFFS } from './config.js';

export const toB64 = (bytes) => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const fromB64 = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };
const SIGN = { name: 'ECDSA', hash: 'SHA-256' };

/** Bugungi kun, YYYY-MM-DD, odamning o'z soatida. */
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** {plan, name, until, expired} yoki null: kod noto'g'ri. */
export async function readCode(code, { key = null, now = today() } = {}) {
  try {
    const [head, body, sign] = String(code).replace(/\s+/g, '').split('.');
    if (head !== 'UY1') return null;
    let good = false;
    for (const k of key ? [key] : [PUBLIC_KEY, PAY_KEY].filter(Boolean)) {
      const open = await crypto.subtle.importKey('jwk', k, ALG, false, ['verify']);
      good ||= await crypto.subtle.verify(SIGN, open, fromB64(sign), new TextEncoder().encode(body));
    }
    if (!good) return null;
    const { p, n, e = null } = JSON.parse(new TextDecoder().decode(fromB64(body)));
    if (!Object.hasOwn(TARIFFS, p) || p === 'bepul') return null;
    return { plan: p, name: String(n ?? ''), until: e, expired: Boolean(e && e < now) };
  } catch {
    return null;
  }
}

/** Kod yasash. Maxfiy kalit saytda yo'q, buni faqat sotuvchining fayli ishlatadi. */
export async function makeCode({ plan, name, until = null }, privateKey) {
  const key = await crypto.subtle.importKey('jwk', privateKey, ALG, false, ['sign']);
  const body = toB64(new TextEncoder().encode(JSON.stringify({ p: plan, n: name, ...(until ? { e: until } : {}) })));
  return `UY1.${body}.${toB64(await crypto.subtle.sign(SIGN, key, new TextEncoder().encode(body)))}`;
}
