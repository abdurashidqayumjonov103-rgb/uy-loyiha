// AI suratga aytiladigan nomlar: brauzer faqat kalit va rang yuboradi, matnni server tuzadi.
export const ROOF_WORDS = {
  tekis: 'a flat roof with a low parapet, not tiled',
  profnastil: 'a new roof of painted profiled steel sheets with straight parallel ribs running down the slope, one even colour, not clay tiles',
  metcher: 'a new roof of painted metal tile sheets, one even colour',
  shifer: 'a new clean roof of matt neutral grey corrugated fibre-cement (slate) sheets with small round waves and visible horizontal rows of overlapping sheets, no shine, not metal, not blue, not clay tiles',
  bitum: 'flat asphalt shingles',
  cherepitsa: 'ceramic clay roof tiles',
};
/** #rrggbb -> inglizcha rang nomi. Notanish qiymatga 'the same as in image 0'. */
export function colorWord(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? '');
  if (!m) return 'the same as in image 0';
  const [r, g, b] = m.slice(1).map((v) => parseInt(v, 16));
  const [top, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const tone = top < 70 ? 'very dark ' : top < 125 ? 'dark ' : top > 205 ? 'light ' : '';
  if (top - low < 18) return top < 45 ? 'black' : top > 235 ? 'white' : `${tone}grey`;
  const h = (60 * (top === r ? (g - b) / (top - low) : top === g ? 2 + (b - r) / (top - low) : 4 + (r - g) / (top - low)) + 360) % 360;
  const pale = (top - low) / top < 0.38;
  if (h < 12 || h >= 340) return `${tone}red`;
  if (h < 48) return top > 150 && pale ? `${tone}beige` : top < 150 ? `${tone}${h < 22 ? 'reddish ' : ''}brown` : `${tone}orange brown`;
  if (h < 70) return `${tone}yellow`;
  if (h < 170) return `${tone}green`;
  if (h < 255) return `${tone}blue`;
  return `${tone}purple`;
}
/** Buyum turi -> inglizcha nomi. Shakli aytiladi: AI stolni dumaloq qilib yubormasin. */
export const THING_WORDS = {
  divan: 'classic straight sofa', burchakDivan: 'corner sofa', modulDivan: 'modular low sofa', bukleDivan: 'curved cream boucle wool fabric sofa (textile, not leather)', charmDivan: 'leather sofa', chesterfild: 'chesterfield sofa', velyurDivan: 'velvet sofa',
  kreslo: 'armchair', klassikKreslo: 'classic armchair', loungeKreslo: 'lounge chair', velyurKreslo: 'velvet armchair', zamonaviyKreslo: 'modern armchair',
  jurnalStoli: 'low rectangular wooden coffee table', dizaynStol: 'low coffee table', marmarStol: 'marble coffee table',
  ovqatStoli: 'rectangular wooden dining table with dark leather chairs', marmarOvqat: 'marble dining table with chairs', kichikStol: 'small rectangular wooden dining table with chairs', davraStol: 'round dining table', xontaxta: 'very low wooden table with floor cushions', ishStoli: 'desk',
  tvTumba: 'black flat TV on a low slatted wooden cabinet', stenka: 'wall cabinet with TV', tvReyka: 'TV on a slatted wood wall panel', vitrina: 'glass display cabinet',
  gilam: 'red patterned oriental carpet', oqGilam: 'plain cream carpet', kichikGilam: 'small carpet', gul: 'potted green plant', parda: 'plain light fabric curtains',
  kravat: 'double bed', bukleKravat: 'double bed with a rounded boucle headboard', karetkaKravat: 'double bed with a tufted headboard', birKravat: 'single bed', tumba: 'bedside table', tryumo: 'dressing table with a round mirror', ledTryumo: 'dressing table with a lit mirror', neoKomod: 'chest of drawers',
  shkaf: 'wardrobe', kupeShkaf: 'sliding-door wooden wardrobe with one mirror door', garnitur: 'kitchen cabinets', mattGarnitur: 'matt kitchen cabinets with wooden wall units', neoGarnitur: 'classic kitchen cabinets', muzlatgich: 'refrigerator', ikkiMuzlatgich: 'two-door refrigerator',
  lyustra: 'chandelier', klassikLyustra: 'classic chandelier', halqaLyustra: 'ring chandelier', liniyaChiroq: 'thin black linear pendant light', osmaChiroq: 'pendant light',
  vanna: 'white bathtub', erkinVanna: 'freestanding bathtub', shishaDush: 'glass shower', unitaz: 'white toilet', osmaUnitaz: 'wall-hung white toilet', rakovina: 'washbasin', osmaRakovina: 'round vessel washbasin on a wooden shelf', ledOyna: 'lit rectangular mirror', kirMashina: 'white washing machine', sochiqQuritgich: 'black heated towel rail with a towel', hammomTokcha: 'wall shelves',
};
/** Ruxsat etilgan buyumlar matni: [[tur, soni], ...]. Notanish kalitlar tashlanadi. */
export function thingsText(raw) {
  let list;
  try { list = JSON.parse(raw); } catch { return ''; }
  if (!Array.isArray(list)) return '';
  const words = list.slice(0, 24)
    .filter((v) => Array.isArray(v) && Object.hasOwn(THING_WORDS, v[0]))
    .map(([type, n]) => (Number.isInteger(n) && n > 1 && n < 20 ? `${n} x ${THING_WORDS[type]}` : `one ${THING_WORDS[type]}`));
  return words.length ? ` The room contains exactly these things, each must keep its shape, colour and place: ${words.join('; ')}.` : '';
}
