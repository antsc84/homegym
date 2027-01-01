// Swiping on Today: the scene moves a day, the calendar line moves a week. Both follow the finger and stay in step.
import { $, on, todayBody, todayHead, onToday } from './ui.js';
import { S, slot } from './state.js';
import { dayAt, weekNo, weekOf } from './plan.js';
import { strip } from './today.js';

/** Three pages side by side: the one before, this one, and the one after. */
const pager = (kind, pages) => `<div class="swiper ${kind}" data-pager="${kind}"><div class="slides">${pages.map(([key, html], i) => `<div class="page" data-key="${key ?? ''}" ${i === 1 ? '' : 'inert'}>${html}</div>`).join('')}</div></div>`;
export const dayPager = (s, card) => pager('day', [-1, 0, 1].map((d) => { const id = dayAt(s.id, d); return [id, id ? card(slot(id)) : '']; }));
export const weekPager = (s) => { const n = weekNo(s.id); return pager('weeks', [-1, 0, 1].map((d) => { const id = dayAt(s.id, d * 7); return [id && n + d, id ? strip(weekOf(n + d), d ? '' : s.id) : '']; })); };

const MS = 300; let busy = null; let timer = 0;
const home = () => $('#tab-today .screen'); const track = (p) => $('.slides', p); const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pitch = (p) => { const [a, b] = track(p).children; return b.offsetLeft - a.offsetLeft; };
const place = (p, x, glide) => { p.classList.toggle('glide', !!glide); track(p).style.setProperty('--dx', `${x}px`); };
const parsed = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };

/** Puts the new day in place. Pages that are already right are kept, so nothing flashes and a finger on one is not lost. */
function settle(id) {
  clearTimeout(timer); busy = null; S.sel = id; const el = home(); const next = parsed(todayBody());
  for (const p of el.querySelectorAll('[data-pager]')) {
    const old = [...track(p).children]; const want = [...$(`[data-pager="${p.dataset.pager}"] .slides`, next).children].map((n) => old.find((o) => o.dataset.key === n.dataset.key && o.innerHTML === n.innerHTML) || n);
    for (const o of old) if (!want.includes(o)) o.remove();
    want.forEach((n, i) => { const at = track(p).children[i]; if (at !== n) track(p).insertBefore(n, at || null); n.inert = i !== 1; }); place(p, 0);
  }
  const a = $('[data-below]', el); const b = $('[data-below]', next); if (a.innerHTML !== b.innerHTML) a.replaceWith(b); todayHead(el);
}
/** Slides to a day. Returns false when Today is not on screen, so the caller can open it instead. */
export function goTo(id) {
  if (!onToday() || !home() || !$('.swiper', home())) return false; if (busy) busy(); if (id === S.sel) return true;
  const days = $('[data-pager="day"]', home()); const weeks = $('[data-pager="weeks"]', home()); const from = weekNo(S.sel); const to = weekNo(id);
  const order = (x) => weekNo(x) * 7 + weekOf(weekNo(x)).findIndex((s) => s.id === x); const dir = Math.sign(order(id) - order(S.sel));
  const S0 = S.sel; S.sel = id; const next = parsed(todayBody()); S.sel = S0; // the pages as they will be
  const fill = (p) => { const page = track(p).children[1 + dir]; const n = $(`[data-pager="${p.dataset.pager}"] .slides`, next).children[1]; if (page.innerHTML !== n.innerHTML) page.innerHTML = n.innerHTML; page.dataset.key = n.dataset.key; };
  if (still()) { settle(id); return true; }
  fill(days); if (to !== from) fill(weeks); else for (const b of track(weeks).children[1].querySelectorAll('[data-do]')) b.setAttribute('aria-selected', b.dataset.do === `pickDay:${id}`);
  for (const p of to !== from ? [days, weeks] : [days]) { p.offsetWidth; place(p, -dir * pitch(p), true); } // eslint-disable-line no-unused-expressions
  busy = () => settle(id); timer = setTimeout(busy, MS); return true;
}

/* the same for a screen reader or keyboard, where there is no swipe */
on({ hopWeek: (d) => { const id = dayAt(S.sel, +d); if (id) goTo(id); } });

/* ---------- the finger. Up and down still scrolls the page: the pagers have touch-action pan-y. ---------- */
let g = null; let hush = false;
document.addEventListener('pointerdown', (e) => {
  const p = e.target.closest?.('[data-pager]'); if (!p || !e.isPrimary || e.button) return; if (busy) busy();
  const u = p.dataset.pager === 'day' ? 1 : 7; g = { p, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, on: false, w: pitch(p), to: { '-1': dayAt(S.sel, -u), 1: dayAt(S.sel, u) } };
});
document.addEventListener('pointermove', (e) => {
  if (!g || !e.isPrimary) return; const dx = e.clientX - g.x; const dy = e.clientY - g.y;
  if (!g.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } if (Math.abs(dx) < 8) return; g.on = true; if (e.pointerType === 'mouse') g.p.setPointerCapture(e.pointerId); }
  const end = !g.to[dx < 0 ? 1 : -1]; g.dx = Math.max(-g.w, Math.min(g.w, end ? dx * 0.25 : dx)); place(g.p, g.dx);
});
const up = (e) => {
  if (!g || !e.isPrimary) return; const { p, dx, on, t, w, to } = g; g = null; if (!on) return;
  hush = true; setTimeout(() => { hush = false; }, 60); // the end of a swipe is not a tap
  const id = to[dx < 0 ? 1 : -1]; const fast = Math.abs(dx) > 24 && Math.abs(dx) / (e.timeStamp - t) > 0.35;
  if (e.type === 'pointerup' && id && (fast || Math.abs(dx) > w * 0.32)) goTo(id); else place(p, 0, !still());
};
document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
document.addEventListener('click', (e) => { if (hush) { e.stopPropagation(); e.preventDefault(); } }, true);
