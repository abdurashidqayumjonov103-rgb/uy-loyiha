// 3D ko'rinishdan suratdek rasm: Cloudflare Workers AI, FLUX.2 klein 4B. Kunlik bepul limit tugasa 429 qaytadi.
import { ROOF_WORDS, thingsText } from '../../js/surat-nomlar.js';

const MODEL = '@cf/black-forest-labs/flux-2-klein-4b';
const LIMIT = 1_500_000; // bayt
const KEEP = 'Keep exactly the same camera angle, room or house shape, and the position, number, size and colour of every window, door, wall and object. Do not add or remove anything. No text, no watermark, no people.';
const PROMPTS = {
  ichki: `Turn image 0, a computer render, into a real interior photograph taken by a professional photographer with a full-frame camera. Natural light, soft contact shadows, real wood grain, real fabric and leather texture, clean painted walls, subtle floor reflections. ${KEEP}`,
  aylana: `Image 0 is a full 360 degree equirectangular panorama of a room, a computer render. Turn it into a real 360 degree equirectangular interior photograph taken by a professional photographer. Keep the equirectangular projection, every curve and the left and right edges exactly aligned. Natural light, soft contact shadows, real wood grain, real fabric and leather texture, clean painted walls, subtle floor reflections. ${KEEP}`,
  tashqi: `Turn image 0, a computer render, into a real photograph taken with a professional camera in soft afternoon light. The place is an ordinary mahalla (residential neighbourhood) in Uzbekistan: plain plastered single-storey houses standing along the street line, high plain walls between yards, solid metal gates, concrete yards, vegetable beds, corrugated metal and grey slate roofs, dusty asphalt street without lane marks. It is not a European, Mediterranean or American suburb: no clay tiles unless stated, no palm trees, no lawns where image 0 shows concrete or soil. Real plaster texture, real trees with dense leaves, realistic sky and soft shadows. ${KEEP}`,
};
const no = (status, text) => Response.json({ error: text }, { status });

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) return no(403, 'Ruxsat yo\'q');
  if (Number(request.headers.get('content-length')) > LIMIT) return no(413, 'Rasm juda katta');
  let form;
  try { form = await request.formData(); } catch { return no(400, 'Rasm kelmadi'); }
  const image = form.get('rasm');
  const prompt = Object.hasOwn(PROMPTS, form.get('joy')) && PROMPTS[form.get('joy')];
  if (!prompt || !(image instanceof File) || image.size > LIMIT || !/^image\/(jpeg|png|webp)$/.test(image.type)) return no(400, 'Rasm noto\'g\'ri');
  const roof = form.get('tom');
  const facts = form.get('joy') === 'tashqi' ? (Object.hasOwn(ROOF_WORDS, roof) ? ` The main house in the middle has ${ROOF_WORDS[roof]}; keep its roof colour.` : '') : thingsText(form.get('buyumlar'));
  const before = form.get('oldingi'); // shu uyning boshqa tomondan olingan surati
  const pair = before instanceof File && before.size < 200_000 && before.type === 'image/jpeg';
  const ask = new FormData();
  ask.append('prompt', pair ? `${prompt}${facts} Image 1 is an earlier photograph of the same house from another side: use exactly the same roof, wall, fence and ground materials, colours, light and weather as in image 1, but keep the view and shapes of image 0.` : `${prompt}${facts}`);
  ask.append('input_image_0', image);
  if (pair) ask.append('input_image_1', before);
  for (const [name, side] of [['width', 'w'], ['height', 'h']]) {
    const v = Number(form.get(side));
    if (!Number.isInteger(v) || v < 256 || v > 2048 || v % 16) return no(400, 'O\'lcham noto\'g\'ri');
    ask.append(name, String(v));
  }
  const pack = new Response(ask);
  try {
    const { image: out } = await env.AI.run(MODEL, { multipart: { body: pack.body, contentType: pack.headers.get('content-type') } });
    const bytes = Uint8Array.from(atob(out), (c) => c.charCodeAt(0));
    return new Response(bytes, { headers: { 'content-type': bytes[0] === 0x89 ? 'image/png' : 'image/jpeg', 'cache-control': 'no-store' } });
  } catch (error) {
    console.error('surat', error);
    const busy = /limit|quota|neuron|4006|429/i.test(String(error));
    return no(busy ? 429 : 502, busy ? 'Bugungi bepul suratlar tugadi' : 'Surat chiqmadi');
  }
}
