// The Plans tab: the plan you are on, a library of plans, plans and workouts you make yourself, and ready-made workouts.
import { EX, EQ, EQ1 } from './data.js';
import { S, slot, have } from './state.js';
import { $, on, push, pop, popToRoot, refresh, sheet, closeSheet, menu, ask, toast, esc, ic, link, seg, plural, minutes, typeOf, focusOf, nameOf, target, itemName, sections, showTab } from './ui.js';
import { K, plain, weekList, resetWeek } from './block.js';
import { choose, cardio, DAYS } from './pick.js';
import { openBuilder, keepWorkout, fromItems, flat } from './build.js';
import { startWorkout, kindOf } from './workout.js';
import { startAt } from './paths.js';
import { scene, cardList, pic } from './looks.js';
import { daysLeft, dayNote, addTo } from './makeup.js';
import { planNow, planNext, planBody, toSession } from './plan.js';

/* ---------- plans ---------- */
/* focus, days and min build the week from your equipment. rows fixes some days. needs is what it cannot do without. */
const PULLUP = ['hang', 'scap', 'negs', 'bandpu']; const ROWS = ['susrow', 'row'];
export const LIBRARY = [
  { id: 'balanced', name: 'Balanced', word: 'Balanced', img: 'wed', focus: 'balanced', days: 5, min: 45, weeks: 12, tags: ['Strength', 'Cardio'], about: 'Strength, VO2 max, endurance and mobility share the week. A good place to start, and to come back to.' },
  { id: 'strength', name: 'Strength first', word: 'Strength', img: 'mon', focus: 'strength', days: 5, min: 45, weeks: 12, tags: ['Strength'], about: 'Most days are strength, built on the same main lifts so the weights can climb. Cardio holds steady.' },
  { id: 'cardio', name: 'VO2 max and endurance', word: 'Cardio', img: 'tue', focus: 'cardio', days: 5, min: 45, weeks: 12, tags: ['Cardio'], about: 'Hard intervals and easy minutes come first. Whole body strength keeps what you have built.' },
  { id: 'row2k', name: 'Faster 2 km row', word: 'Row', img: 'thu', focus: 'cardio', days: 4, min: 45, weeks: 8, tags: ['Cardio'], needs: ['rower'], rows: { Mon: 'Intervals, long', Tue: 'Strength, whole body, squat first', Thu: 'Intervals', Fri: 'Endurance, long' }, about: 'Long and short intervals on the rower, one long easy row and one strength day. Ends with a 2 km retest.' },
  { id: 'pullup', name: 'First pull-up', word: 'Pull-up', img: 'fri', focus: 'strength', days: 3, min: 45, weeks: 8, tags: ['Strength'], needs: ['bar'], rows: { Mon: ['Strength, pull-up practice', PULLUP], Wed: 'Strength, squat and press', Fri: ['Strength, hangs and rows', ['hang', 'negs', ...ROWS]] }, about: 'Hangs, scap pulls, slow negatives and band-assisted reps, twice a week. One other strength day keeps the rest of you going.' },
  { id: 'bells', name: 'Kettlebells only', word: 'Kettlebell', img: 'dusk', focus: 'strength', days: 4, min: 30, weeks: 8, kit: ['kb'], tags: ['Strength', 'Short', 'Little equipment'], needs: ['kb'], about: 'Strength with kettlebells and your own body weight, plus a day of intervals.' },
  { id: 'quick', name: '20 minutes a day', word: 'Short', img: 'gold', focus: 'balanced', days: 4, min: 20, weeks: 8, tags: ['Short'], about: 'For busy months. Two main lifts on strength days, and short cardio. Enough to hold on to what you have.' },
  { id: 'travel', name: 'No equipment', word: 'Travel', img: 'thu', focus: 'balanced', days: 3, min: 30, weeks: 4, kit: [], tags: ['Short', 'Little equipment'], about: 'Body weight strength and brisk cardio for time away. Your usual lifts wait at the level you left them.' },
  { id: 'mobility', name: 'Mobility reset', word: 'Mobility', img: 'sat', focus: 'balanced', days: 5, min: 20, weeks: 4, tags: ['Mobility', 'Short'], guided: true, rows: { Mon: 'Mobility, hips and back', Tue: 'Endurance, easy', Wed: 'Mobility, upper back', Thu: 'Mobility, hips and back', Fri: 'Mobility, full flow' }, about: 'Four easier weeks of guided stretching with one easy cardio day. Useful after a hard block.' },
  { id: 'rotate', name: 'Rotating focus', word: 'Rotating', img: 'mon', focus: 'rotate', days: 5, min: 45, weeks: 12, tags: ['Strength', 'Cardio'], about: 'Four weeks each of strength, VO2 max and endurance. Starts with strength.' },
];
const missing = (p) => (p.needs || []).filter((x) => !S.kit[S.loc].includes(x)).map((x) => (EQ[x] || EQ1[x]).toLowerCase());
/** Training days in a week. Rest and optional days do not count. */
const trains = (week) => week.filter((r) => r[1] !== 'Rest' && r[4]?.status !== 'optional').length;
const long = (p) => `${p.weeks} weeks, ${plural(p.week ? trains(p.week) : p.days, 'day')}`;
const isNow = (p) => !p.own && !S.year[0].name && S.year[0].focus === p.focus && LIBRARY.find((x) => x.focus === p.focus) === p;

const tile = ({ img, name, sub, act, badge = '' }) => `<button class="shelf" data-do="${act}"><span class="art" style="background-image:url(scenes/${img}.jpg)">${badge ? `<span class="badge">${badge}</span>` : ''}</span><span class="b">${esc(name)}</span><span class="sub num">${esc(sub)}</span></button>`;
const chips = (all, val, act, label) => `<div class="chips" role="radiogroup" aria-label="${label}">${all.map((p) => `<button class="chip" role="radio" aria-checked="${p === val}" data-do="${act}:${p}">${p}</button>`).join('')}</div>`;

/* ---------- the tab ---------- */
const L = { view: 'plans', tag: 'All', type: 'All' };
const used = (p) => p.week.some((r) => r[1] !== 'Rest'); /* a plan left empty is not kept */
/** The plan you are on comes first, and stays there whichever library is showing. */
const current = () => { const now = planNow(); const next = planNext();
  return `${scene({ img: 'wed', word: now.word, name: 'Your plan', tag: now.line, act: 'myPlan', more: 'planMenu', cls: 'short', label: `Your plan, ${now.name}. ${now.line}. Open` })}${now.bar}
    ${S.paused ? '<div class="actions"><button class="btn main" data-do="resume">Restart the plan</button></div>' : ''}<ul class="list">${link({ label: `Next: ${next.name}`, sub: next.line, act: 'year' })}</ul>`; };
const plansView = () => {
  const own = S.plans.filter(used); const l = LIBRARY.filter((p) => !isNow(p) && (L.tag === 'All' || p.tags.includes(L.tag)));
  return `<button class="btn main" data-do="planNew">Create a plan</button>
    ${own.length ? `<h3 class="sec">Your plans</h3><ul class="list">${own.map((p) => link({ label: p.name, sub: long(p), act: `planOwn:${S.plans.indexOf(p)}` })).join('')}</ul>` : ''}
    <h3 class="sec">Ready-made</h3>${chips(['All', 'Strength', 'Cardio', 'Mobility', 'Short', 'Little equipment'], L.tag, 'libTag', 'Kind of plan')}<div class="shelves">${l.map((p) => tile({ img: p.img, name: p.name, sub: missing(p).length ? `Needs a ${missing(p).join(', ')}` : long(p), act: `planOpen:${p.id}`, badge: S.year[1].name === p.name ? 'Next' : '' })).join('')}</div>`;
};
const TYPES = ['All', 'Strength', 'Intervals', 'Endurance', 'Mobility'];
const count = (items) => { const n = items.filter((x) => x.ex && !x.iv && EX[x.ex].pattern !== 'Cardio').length; return n ? plural(n, 'exercise') : ''; };
const size = (items) => [`${minutes(items)} min`, count(items)].filter(Boolean).join(', ');
const workoutsView = () => `<div class="pair"><button class="btn main" data-do="buildStart">Build your own</button><button class="btn" data-do="make">Make me one</button></div>
    ${S.saved.length ? `<h3 class="sec">Your workouts</h3><ul class="list">${S.saved.map((w, i) => link({ label: w.name, sub: `${typeOf({ kind: kindOf(flat(w.blocks)) })}, about ${w.min} min`, act: `openSaved:${i}` })).join('')}</ul>` : ''}
    <h3 class="sec">Ready-made</h3>${chips(TYPES, L.type, 'libType', 'Kind of workout')}<div class="shelves">${READY.map((r) => [r, ready(r.id)]).filter(([, w]) => w && (L.type === 'All' || typeOf(w) === L.type)).map(([r, w]) => tile({ img: pic(w), name: focusOf(w), sub: L.type === 'All' ? `${typeOf(w)}, ${minutes(w.items)} min` : size(w.items), act: `wOpen:${r.id}` })).join('')}</div>`;
export const plansBody = () => `${current()}<section class="lib"><h2 class="title">Library</h2><div class="onview">${seg('Library', [['plans', 'Plans'], ['workouts', 'Workouts']], L.view, 'libView')}</div>${L.view === 'plans' ? plansView() : workoutsView()}</section>`;
export const showWorkouts = () => { L.view = 'workouts'; L.type = 'All'; popToRoot(); showTab('plan'); toLibrary(); };
/** Brings the library to the top of the screen. */
const toLibrary = () => { const b = $('#tab-plan .body'); const l = $('#tab-plan .lib'); if (l) b.scrollTop += l.getBoundingClientRect().top - b.getBoundingClientRect().top - 12; };

/* ---------- one plan ---------- */
let P = null;
const ORDER = ['Strength', 'Intervals', 'Endurance', 'Mobility'];
const mixOf = () => { const n = {}; for (const r of K.week) { if (r[1] === 'Rest') continue; if (r[4]?.status === 'optional') continue; const t = r[4] ? typeOf(r[4]) : r[1].split(',')[0]; n[t] = (n[t] || 0) + 1; } const l = ORDER.filter((t) => n[t]).map((t) => plural(n[t], `${t.toLowerCase().replace(/s$/, '')} day`)); return l.length ? `${l.join(', ')}.` : 'Nothing in it yet. Tap a day to add a workout.'; };
/** How long the sessions really are, shortest to longest. */
const lengths = () => { const l = K.week.map(toSession).filter((s) => s.status !== 'rest').map((s) => minutes(s.items)).sort((a, b) => a - b); return !l.length ? '' : l[0] === l.at(-1) ? `${l[0]} min each` : `${l[0]} to ${l.at(-1)} min`; };
const planPage = { get title() { return P.name; },
  body: () => { const m = missing(P); const d = trains(K.week); return `${scene({ img: P.img, word: P.word, name: `${P.weeks} weeks`, tag: lengths() ? `${plural(d, 'day')} a week, ${lengths()}` : 'Nothing in it yet', cls: 'short', more: P.own ? 'planMore' : '' })}
    ${P.own ? `<label class="sr" for="pname">Plan name</label><input class="field" id="pname" value="${esc(P.name)}" placeholder="Name">` : `<h2 class="title intro">${esc(P.name)}</h2><p>${esc(P.about)}</p>`}
    ${m.length ? `<p class="foot needs">Needs a ${m.join(', ')}, which is not in your ${S.loc} equipment.</p>` : ''}
    ${P.own ? `<p class="gh" style="margin-inline:0">Weeks</p>${seg('Weeks', [4, 8, 12], P.weeks, 'planLen')}` : P.rows ? '' : `<p class="gh" style="margin-inline:0">Days a week</p>${seg('Days a week', [3, 4, 5, 6], K.days, 'kDays')}`}
    ${P.guided ? '' : `<p class="gh" style="margin-inline:0">Minutes a session, at most</p>${seg('Minutes a session', [20, 30, 45, 60], K.min, 'kMin')}`}
    <h3 class="sec">The week</h3><p class="foot mixof">${mixOf()}</p>${weekList(true)}<p class="foot" style="margin-top:10px">Tap a day to change it. Main lifts stay the same so they can progress, and every fourth week is lighter.</p>`; },
  bar: () => `<button class="btn main" data-do="kStart" ${K.week.some((r) => r[1] !== 'Rest') ? '' : 'disabled'}>Use this plan</button>` };
const open = (p) => { P = p; Object.assign(K, { focus: p.focus, days: p.days, min: p.min, kit: p.kit || null, rows: p.rows || null, own: p.own ? p : null, name: p.name, weeks: p.weeks, week: p.own ? p.week : null }); if (!p.own) resetWeek(); push(planPage); };
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const create = (name, week, from = {}) => { closeSheet(); const p = { own: true, name, word: 'My plan', img: 'gold', focus: from.focus || 'balanced', days: 0, min: from.min || 45, weeks: from.weeks || 8, week }; S.plans.push(p); open(p); };
/** The plan you are on, as rows that can be edited. */
export const nowRows = () => S.base.map((s, i) => { const d = DOW[i]; if (s.status === 'rest') return [d, 'Rest', '', []]; const items = structuredClone(s.items).map(({ got, next, why, last, ...x }) => x); return [d, nameOf(s), `About ${minutes(items)} min${s.status === 'optional' ? ', optional' : ''}`, [], { ...(s.status === 'optional' ? { status: 'optional' } : {}), kind: s.kind, focus: focusOf(s), items }]; });
document.addEventListener('input', (e) => { if (e.target.id === 'pname') { P.name = K.name = e.target.value.trim() || 'My plan'; } });
on({
  libView: (v) => { L.view = v; refresh(); }, libTag: (v) => { L.tag = v; refresh(); }, libType: (v) => { L.type = v; refresh(); },
  myPlan: () => push({ title: planNow().name, body: () => { const now = planNow(); return `${scene({ img: 'wed', word: now.word, name: 'Your plan', tag: now.line, cls: 'short', more: 'planMenu' })}${planBody()}`; } }),
  planOpen: (id) => open(LIBRARY.find((p) => p.id === id)), planOwn: (i) => open(S.plans[i]), planLen: (n) => { P.weeks = K.weeks = +n; refresh(); },
  planNew: () => sheet({ title: 'Create a plan', body: () => `<ul class="list">${link({ label: 'Start with an empty week', sub: 'Choose what goes on each day', act: 'planBlank' })}${link({ label: 'Copy the plan you are on', sub: `${planNow().name}, then change what you like`, act: 'planCopy' })}</ul><p class="gh">Or start from the library</p><ul class="list">${LIBRARY.filter((p) => !isNow(p)).map((p) => link({ label: p.name, sub: long(p), act: `planFrom:${p.id}` })).join('')}</ul>` }),
  planBlank: () => create('My plan', DOW.map((d) => [d, 'Rest', '', []])), planCopy: () => create(`${planNow().name} copy`, structuredClone(S.rows || nowRows()), { focus: S.year[0].focus, weeks: 12 }),
  planFrom: (id) => { const p = LIBRARY.find((x) => x.id === id); plain({ focus: p.focus, days: p.days, min: p.min, kit: p.kit || null, rows: p.rows || null }); resetWeek(); create(`${p.name} copy`, K.week, p); },
  planMore: () => menu(P.name, [['Make a copy', 'planDup'], ['Delete this plan', 'planDel', 'del']]), planDup: () => { const p = P; pop(true); create(`${p.name} copy`, structuredClone(p.week), p); },
  planDel: () => ask(`Delete ${P.name}?`, S.year[1].name === P.name ? 'It is lined up as your next block. That block stays. Your history stays too.' : 'The plan goes. Your workouts and history stay.', [['Delete', 'planGone', 'danger'], ['Cancel', null]]), planGone: () => { S.plans.splice(S.plans.indexOf(P), 1); pop(); toast('Plan deleted'); },
});

/* ---------- ready-made workouts, filled from what you own ---------- */
const lifts = (slots, kit) => choose(slots, kit).map((id) => { const { hit, ...x } = startAt(id); return x; }); const R = (r) => ({ r });
const strength = (focus, slots, end) => (kit) => ({ kind: 'Strength', focus, items: [R('warmup'), ...lifts(slots, kit), ...(end ? [R(end)] : [])] });
const fixed = (focus, ids, end) => (kit) => { const l = ids.filter((id) => have(id, kit)); return l.length > 1 ? { kind: 'Strength', focus, items: [R('warmup'), ...l.map((id) => { const { hit, ...x } = startAt(id); return x; }), R(end)] } : null; };
const hard = (iv) => (kit) => { const ex = ['rowint', 'bikeint', 'ropeint'].find((x) => have(x, kit)) || cardio('VO2 max', kit); return ex ? { kind: 'VO2 max', items: [R('warmup'), { ex, iv }] } : null; };
const easy = (l, n) => (kit) => { const ex = l.find((x) => have(x, kit)); return ex ? { kind: 'Endurance', items: [{ ex, sets: 1, n }, R('thu')] } : null; };
const guided = (focus, ...r) => () => ({ kind: 'Mobility', focus, items: r.map(R) });
const READY = [
  { id: 'whole', make: strength('Whole body', DAYS.whole.slice(0, 5), 'mon') }, { id: 'i60', make: hard([8, 60, 60]) }, { id: 'upper', make: strength('Upper body', DAYS.upper.slice(0, 6), 'wed') }, { id: 'easy', make: easy(['easyrow', 'easybike', 'walk'], 25) },
  { id: 'lower', make: strength('Lower body', DAYS.lower.slice(0, 5), 'fri') }, { id: 'flow', make: guided('Full flow', 'sat') }, { id: 'complex', make: fixed('Kettlebell complex', ['complex', 'cossack'], 'fri') }, { id: 'i240', make: hard([4, 240, 180]) },
  { id: 'pulls', make: fixed('Pull-up practice', [...PULLUP, 'row'], 'wed') }, { id: 'hips', make: guided('Hips and back', 'thu') }, { id: 'core', make: strength('Core and carries', [{ p: 'Carry' }, { p: 'Core', sub: ['Front'] }, { p: 'Core', sub: ['Side', 'Anti-twist'] }], 'fri') }, { id: 'i30', make: hard([12, 30, 30]) },
  { id: 'long', make: easy(['easyrow', 'easybike', 'walk'], 45) }, { id: 'i20', make: hard([10, 20, 40]) }, { id: 'walk', make: easy(['walk'], 30) }, { id: 'upback', make: guided('Upper back', 'wed') },
];
let made = {}; let key = '';
/** Built once for the equipment you have, so the same tile always opens the same workout. */
function ready(id) { const k = S.loc + S.kit[S.loc].join() + [...S.never].join(); if (k !== key) { key = k; made = {}; } if (!(id in made)) made[id] = READY.find((r) => r.id === id).make(S.kit[S.loc]); return made[id]; }

/* ---------- one workout ---------- */
const show = (w, extra) => { for (const k of S.open) if (k.startsWith('lib:')) S.open.delete(k); S.view = { id: 'lib', status: 'upcoming', ...structuredClone(w), ...extra }; push(workoutPage); };
const workoutPage = { get title() { return nameOf(S.view); }, actions: () => (S.view.mine == null ? '<button class="ib" data-do="wSave">Save</button>' : '<button class="ib" data-do="wEdit">Edit</button>'),
  body: () => { const w = S.view; const mix = ['mix', 'cards'].includes(S.design); return `<h2 class="sr">${esc(nameOf(w))}</h2>${S.design === 'mix' ? `${scene({ img: pic(w), word: typeOf(w), name: w.name || focusOf(w), tag: size(w.items), more: 'wMore', cls: 'short' })}<div class="gap"></div>` : `<h2 class="title">${esc(nameOf(w))}</h2><p class="lede">${size(w.items)}</p>`}${mix ? cardList(w) : sections(w.items, (x, i) => `<li><button class="row" data-do="openItem:lib:${i}"><span class="g"><span>${esc(itemName(x))}</span><span class="sub num">${esc(target(x))}</span></span>${ic('chev', 'chev')}</button></li>`)}`; },
  bar: () => '<div class="pair"><button class="btn" data-do="wDay">Add to a day</button><button class="btn main" data-do="wStart">Start</button></div>' };
on({
  wOpen: (id) => show(ready(id)), openSaved: (i) => { const w = S.saved[i]; const items = flat(w.blocks); show({ name: w.name, kind: kindOf(items), items }, { mine: +i }); },
  wStart: () => startWorkout({ id: 'own', name: nameOf(S.view), items: S.view.items }),
  wSave: () => { const w = S.view; const name = nameOf(w); if (S.saved.some((x) => x.name === name)) { toast('Already in your workouts'); return; } Object.assign(w, { name, mine: keepWorkout({ name, min: minutes(w.items), blocks: fromItems(w.items) }) }); refresh(); toast('Saved to your workouts'); },
  wEdit: () => { const w = S.saved[S.view.mine]; openBuilder(w.name, structuredClone(w.blocks), S.view.mine); },
  wMore: () => menu(nameOf(S.view), [['Edit a copy', 'wCopy', '', 'Opens in the workout builder'], ...(S.view.mine == null ? [] : [['Delete this workout', 'wDel', 'del']])]), wCopy: () => openBuilder(`${nameOf(S.view)} copy`, S.view.mine == null ? fromItems(S.view.items) : structuredClone(S.saved[S.view.mine].blocks)),
  wDel: () => ask(`Delete ${S.view.name}?`, 'It leaves your workouts. Days it is already on keep it, and your history stays.', [['Delete', 'wGone', 'danger'], ['Cancel', null]]), wGone: () => { S.saved.splice(S.view.mine, 1); pop(); toast('Workout deleted'); },
  wDay: () => sheet({ title: 'Add to a day', body: () => `<ul class="list">${daysLeft().map((d) => link({ label: d.id === S.today ? `Today, ${d.day}` : d.day, sub: ['today', 'upcoming'].includes(d.status) ? `Has ${nameOf(d)}` : dayNote(d), act: `wPut:${d.id}` })).join('')}</ul><p class="gf">This week only. To do it every week, add it to a plan of your own.</p>` }),
  wPut: (day) => { closeSheet(); const d = slot(day); if (!['today', 'upcoming'].includes(d.status) || S.active === day) { addTo(S.view, day); return; } ask(`${d.id === S.today ? 'Today' : d.day} has a workout`, `${nameOf(d)}, about ${minutes(d.items)} min.`, [['Do both', `wBoth:${day}`, 'main'], ['Replace it this week', `wOver:${day}`], ['Cancel', null]]); },
  wBoth: (day) => addTo(S.view, day), wOver: (day) => addTo(S.view, day, true),
});
