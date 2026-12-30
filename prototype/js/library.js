// All exercises, exercise detail and the exercise picker used by the builder.
import { EX, eqText, PATTERNS, HISTORY } from './data.js';
import { S, slot, have } from './state.js';
import { $, on, push, refresh, sheet, closeSheet, menu, toast, esc, ic, fig, link, pick, target, plural } from './ui.js';
import { openSwap, swapItem, doseText } from './today.js';
import { pathOf } from './paths.js';
import { addToWorkout } from './build.js';

const kit = (e) => eqText(e, S.kit[S.loc]);
const match = (e, q) => !q || `${e.name} ${e.muscles} ${e.pattern} ${kit(e)}`.toLowerCase().includes(q.trim().toLowerCase());
const chips = (val, act, all) => `<div class="chips" role="radiogroup" aria-label="Kind of exercise">${[all, ...PATTERNS].map((p) => `<button class="chip" role="radio" aria-checked="${p === val}" data-do="${act}:${p}">${p}</button>`).join('')}</div>`;
export const searchBox = (id, v, ph) => `<div class="search">${ic('search')}<input id="${id}" type="search" placeholder="${ph}" aria-label="${ph}" value="${esc(v)}" autocomplete="off" autocorrect="off"></div>`;
/** Search fields redraw as you type; the caret is put back by hand on pushed screens. */
const live = {}; export const onType = (id, fn) => { live[id] = fn; };
document.addEventListener('input', (e) => { const f = live[e.target.id]; if (!f) return; const { id, selectionStart: p } = e.target; f(e.target.value); refresh(); const n = document.getElementById(id); if (n && document.activeElement !== n) { n.focus({ preventScroll: true }); try { n.setSelectionRange(p, p); } catch { /* fine */ } } });

const L = { q: '', p: 'All', every: false };
export const libraryScreen = {
  title: 'Exercises', large: true,
  actions: () => `<button class="ib" data-do="libMenu" aria-label="Filter">${ic('more')}</button>`,
  body() {
    const all = Object.values(EX).filter((e) => (L.p === 'All' || e.pattern === L.p) && match(e, L.q));
    const list = all.filter((e) => L.every || have(e.id)); const groups = PATTERNS.filter((p) => list.some((e) => e.pattern === p));
    return `${searchBox('libq', L.q, 'Search')}${chips(L.p, 'libP', 'All')}
    <p class="foot" style="margin-top:10px">${L.every ? 'Every exercise' : `What you can do with your ${S.loc} equipment`}</p>
    ${groups.map((p) => `${L.p === 'All' ? `<h3 class="sec" style="margin-top:24px">${p}</h3>` : ''}<ul class="list">${list.filter((e) => e.pattern === p).map(row).join('')}</ul>`).join('') || `<p style="margin-top:32px">No match.${all.length ? ` ${plural(all.length, 'exercise')} would need other equipment.` : ''}</p>`}`;
  },
};
onType('libq', (v) => { L.q = v; });
const row = (e) => `<li><button class="row" data-do="openEx:${e.id}"><span class="g"><span>${esc(e.name)}</span><span class="sub">${S.never.has(e.id) ? 'Hidden from your plan' : esc(kit(e))}</span></span>${e.fig ? fig(e.fig, 'thumb') : ''}${ic('chev', 'chev')}</button></li>`;

const NEW = ['goblet-squat', 'kettlebell-swing', 'suspension-row'];
/** ctx = { slot, i } when opened from a day. */
export const exerciseScreen = (id, ctx) => ({
  title: EX[id].name, always: false,
  actions: () => `<button class="ib" data-do="exMenu:${cid(id, ctx)}" aria-label="More">${ic('more')}</button>`,
  body() {
    const s = ctx && slot(ctx.slot); const it = s?.items[ctx.i]; const e = EX[it?.ex || id]; const h = HISTORY[e.id];
    const video = `https://www.youtube.com/results?search_query=${encodeURIComponent(e.search || `${e.name} form`)}`;
    return `${e.fig ? fig(e.fig, 'wide', `Drawing of ${e.name}. ${e.cue}`) : ''}${NEW.includes(e.fig) ? '<p class="foot" style="margin:-8px 0 14px">New drawing, waiting for your approval</p>' : ''}
    <h1 class="large">${esc(e.name)}</h1><p style="margin-top:8px">${esc(e.cue)}</p>
    ${it && s.status !== 'done' ? `<h3 class="sec">${s.id === S.today ? 'Today' : s.id === 'made' ? 'This session' : s.day}</h3><p class="num">${esc(target(it))}</p>${it.why ? `<p class="sub">${esc(it.why)}</p>` : ''}<div class="actions" style="margin-bottom:0"><button class="btn" data-do="daySwap:${ctx.slot}:${ctx.i}">Swap exercise</button></div>` : ''}
    <ul class="list" style="margin-top:${it ? 16 : 20}px"><li><a class="row act" href="${video}" target="_blank" rel="noopener"><span class="g">Watch a video</span></a></li>
    ${[['Works', e.muscles], ['Needs', kit(e)], ['Level', e.level], ...(e.dose ? [['Dose', doseText(e.dose, e.id)]] : [])].map(([a, b]) => `<li><div class="row"><span class="g">${a}</span><span class="v">${esc(b)}</span></div></li>`).join('')}
    <li><div class="row"><span class="g"><span>Moving up</span><span class="sub">${esc(e.prog)}</span></span></div></li></ul>
    ${['Cardio', 'Mobility'].includes(e.pattern) ? '' : `<ul class="list" style="margin-top:0;border-top:.5px solid var(--line)">${link({ label: 'Path and forecast', sub: pathOf(e.id).stages.length > 1 ? 'What comes next, and where you could be in a year' : 'Where you could be in a year', act: `lift:${e.id}` })}</ul>`}
    ${e.easier || e.harder ? `<h3 class="sec">Versions</h3><ul class="list">${e.easier ? link({ label: EX[e.easier].name, sub: 'Easier', act: `openEx:${e.easier}` }) : ''}${e.harder ? link({ label: EX[e.harder].name, sub: 'Harder', act: `openEx:${e.harder}` }) : ''}</ul>` : ''}
    ${h ? `<h3 class="sec">Your history</h3><ul class="list">${[...h].reverse().map(([w, kg, n]) => `<li><div class="row num"><span class="g">${w}</span><span class="v">${kg} kg × ${n}</span></div></li>`).join('')}</ul>` : ''}`;
  },
});
const cid = (id, ctx) => (ctx ? slot(ctx.slot).items[ctx.i].ex : id);
on({
  libP: (p) => { L.p = p; refresh(); $('.tab.on .screen:last-child .body').scrollTop = 0; }, library: () => { closeSheet(true); L.q = ''; push(libraryScreen); }, openEx: (id) => push(exerciseScreen(id)),
  libMenu: () => menu('Show', [['My equipment only', 'libAll:', '', L.every ? '' : 'Showing now'], ['Every exercise', 'libAll:1', '', L.every ? 'Showing now' : '']]), libAll: (v) => { L.every = v === '1'; refresh(); },
  exMenu: (id) => menu(EX[id].name, [['Add to a new workout', `exAdd:${id}`], S.never.has(id) ? ['Show it again', `exBack:${id}`] : ['Never show me this', `neverAsk:${id}`, 'del']]),
  exBack: (id) => { S.never.delete(id); refresh(); toast('Back in your suggestions'); }, exAdd: (id) => addToWorkout(id),
  daySwap(sid, i) { const s = slot(sid); openSwap(s.items[i].ex, s.items.filter((x) => x.ex).map((x) => x.ex), (to, scope) => { const from = s.items[i].ex; swapItem(s.items[i], to); if (scope === 'always') S.week.filter((d) => d.status !== 'done').forEach((d) => d.items.forEach((x) => x.ex === from && swapItem(x, to))); }); },
});

/* ---------- picker ---------- */
let K = null;
export function pickExercises({ title = 'Add exercises', only, done }) {
  K = { q: '', p: only || 'All', sel: [], done, only };
  sheet({ title, tall: true,
    body: () => `${searchBox('pickq', K.q, 'Search')}${only ? '' : chips(K.p, 'pickP', 'All')}<ul class="list" style="margin-top:14px">${Object.values(EX).filter((e) => have(e.id) && !S.never.has(e.id) && (K.p === 'All' ? !['Mobility', 'Cardio'].includes(e.pattern) || K.q : e.pattern === K.p) && match(e, K.q)).map((e) => pick({ label: e.name, sub: kit(e), on: K.sel.includes(e.id), act: `pickEx:${e.id}` })).join('') || '<li><div class="row dim">No match in your equipment</div></li>'}</ul>`,
    bar: () => `<button class="btn main" data-do="pickDone" ${K.sel.length ? '' : 'disabled'}>${K.sel.length ? `Add ${plural(K.sel.length, 'exercise')}` : 'Choose exercises'}</button>` });
}
onType('pickq', (v) => { K.q = v; });
on({ pickP: (p) => { K.p = p; refresh(); }, pickEx: (id) => { K.sel = K.sel.includes(id) ? K.sel.filter((x) => x !== id) : [...K.sel, id]; refresh(); }, pickDone: () => { const { done, sel } = K; closeSheet(); done(sel); refresh(); } });
