// Navigation, sheets, pop-ups and the parts every screen shares.
import { EX, ROUTINES, restOf } from './data.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- icons ---------- */
const P = {
  back: '<path d="M15 4.5 7.5 12 15 19.5"/>', chev: '<path d="m9 5 7 7-7 7"/>', check: '<path d="m5 12.5 4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', person: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.6-4 3.5-6 7.2-6s6.600 2 7.200 6"/>',
  today: '<rect x="4" y="5" width="16" height="15" rx="3.500"/><path d="M4 9.800h16M8.500 3v3.500M15.500 3v3.500"/><path d="M8.600 14.800h.01" stroke-width="3.200"/>',
  plan: '<path d="M9.500 6.500H20M9.500 12H20M9.500 17.500H20"/><path d="M4.800 6.500h.01M4.800 12h.01M4.800 17.500h.01" stroke-width="3"/>',
  library: '<path d="M8 7.500v9M4.800 9.500v5M16 7.500v9M19.200 9.500v5M8 12h8"/>', progress: '<path d="M4 18.500 9.500 12l4 3.500L20 7"/><path d="M15.500 6.500H20V11"/>',
  undo: '<path d="M8.500 5 4.500 9l4 4"/><path d="M5 9h9a5.500 5.500 0 0 1 0 11h-3"/>', prev: '<path d="M18 6v12l-8.500-6z"/><path d="M6.500 6v12"/>', next: '<path d="M6 6v12l8.500-6z"/><path d="M17.500 6v12"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', down: '<path d="m6 9.500 6 6 6-6"/>',
  list: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};
export const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

/* ---------- drawings, placed inline so the theme can recolour them ---------- */
const art = {}; let uses = 0;
export async function loadArt() {
  const ids = [...new Set(Object.values(EX).map((e) => e.fig).filter(Boolean))];
  await Promise.all(ids.map(async (id) => { try { const r = await fetch(`drawings/${id}.svg`); if (r.ok) art[id] = await r.text(); } catch { /* the cue is enough */ } }));
}
export function fig(id, cls, alt = '') {
  if (!art[id]) return '';
  uses += 1;
  return `<div class="fig ${cls}" ${alt ? `role="img" aria-label="${esc(alt)}"` : 'aria-hidden="true"'}>${art[id].replaceAll('"ah"', `"ah${uses}"`).replaceAll('#ah)', `#ah${uses})`)}</div>`;
}

/* ---------- actions: data-do="name:arg:arg" ---------- */
const actions = {};
export const on = (map) => Object.assign(actions, map);
export const run = (s, el) => { const [n, ...a] = s.split(':'); if (actions[n]) actions[n](...a, el); else console.error('No action', n); };
document.addEventListener('click', (e) => { const el = e.target.closest('[data-do]'); if (el && !el.disabled) run(el.dataset.do, el); });

/* ---------- tabs and pushed screens ---------- */
const TABS = [['today', 'Today'], ['plan', 'Plan'], ['progress', 'Progress']];
const roots = {}; const stacks = { today: [], plan: [], progress: [] };
let tab = 'today'; let app;
export const root = (name, def) => { roots[name] = def; };

/** The design concept in use, or null for the current design. It can supply a tab's heading and buttons. */
let skin = null;
export const setSkin = (id, x) => { skin = x || null; app.dataset.design = id; };

const headOf = (s) => `${skin.head(s)}<div class="side">${(s.id === 'today' && skin.actions || s.actions)()}</div>`;
/** For the swiping on Today, which changes the day without redrawing the screen. */
export function todayHead(el) {
  const t = document.createElement('template'); t.innerHTML = headOf(stacks.today[0]); const nav = $('.nav', el);
  [...t.content.children].forEach((n, i) => { if (nav.children[i].outerHTML !== n.outerHTML) nav.children[i].replaceWith(n); }); // what has not changed stays put
}
export const onToday = () => tab === 'today' && stacks.today.length === 1;

/** A screen is { title, group, large, actions, body(), bar() }. */
function draw(s, el) {
  const keep = $('.body', el)?.scrollTop || 0; const side = s.el ? $('.chips', el)?.scrollLeft : 0; const reel = $('[data-reel]', el)?.scrollLeft;
  const focus = el.contains(document.activeElement) ? document.activeElement?.dataset?.do : null;
  const bar = s.bar?.() || ''; const own = s.isRoot && skin;
  el.className = `screen ${s.isRoot ? 'root' : ''} ${own ? 'own' : ''} ${s.group ? 'group' : ''} ${keep > 36 ? 'scrolled' : ''}`;
  el.innerHTML = own ? `<header class="nav">${headOf(s)}</header><div class="body">${s.body()}</div>` : `<header class="nav"><div class="side">${s.isRoot ? '' : `<button class="ib" data-do="back" aria-label="Back">${ic('back')}</button>`}</div>
    <div class="t ${s.always ? 'always' : ''}" ${s.large ? 'aria-hidden="true"' : ''}>${esc(s.title)}</div><div class="side" style="justify-content:flex-end">${s.actions?.() || ''}</div></header>
    <div class="body">${s.large ? `<h1 class="large">${esc(s.title)}</h1>` : ''}${s.body()}</div>${bar ? `<div class="bar">${bar}</div>` : ''}`;
  const b = $('.body', el); b.scrollTop = keep; if (side) $('.chips', el).scrollLeft = side;
  const r = $('[data-reel]', el); if (r) requestAnimationFrame(() => { r.scrollLeft = reel ?? Math.max(0, $('[data-now]', r).offsetLeft - r.firstElementChild.offsetLeft - 44); });
  b.addEventListener('scroll', () => { el.classList.toggle('scrolled', b.scrollTop > 36); more(el); }, { passive: true });
  if (focus) $$('[data-do]', el).find((x) => x.dataset.do === focus)?.focus({ preventScroll: true });
  s.el = el; s.after?.(el); if (el.isConnected) more(el); else requestAnimationFrame(() => more(el));
}
export function boot() {
  app = $('#app');
  app.innerHTML = `${TABS.map(([id]) => `<main class="tab" id="tab-${id}" aria-label="${id}"></main>`).join('')}
    <div id="probe" aria-hidden="true" style="position:absolute;width:10rem;height:1px;visibility:hidden"></div><nav class="tabbar" role="tablist" aria-label="Main">${TABS.map(([id, n]) => `<button role="tab" data-do="tab:${id}" aria-selected="false">${ic(id)}<span>${n}</span></button>`).join('')}</nav><button class="fab" data-do="addMenu" aria-label="New workout">${ic('plus')}</button>`;
  for (const [id] of TABS) { const s = { ...roots[id], id, isRoot: true }; stacks[id] = [s]; const el = document.createElement('section'); $(`#tab-${id}`).append(el); draw(s, el); }
  sizes(); new ResizeObserver(sizes).observe($('#probe')); new ResizeObserver(sizes).observe(app); showTab('today');
}
function sizes() { const w = app.clientWidth; const rem = $('#probe').getBoundingClientRect().width / 10; app.classList.toggle('narrow', w < 350); app.classList.toggle('xl', w / rem < 15); }
/** A hairline above the bottom button when there is more to scroll. */
export const more = (el) => { const b = $('.body', el); if (b) el.classList.toggle('more', b.scrollHeight - b.scrollTop - b.clientHeight > 4); };
export function showTab(id) {
  if (id === tab && stacks[id].length > 1) { while (stacks[id].length > 1) stacks[id].pop().el.remove(); }
  tab = id;
  $$('.tab').forEach((t) => t.classList.toggle('on', t.id === `tab-${id}`));
  $$('.tabbar button').forEach((b) => b.setAttribute('aria-selected', b.dataset.do === `tab:${id}`));
  $('.tabbar').hidden = false; refresh();
}
const top = () => stacks[tab][stacks[tab].length - 1];
/** Redraws the visible screen, and the one below it so going back is up to date. */
export function refresh() {
  if (layers.full) { layers.full.draw(); }
  stacks[tab].slice(-2).forEach((s) => s.el && draw(s, s.el));
  tabbar();
  if (layers.sheets.length) layers.sheets[layers.sheets.length - 1].draw();
}
function tabbar() { const t = $('.tabbar'); const show = stacks[tab].length === 1; t.style.visibility = $('.fab').style.visibility = show ? '' : 'hidden'; inertAll(); }
export function push(s) {
  if (stacks[tab].includes(s)) return; // a second tap while it slides in
  const el = document.createElement('section'); stacks[tab].push(s); draw(s, el); $(`#tab-${tab}`).append(el); el.classList.add('push');
  el.addEventListener('animationend', () => el.classList.remove('push'), { once: true }); tabbar(); el.tabIndex = -1; el.focus({ preventScroll: true });
}
export function pop(now) {
  if (stacks[tab].length < 2) return;
  const s = stacks[tab].pop(); draw(top(), top().el); tabbar();
  if (now || matchMedia('(prefers-reduced-motion: reduce)').matches) { s.el.remove(); return; }
  s.el.animate([{ transform: s.el.style.transform || 'none' }, { transform: 'translateX(100%)' }], { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' }).onfinish = () => s.el.remove();
}
export function popToRoot() { while (stacks[tab].length > 2) stacks[tab].splice(-2, 1)[0].el.remove(); pop(true); }
on({ back: () => pop(), tab: (id) => showTab(id) });

/* swipe back from the left edge */
let edge = null;
document.addEventListener('touchstart', (e) => {
  const x = e.touches[0].clientX - (app?.getBoundingClientRect().left || 0);
  edge = x < 28 && stacks[tab].length > 1 && !layers.full && !layers.sheets.length && !layers.pop ? { x, el: top().el, w: app.clientWidth, d: 0 } : null;
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!edge) return; edge.d = Math.max(0, e.touches[0].clientX - app.getBoundingClientRect().left - edge.x);
  edge.el.classList.add('drag'); edge.el.style.transform = `translateX(${edge.d}px)`; if (e.cancelable && edge.d > 6) e.preventDefault();
}, { passive: false });
const edgeEnd = () => {
  if (!edge) return; const { el, d, w } = edge; edge = null; if (!d) return;
  if (d > w * 0.33) pop(); else { el.style.transform = ''; el.classList.remove('drag'); }
};
document.addEventListener('touchend', edgeEnd); document.addEventListener('touchcancel', edgeEnd);

/* ---------- layers ---------- */
const layers = { full: null, sheets: [], pop: null };
let lastFocus = [];
function inertAll() {
  const over = layers.sheets.length || layers.pop;
  $$('.tab, .tabbar, .fab').forEach((x) => { x.inert = !!(layers.full || over); });
  if (layers.full) layers.full.el.inert = !!over;
  layers.sheets.forEach((s, i) => { s.el.inert = !!layers.pop || i < layers.sheets.length - 1; });
}
const shade = (cls = '') => { const d = document.createElement('div'); d.className = `shade ${cls}`; app.append(d); return d; };

/** Full-screen space: workout and setup. def.render(el) draws everything. */
export function openFull(def) {
  const el = document.createElement('section'); el.className = 'full'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', def.label);
  app.append(el); layers.full = { el, draw: () => def.render(el) }; layers.full.draw(); el.tabIndex = -1; el.focus({ preventScroll: true }); inertAll();
}
export function closeFull() {
  const f = layers.full; if (!f) return; layers.full = null; f.el.classList.add('closing'); setTimeout(() => f.el.remove(), 290); refresh(); inertAll();
}
/** True while a sheet or pop-up is open, so timers can wait. */
export const covered = () => !!(layers.sheets.length || layers.pop);
export const fullEl = () => layers.full?.el;

/** Sheet: { title, body(), bar(), tall, left, right }. */
export function sheet(def) {
  lastFocus.push(document.activeElement);
  const sh = shade(); const el = document.createElement('section'); el.className = `sheet ${def.tall ? 'tall' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', def.title);
  if (layers.sheets.length) { sh.style.zIndex = 22 + layers.sheets.length * 2; el.style.zIndex = 23 + layers.sheets.length * 2; }
  app.append(el);
  const s = { el, sh, def, draw() {
    const keep = $('.body', el)?.scrollTop || 0; const chips = $$('.chips', el).map((c) => c.scrollLeft); const act = el.contains(document.activeElement) ? document.activeElement : null; const id = act?.id; const d = act?.dataset?.do; const sel = act?.selectionStart; const bar = def.bar?.() || '';
    el.innerHTML = `<div class="grab"></div><header class="nav"><div class="side">${def.left?.() ?? `<button class="ib" data-do="closeSheet" aria-label="Close">${ic('x')}</button>`}</div><h2 class="t always">${esc(def.title)}</h2><div class="side" style="justify-content:flex-end">${def.right?.() || ''}</div></header><div class="body">${def.body()}</div>${bar ? `<div class="bar">${bar}</div>` : ''}`;
    $('.body', el).scrollTop = keep; $$('.chips', el).forEach((c, i) => { c.scrollLeft = chips[i] || 0; });
    if (id && $(`#${id}`, el)) { const f = $(`#${id}`, el); f.focus({ preventScroll: true }); try { f.setSelectionRange(sel, sel); } catch { /* not text */ } } else if (d) $$('[data-do]', el).find((x) => x.dataset.do === d)?.focus({ preventScroll: true });
    def.after?.(el); more(el); $('.body', el).addEventListener('scroll', () => more(el), { passive: true });
  } };
  layers.sheets.push(s); s.draw(); sh.addEventListener('click', () => closeSheet()); el.tabIndex = -1; el.focus({ preventScroll: true }); inertAll(); dragDown(s);
  return s;
}
function dragDown(s) {
  let y = null; let d = 0;
  s.el.addEventListener('touchstart', (e) => { y = e.target.closest('.grab, .nav') ? e.touches[0].clientY : null; d = 0; }, { passive: true });
  s.el.addEventListener('touchmove', (e) => { if (y == null) return; d = Math.max(0, e.touches[0].clientY - y); s.el.style.transform = `translateY(${d}px)`; if (e.cancelable) e.preventDefault(); }, { passive: false });
  s.el.addEventListener('touchend', () => { if (y == null) return; y = null; s.el.style.transform = ''; if (d > 90) closeSheet(); });
}
export function closeSheet(all) {
  do {
    const s = layers.sheets.pop(); if (!s) break; s.def.onClose?.(); s.el.classList.add('closing'); s.sh.classList.add('closing'); setTimeout(() => { s.el.remove(); s.sh.remove(); }, 270);
    const f = lastFocus.pop(); inertAll(); if (f?.isConnected) f.focus({ preventScroll: true });
  } while (all === true && layers.sheets.length);
}
on({ closeSheet: () => closeSheet() });

/** Menu: a short sheet of actions. items: [label, action, 'del'?] */
export function menu(title, items) {
  sheet({ title, body: () => `<ul class="list">${items.map(([l, a, c = '', sub = '']) => `<li><button class="row ${c}" data-do="menuPick" data-then="${esc(a)}"><span class="g"><span>${esc(l)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span></button></li>`).join('')}</ul>` });
}
on({ menuPick: (el) => { const a = el.dataset.then; closeSheet(); run(a, el); } });

/** Centred pop-up. buttons: [label, action|null, 'main'|'danger'|''] */
export function ask(title, text, buttons) {
  closePop(); const sh = shade('top'); const el = document.createElement('section'); el.className = 'pop'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
  el.innerHTML = `<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}${buttons.map(([l, a, c = '']) => `<button class="btn ${c}" data-do="popPick" data-then="${esc(a || '')}">${esc(l)}</button>`).join('')}`;
  app.append(el); layers.pop = { el, sh, f: document.activeElement }; inertAll(); $('.btn', el).focus({ preventScroll: true, focusVisible: false });
}
/** The same pop-up with a number to type. done(value) runs on Save. */
let typed = null;
export function askNumber(title, value, unit, done, { decimal = false, extra = '' } = {}) {
  typed = done; ask(title, '', [['Save', 'numSave', 'main'], ['Cancel', null]]); const el = layers.pop.el; el.classList.add('type');
  $('h2', el).insertAdjacentHTML('afterend', `<label class="entry"><input id="numin" type="text" inputmode="${decimal ? 'decimal' : 'numeric'}" value="${value}" aria-label="${esc(title)}" autocomplete="off"><span>${esc(unit)}</span></label>${extra}`);
  const i = $('#numin', el); i.focus({ preventScroll: true }); i.select(); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('.btn.main', el).click(); } });
}
export function closePop() { const p = layers.pop; if (!p) return; layers.pop = null; p.el.remove(); p.sh.remove(); inertAll(); if (p.f?.isConnected) p.f.focus({ preventScroll: true }); }
on({ popPick: (el) => { const a = el.dataset.then; if (a === 'numSave') { const v = parseFloat($('#numin').value.replace(',', '.')); closePop(); if (Number.isFinite(v) && v >= 0) typed(v); else toast('That was not a number'); return; } closePop(); if (a) run(a, el); } });
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (layers.pop) closePop(); else if (layers.sheets.length) closeSheet(); else if (!layers.full) pop(); });

let tt; export function toast(t) { $('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; app.append(d); clearTimeout(tt); tt = setTimeout(() => d.remove(), 2400); }

/* ---------- shared pieces ---------- */
/** The one menu, in the same corner of every tab. */
/** A session's name with its "..." on the same line. */
export const sessionHead = (name, act) => `<div class="head"><h2 class="title">${esc(name)}</h2><button class="ib" data-do="${act}" aria-label="More for ${esc(name)}">${ic('more')}</button></div>`;
/** A session in parts: warm-up, strength, cardio, mobility. Each part is a list of [item, position]. */
export function parts(items) {
  const part = (x) => (x.r === 'warmup' ? 'warm' : x.r ? 'mobility' : x.iv || EX[x.ex].pattern === 'Cardio' ? 'cardio' : 'strength'); const out = [];
  items.forEach((x, i) => { if (!i || part(x) !== part(items[i - 1])) out.push([]); out.at(-1).push([x, i]); }); return out;
}
/** A session's list, with a divider between its parts. */
export const sections = (items, row) => parts(items).map((p) => `<ul class="list">${p.map(([x, i]) => row(x, i)).join('')}</ul>`).join('<hr class="cut">');
export const menuButton = () => `<button class="ib" data-do="mainMenu" aria-label="Menu">${ic('list')}</button>`;
export const seg = (label, opts, val, act) => `<div class="seg" role="radiogroup" aria-label="${esc(label)}">${opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<button role="radio" aria-checked="${String(v) === String(val)}" data-do="${act}:${v}">${esc(l)}</button>`; }).join('')}</div>`;
export const pick = ({ label, sub, on: sel, act, extra = '' }) => `<li><button class="row ${sel ? 'on' : ''}" role="checkbox" aria-checked="${!!sel}" data-do="${act}"><span class="g"><span>${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span>${extra}<span class="mark">${ic('check')}</span></button></li>`;
export const radio = ({ label, sub, on: sel, act }) => `<li><button class="row" role="radio" aria-checked="${!!sel}" data-do="${act}"><span class="g"><span class="${sel ? 'b' : ''}">${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span>${sel ? ic('check', 'tick') : '<span style="width:22px"></span>'}</button></li>`;
export const link = ({ label, sub, value, act, lead = '', cls = '' }) => `<li><button class="row ${cls}" data-do="${act}">${lead}<span class="g"><span>${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span>${value ? `<span class="v">${esc(value)}</span>` : ''}${ic('chev', 'chev')}</button></li>`;
export const stepper = (label, act, { min = false, max = false } = {}) => `<span class="step" role="group" aria-label="${esc(label)}"><button data-do="${act}:-1" aria-label="Less, ${esc(label)}" ${min ? 'disabled' : ''}>${ic('minus')}</button><button data-do="${act}:1" aria-label="More, ${esc(label)}" ${max ? 'disabled' : ''}>${ic('plus')}</button></span>`;

/* A planned session is a type (Strength, Intervals, Endurance, Mobility) and a focus, which tells two of the same type apart. */
const TYPES = { Strength: 'Strength', 'VO2 max': 'Intervals', Endurance: 'Endurance', Mobility: 'Mobility', Rest: 'Rest' };
export const typeOf = (s) => TYPES[s.kind] || 'Workout';
const low = (t) => t[0].toLowerCase() + t.slice(1);
/** "Pull and carry". Cardio takes it from the work itself: "1 min efforts", "Easy row". */
export function focusOf(s) {
  if (s.focus || s.status === 'rest') return s.focus || '';
  if (s.name) { const t = s.name.replace(`${typeOf(s)}, `, ''); return t === typeOf(s) ? '' : t[0].toUpperCase() + t.slice(1); }
  const x = (s.full || s.items).find((i) => i.iv || (i.ex && EX[i.ex].pattern === 'Cardio')); if (!x) return '';
  if (x.iv) return `${x.iv[1] % 60 ? `${x.iv[1]} sec` : `${x.iv[1] / 60} min`} efforts`;
  return (x.n ?? EX[x.ex].n) >= 40 ? `Long ${low(EX[x.ex].name)}` : EX[x.ex].name;
}
/** In one line: "Strength, pull and carry". */
export const nameOf = (s) => s.name || [typeOf(s), low(focusOf(s) || ' ').trim()].filter(Boolean).join(', ');

export const itemName = (it) => (it.r ? ROUTINES[it.r].name : EX[it.ex].name);
/** A count with its unit. Races show as minutes and seconds. */
export const amount = (e, n) => (e.race ? mmss(n) : `${n} ${{ reps: 'reps', sec: 'sec', m: 'm', min: 'min', rounds: 'rounds' }[e.unit]}`);
const U = { reps: '', sec: ' sec', m: ' m', min: ' min', rounds: ' rounds' };
/** The target in words: "20 kg, 3 × 8 each side". */
export function target(it) {
  if (it.r) return `${plural(ROUTINES[it.r].moves.length, 'move')}, ${ROUTINES[it.r].min} min`;
  if (it.iv) { const f = (s) => (s % 60 ? `${s} sec` : `${s / 60} min`); return `${it.iv[0]} × ${f(it.iv[1])} hard, ${f(it.iv[2])} easy`; }
  const e = EX[it.ex]; if (e.race) return `Beat ${mmss(it.n ?? e.n)}`; const sets = it.sets ?? e.sets; const n = it.n ?? e.n; const kg = 'kg' in it ? it.kg : e.kg;
  return [kg ? `${kg} kg` : '', it.note, `${sets > 1 ? `${sets} × ` : ''}${n}${sets > 1 || e.unit !== 'reps' ? U[e.unit] : ' reps'}${e.side ? ' each side' : ''}`].filter(Boolean).join(', ');
}
export function minutes(items) { return items.reduce((a, it) => a + (it.r ? ROUTINES[it.r].min : it.iv ? Math.round((it.iv[0] * (it.iv[1] + it.iv[2])) / 60) : EX[it.ex].race ? 10 : EX[it.ex].unit === 'min' ? it.n ?? EX[it.ex].n : EX[it.ex].unit === 'rounds' ? 20 : Math.round(((it.sets ?? EX[it.ex].sets) * ((EX[it.ex].side ? 69 : 33) + restOf(it))) / 60)), 0); }
