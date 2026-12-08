export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function countUp(el, to, { dec = 0, dur = 900 } = {}) {
  const from = parseFloat(el.dataset.v || '0') || 0; el.dataset.v = to;
  if (reduced() || from === to) { el.textContent = to.toFixed(dec); return; }
  const t0 = performance.now();
  const f = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = (from + (to - from) * e).toFixed(dec); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
export function reveal(root = document) {
  const els = $$('.rv:not(.in)', root);
  if (!('IntersectionObserver' in window) || reduced()) return els.forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  els.forEach((e, i) => { e.style.setProperty('--d', (i % 6) * 70 + 'ms'); io.observe(e); });
}
export function toast(msg, tipe = '') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box); }
  const t = document.createElement('div'); t.className = 'toast ' + tipe; t.textContent = msg; box.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}
export function lightbox(srcs, idx = 0) {
  srcs = [].concat(srcs); let i = idx;
  const o = document.createElement('div'); o.className = 'lb'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Galeri foto');
  const multi = srcs.length > 1;
  o.innerHTML = `<img alt="Foto survei"><button class="lb-x" aria-label="Tutup (Esc)">&times;</button>${multi ? `<button class="lb-n lb-p" aria-label="Foto sebelumnya">&#8249;</button><button class="lb-n lb-nx" aria-label="Foto berikutnya">&#8250;</button><div class="lb-c"></div>` : ''}`;
  const im = $('img', o), c = $('.lb-c', o);
  const go = d => { i = (i + d + srcs.length) % srcs.length; im.style.opacity = 0; setTimeout(() => { im.src = srcs[i]; im.style.opacity = 1; }, 90); if (c) c.textContent = `${i + 1} / ${srcs.length}`; };
  im.src = srcs[i]; if (c) c.textContent = `${i + 1} / ${srcs.length}`;
  const close = () => { o.classList.add('out'); setTimeout(() => o.remove(), 200); document.removeEventListener('keydown', k, true); };
  const k = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (multi && e.key === 'ArrowRight') go(1); else if (multi && e.key === 'ArrowLeft') go(-1); };
  o.addEventListener('click', e => { if (e.target.closest('.lb-n')) { go(e.target.closest('.lb-n').classList.contains('lb-nx') ? 1 : -1); return; } if (e.target === im) return; close(); });
  let x0 = null; o.addEventListener('pointerdown', e => (x0 = e.clientX)); o.addEventListener('pointerup', e => { if (x0 !== null && multi && Math.abs(e.clientX - x0) > 50) go(e.clientX < x0 ? 1 : -1); x0 = null; });
  document.addEventListener('keydown', k, true); document.body.append(o);
}
export const fmt = (n, d = 0) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
