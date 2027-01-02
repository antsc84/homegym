// Swiping on Today: the scene moves a day, the calendar line moves a week.
// Both are ordinary sideways scrollers that snap, so the phone moves them itself and they stay smooth whatever else is going on.
// Every day and week has its place from the start. Only those near the one you are on are filled in.
import { $, on, todayHead, onToday } from './ui.js';
import { S } from './state.js';
import { NOW, dayNo, idAt, lastWeek, weekNo, weekOf } from './plan.js';
import { strip, alsoOn } from './today.js';

const KINDS = ['day', 'weeks']; const NEAR = { day: 3, weeks: 2 };
/** Where a week opens: today in this week, Monday in any other. */
const landing = (n) => (n === NOW ? S.today : idAt((n - 1) * 7));
let card = () => '';
const make = {
  day: (i) => card(weekOf(Math.floor(i / 7) + 1)[i % 7]),
  weeks: (i) => strip(weekOf(i + 1), i + 1 === weekNo(S.sel) ? S.sel : landing(i + 1)),
};
const at = { day: () => dayNo(S.sel), weeks: () => weekNo(S.sel) - 1 };
const pager = (kind, count) => `<div class="swiper ${kind}" data-pager="${kind}">${Array.from({ length: count }, (_, i) => `<div class="page" ${i === at[kind]() ? '' : 'inert'}>${Math.abs(i - at[kind]()) <= NEAR[kind] ? make[kind](i) : ''}</div>`).join('')}</div>`;
export const dayPager = (draw) => { card = draw; return pager('day', lastWeek() * 7); };
export const weekPager = () => pager('weeks', lastWeek());

const home = () => $('#tab-today .screen'); const box = (kind) => $(`[data-pager="${kind}"]`, home()); const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pitch = (p) => p.children[1].getBoundingClientRect().left - p.children[0].getBoundingClientRect().left;
const where = (p) => p.scrollLeft / pitch(p);

let from = null; // the day you were on when this swipe began
let down = false; let timer = 0; const auto = { day: null, weeks: null }; // where a scroller is being sent, when it is not the one you are swiping

/** Shows a day everywhere. lead is the scroller under the finger, which is left alone. */
function pick(id, lead) {
  S.sel = id; todayHead(home());
  for (const kind of KINDS) { const p = box(kind); const i = at[kind](); fill(kind, 1); [...p.children].forEach((c, n) => { if (c.inert !== (n !== i)) c.inert = n !== i; }); }
  mark(weekNo(id), id); $('[data-notes]', home())?.classList.toggle('shut', id !== S.today); const a = $('[data-also]', home()); const html = alsoOn(id); if (a.innerHTML !== html) a.innerHTML = html;
  for (const kind of KINDS) if (kind !== lead) send(kind);
  rest();
}
const mark = (n, id) => { for (const b of box('weeks').children[n - 1].querySelectorAll('[role="tab"]')) { const on5 = String(b.dataset.do === `pickDay:${id}`); if (b.getAttribute('aria-selected') !== on5) b.setAttribute('aria-selected', on5); } };
function fill(kind, near) { const p = box(kind); const i = at[kind](); for (let n = Math.max(0, i - near); n <= i + near && n < p.children.length; n += 1) if (!p.children[n].firstElementChild) p.children[n].innerHTML = make[kind](n); }
/** One step slides. Anything further fades across, so you do not watch a week fly past. */
function send(kind) {
  const p = box(kind); const i = at[kind](); const now = where(p); if (Math.abs(now - i) < 0.01) { auto[kind] = null; return; }
  auto[kind] = i; if (still()) { p.scrollLeft = i * pitch(p); return; }
  if (Math.abs(now - i) <= 1.01) { p.scrollTo({ left: i * pitch(p), behavior: 'smooth' }); return; }
  const old = p.children[Math.round(now)].cloneNode(true); old.classList.add('ghost'); old.inert = true; old.querySelector('.ghost')?.remove(); p.children[i].querySelector('.ghost')?.remove(); p.children[i].append(old);
  p.scrollTo({ left: i * pitch(p), behavior: 'instant' }); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).onfinish = () => old.remove();
}
/** When nothing has moved for a moment: get the next ones ready, and put weeks you left back to where they open. */
function rest() {
  clearTimeout(timer); timer = setTimeout(() => {
    if (down) { rest(); return; } from = null; if (!home() || !box('day')?.clientWidth) return;
    for (const kind of KINDS) { const p = box(kind); if (auto[kind] !== null && Math.abs(where(p) - at[kind]()) > 0.01) p.scrollLeft = at[kind]() * pitch(p); auto[kind] = null; fill(kind, NEAR[kind]); p.style.scrollSnapType = ''; }
    [...box('weeks').children].forEach((c, i) => { if (c.firstElementChild && i !== at.weeks()) mark(i + 1, landing(i + 1)); });
  }, 180);
}
function moved(kind) {
  const p = box(kind); if (!p?.clientWidth) return; rest(); const now = where(p);
  if (auto[kind] !== null) { if (Math.abs(now - auto[kind]) < 0.01) auto[kind] = null; return; }
  const i = Math.max(0, Math.min(p.children.length - 1, Math.round(now))); if (from === null) from = S.sel; if (i === at[kind]()) return;
  pick(kind === 'day' ? idAt(i) : i === weekNo(from) - 1 ? from : landing(i + 1), kind); // pulling back to the week you started in keeps your day
}
/** After Today is drawn, or changes size: put both where they belong, before anything is seen. */
const line = () => { for (const kind of KINDS) { const p = home() && box(kind); if (p?.clientWidth) { auto[kind] = null; p.scrollLeft = at[kind]() * pitch(p); } } };
const sizes = new ResizeObserver(line);
export function ready(el) {
  sizes.disconnect(); from = null;
  for (const p of el.querySelectorAll('[data-pager]')) { p.addEventListener('scroll', () => moved(p.dataset.pager), { passive: true }); sizes.observe(p); }
  line();
}
/** Goes to a day. Returns false when Today is not on screen, so the caller can open it instead. */
export function goTo(id) { if (!onToday() || !home() || !box('day')) return false; if (id !== S.sel) pick(id); return true; }

/* the same for a screen reader or keyboard, where there is no swipe */
on({ hopWeek: (d) => { const n = weekNo(S.sel) + +d; if (n >= 1 && n <= lastWeek()) goTo(landing(n)); } });

const touch = (e) => { down = e.touches.length > 0; const p = e.type === 'touchstart' && e.target.closest?.('[data-pager]'); if (p) { from = S.sel; auto[p.dataset.pager] = null; } if (!down) rest(); };
for (const t of ['touchstart', 'touchend', 'touchcancel']) document.addEventListener(t, touch, { passive: true });
document.addEventListener('wheel', (e) => { const p = e.target.closest?.('[data-pager]'); if (p && Math.abs(e.deltaX) > Math.abs(e.deltaY)) auto[p.dataset.pager] = null; }, { passive: true });

/* A mouse has no sideways swipe, so it drags. */
let g = null; let hush = false;
document.addEventListener('pointerdown', (e) => { const p = e.pointerType === 'mouse' && !e.button && e.target.closest?.('[data-pager]'); if (p) g = { p, x: e.clientX, left: p.scrollLeft, t: e.timeStamp, dx: 0 }; });
document.addEventListener('pointermove', (e) => {
  if (!g) return; const dx = e.clientX - g.x; if (!g.dx && Math.abs(dx) < 6) return;
  if (!g.dx) { down = true; from = S.sel; auto[g.p.dataset.pager] = null; g.p.style.scrollSnapType = 'none'; g.p.setPointerCapture(e.pointerId); } g.dx = dx; g.p.scrollLeft = g.left - Math.max(-pitch(g.p), Math.min(pitch(g.p), dx));
});
const up = (e) => {
  if (!g) return; const { p, dx, left, t } = g; g = null; if (!dx) return; down = false; hush = true; setTimeout(() => { hush = false; }, 60); // the end of a drag is not a click
  const far = Math.abs(dx) > pitch(p) * 0.32 || (Math.abs(dx) > 24 && Math.abs(dx) / (e.timeStamp - t) > 0.35); const i = Math.round(left / pitch(p)) + (far ? -Math.sign(dx) : 0);
  p.scrollTo({ left: i * pitch(p), behavior: still() ? 'instant' : 'smooth' }); rest();
};
document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
document.addEventListener('click', (e) => { if (hush) { e.stopPropagation(); e.preventDefault(); } }, true);
