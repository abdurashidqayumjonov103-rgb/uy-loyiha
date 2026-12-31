// Manzil oxiriga ?tezlik qo'shilsa, ekranda qurilma qanday ishlayotgani ko'rinadi. Oddiy foydalanuvchiga chiqmaydi.
import { PHONE } from './device.js';

export function olchagich(box, renderer, state) {
  if (!new URLSearchParams(window.location.search).has('tezlik')) return;
  const out = document.createElement('pre');
  out.style.cssText = 'position:absolute;left:8px;bottom:8px;margin:0;padding:8px;background:#000c;color:#fff;font:12px/1.45 monospace;z-index:9;pointer-events:none;white-space:pre-wrap;max-width:70%';
  box.append(out);
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?';
  const bad = []; // eng uzun to'xtashlar: [ms, nima payti]
  let [n, last, from] = [0, performance.now(), performance.now()];
  let drawn = 0;
  let fps = 0;
  const tick = (now) => {
    const gap = now - last;
    last = now;
    n++;
    if (gap > 120 && !document.hidden) {
      bad.push([Math.round(gap), state().phase]);
      bad.sort((a, b) => b[0] - a[0]);
      bad.length = Math.min(bad.length, 4);
    }
    if (now - from > 1000) {
      const s = state();
      fps = Math.round(((s.frames - drawn) * 1000) / (now - from));
      drawn = s.frames;
      out.textContent = `${fps} chizish/s, ekran ${Math.round((n * 1000) / (now - from))}/s\ndaraja ${s.level}, ${renderer.domElement.width}x${renderer.domElement.height}${PHONE ? ', telefon' : ''}\n${renderer.info.memory.textures} rasm, ${renderer.info.memory.geometries} shakl\n${name}\nRAM ${navigator.deviceMemory ?? '?'} GB, ${navigator.hardwareConcurrency} yadro\nTo'xtash: ${bad.map(([ms, p]) => `${ms}ms ${p}`).join(', ') || "yo'q"}`;
      [n, from] = [0, now];
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
