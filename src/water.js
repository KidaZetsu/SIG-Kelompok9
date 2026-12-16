// Latar air beriak interaktif (canvas). Ringan: 5 sumber riak ambient + riak dari pointer.
import { reduced } from './util.js';
export function water(host, { tone = 'deep' } = {}) {
  const c = document.createElement('canvas'); c.className = 'water'; c.setAttribute('aria-hidden', 'true'); host.prepend(c);
  const g = c.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let w = 0, h = 0, srcs = [], rip = [], raf = 0, on = true, last = 0, lx = -99, ly = -99, lt = 0;
  const pal = tone === 'deep' ? ['#07263f', '#0a4a74', '#1186ab'] : ['#0b4a75', '#1386b0', '#2fc1d6'];
  function seed() { srcs = Array.from({ length: 5 }, (_, i) => ({ x: (0.12 + 0.76 * ((i * 0.618) % 1)) * w, y: (0.2 + 0.6 * (((i * 0.37) + 0.2) % 1)) * h, p: 3200 + i * 650, o: i * 0.31 })); }
  function size() { const r = host.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height); c.width = w * dpr; c.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); seed(); draw(performance.now()); }
  function ring(x, y, rad, a, lw) {
    if (a <= 0.01) return; g.beginPath(); g.ellipse(x, y, rad, rad * 0.42, 0, 0, 6.2832);
    g.strokeStyle = `rgba(170,238,252,${a})`; g.lineWidth = lw; g.stroke();
    g.beginPath(); g.ellipse(x, y + 1.5, rad, rad * 0.42, 0, 0, 6.2832); g.strokeStyle = `rgba(255,255,255,${a * 0.35})`; g.lineWidth = lw * 0.5; g.stroke();
  }
  function draw(t) {
    if (tone === 'flat') { g.fillStyle = '#062640'; g.fillRect(0, 0, w, h); } else { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, pal[0]); gr.addColorStop(0.55, pal[1]); gr.addColorStop(1, pal[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (tone === 'flat' ? 0 : 4); i++) { // pita cahaya
      g.beginPath(); const by = h * (0.2 + i * 0.22), amp = 14 + i * 5, f = 0.004 + i * 0.0012, sp = 0.00035 * (i % 2 ? -1 : 1);
      for (let x = 0; x <= w; x += 16) { const y = by + Math.sin(x * f + t * sp * 2 + i) * amp + Math.sin(x * f * 2.3 - t * sp) * amp * 0.4; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = 'rgba(120,225,245,0.045)'; g.lineWidth = 34; g.stroke();
    }
    const R = Math.max(w, h) * 0.38;
    srcs.forEach(s => { for (let k = 0; k < 5; k++) { const ph = (((t / s.p) + s.o + k / 5) % 1), e = 1 - Math.pow(1 - ph, 2); ring(s.x, s.y, e * R + 4, Math.pow(1 - ph, 1.6) * 0.3, 1 + (1 - ph) * 2); } });
    rip = rip.filter(r => t - r.t < 2600);
    rip.forEach(r => { const ph = (t - r.t) / 2600, e = 1 - Math.pow(1 - ph, 3); for (let k = 0; k < 3; k++) { const q = Math.max(0, e - k * 0.09); ring(r.x, r.y, q * r.m + 2, (1 - ph) * (0.55 - k * 0.14), 2.2 - k * 0.5); } });
    g.globalCompositeOperation = 'source-over';
  }
  function loop(t) { raf = requestAnimationFrame(loop); if (!on || t - last < 28) return; last = t; draw(t); }
  function add(e, m) { const r = host.getBoundingClientRect(); rip.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now(), m }); if (rip.length > 14) rip.shift(); }
  host.addEventListener('pointermove', e => { const t = performance.now(), d = Math.hypot(e.clientX - lx, e.clientY - ly); if (t - lt > 110 && d > 26) { add(e, 150); lx = e.clientX; ly = e.clientY; lt = t; } });
  host.addEventListener('pointerdown', e => add(e, 260));
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(host); else addEventListener('resize', size);
  size();
  if (reduced()) return;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { on = es[0].isIntersecting; }).observe(host);
  document.addEventListener('visibilitychange', () => { on = !document.hidden; });
  raf = requestAnimationFrame(loop);
}
