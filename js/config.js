// Sotuvchi sozlaydigan joy: Telegram, narxlar va do'konlar.

/** Saytning asosiy manzili. GitHub Pages dagi eski nusxada savdo yo'q, u odamni shu yerga yo'naltiradi. */
export const SITE = 'https://uychi-uz.pages.dev/';
export const isOldSite = (host = globalThis.location?.hostname ?? '') => host.endsWith('.github.io');

/** Buyurtma keladigan Telegram nomi, @ belgisisiz. Bo'sh bo'lsa, sotib olish tugmalari chiqmaydi. */
export const TELEGRAM = isOldSite() ? '' : 'uychi_ad';

/** Premium kodlarni tekshiradigan ochiq kalit. Maxfiy yarmi faqat sotuvchida, bu yerga yozilmaydi. */
export const PUBLIC_KEY = { kty: 'EC', crv: 'P-256', x: 'XuehwhUx_yZZiu8WSAJ4mvW41uBVKBoXMTJ2islvH-U', y: '907ial7ek0V7riiJjtOaSu5PvwQvvAgbqt7VOrkBm1U' };

/** To'lov serveri yasagan kalitning ochiq yarmi. null bo'lsa, eski tartib: Telegramda yozishib olinadi. */
export const PAY_KEY = { kty: 'EC', crv: 'P-256', x: 'AIQhKk3v2dSolIl-a4_I_Ow0EdWvuRNFQAFzm0K3t0k', y: 'boXxrhXQSPaDNo0NI1Z9vAQn8q-J3nj5YWwLfn23nS8' };

/** saves: nechta loyiha saqlash mumkin. */
export const TARIFFS = {
  bepul: { name: 'Bepul', price: 0, period: '', saves: 1, album: false, brand: false },
  paket: { name: 'Loyiha paketi', price: 79000, period: 'bir marta', saves: 5, album: true, brand: false },
  pro: { name: 'Usta Pro', price: 149000, period: 'bir oyga', saves: 100, album: true, brand: true },
};

/**
 * Hamkor do'konlar. Faqat o'zi rozi bo'lgan haqiqiy do'kon yoziladi. Misol:
 * { name: "Do'kon nomi", telegram: 'nomi', city: 'Toshkent', goods: { divan: { name: 'Model nomi', price: 4500000 } } }
 * goods kaliti - js/catalog.js dagi buyum turi.
 */
export const SHOPS = [];
