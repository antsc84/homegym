// Today, the shared day view, Plan and Progress.
import { EX, EQ, EQ1, ROUTINES, HISTORY } from './data.js';
import { S, slot, options } from './state.js';
import { $, on, root, push, pop, refresh, showTab, sheet, closeSheet, menu, ask, toast, esc, ic, fig, link, radio, seg, itemName, target, minutes, plural } from './ui.js';
import { startWorkout } from './workout.js';

const isDone = (s) => s.status === 'done';
const when = (s) => (s.moved ? S.week.find((x) => x.id === s.moved) : s);
export const dayStatus = (s) => {
  const min = `about ${minutes(s.items)} min`; const d = when(s);
  if (s.status === 'done') return `Done ${s.doneOn || s.day}, ${s.took} min`;
  if (s.moved) return `Moved to ${d.day}, ${min}`;
  return { missed: `Missed ${s.day}, ${min}`, today: `Today, ${min}`, upcoming: `${s.day}, ${min}`, optional: `${s.day}, optional, ${min}`, skipped: `Skipped ${s.day}`, rest: s.day }[s.status];
};

/** One layout for every day: title, status, button and menu in the same place, then the list. */
export function dayView(s) {
  if (s.status === 'rest') return `<h2 class="title">Rest day</h2><p class="lede">${s.day}. Nothing planned.</p>`;
  const active = S.active === s.id;
  const btn = isDone(s) ? ['Edit results', `editDone:${s.id}`, ''] : active ? ['Continue', `start:${s.id}`, 'main']
    : s.status === 'today' ? ['Start', `start:${s.id}`, 'main'] : ['Do it today', `start:${s.id}`, s.status === 'missed' ? 'main' : ''];
  return `<h2 class="title">${esc(s.name)}</h2><p class="lede">${dayStatus(s)}</p>
  <div class="actions"><button class="btn ${btn[2]}" data-do="${btn[1]}">${btn[0]}</button><button class="ib disc" data-do="dayMenu:${s.id}" aria-label="More for ${esc(s.name)}">${ic('more')}</button></div>
  <ul class="list">${s.items.map((it, i) => dayRow(s, it, i)).join('')}</ul>`;
}
const U = { reps: 'reps', sec: 'sec', m: 'm', min: 'min', rounds: 'rounds' };
function dayRow(s, it, i) {
  const done = isDone(s); const e = EX[it.ex];
  const text = done && it.got && !it.r ? [it.kg ? `${it.kg} kg` : '', it.note, `${it.got.join(', ')} ${U[e.unit]}${e.side ? ' each side' : ''}`].filter(Boolean).join(', ') : target(it);
  const extra = done ? it.next : /^(One more|Best)/.test(it.why || '') ? '' : it.why;
  return `<li><button class="row" data-do="openItem:${s.id}:${i}"><span class="g"><span>${esc(itemName(it))}</span><span class="sub num">${esc(text)}</span>${extra ? `<span class="sub">${esc(extra)}</span>` : ''}</span>${done && it.got ? `${ic('check', 'tick')}<span class="sr">Done</span>` : ic('chev', 'chev')}</button></li>`;
}

const MARK = { done: ic('check'), missed: '<i></i>', skipped: '', upcoming: '<b></b>', today: '<b></b>', optional: '', rest: '' };
const strip = () => `<div class="week" role="tablist" aria-label="This week">${S.week.map((s) => {
  const words = s.moved ? 'moved' : { today: 'today', rest: 'rest day' }[s.status] || s.status;
  return `<button role="tab" class="${s.id === S.today ? 'today' : ''}" aria-selected="${S.sel === s.id}" aria-label="${s.day} ${s.date}, ${esc(s.name)}, ${words}" data-do="pickDay:${s.id}"><span class="d">${s.dow}</span><span class="n">${s.date}</span><span class="s">${s.moved ? '' : MARK[s.status]}</span></button>`;
}).join('')}</div>`;

root('today', {
  title: 'Today', large: true,
  actions: () => `<button class="ib" data-do="addMenu" aria-label="New workout">${ic('plus')}</button><button class="ib" data-do="profile" aria-label="Profile and settings">${ic('person')}</button>`,
  body() {
    const s = slot(S.sel); const here = S.week.filter((x) => x.moved === s.id); const missed = S.week.filter((x) => x.status === 'missed' && !x.moved && x.id !== s.id);
    return `<p class="lede">Wednesday 30 December, week 6 of 12</p>${strip()}${dayView(s)}
    ${here.map((x) => `<h3 class="sec">Also on ${s.day}</h3><ul class="list">${link({ label: x.name, sub: `Moved from ${x.day}, about ${minutes(x.items)} min`, act: `openDay:${x.id}` })}</ul>`).join('')}
    ${s.id === S.today && missed.length ? `<h3 class="sec">Earlier this week</h3><ul class="list">${missed.map((x) => link({ label: x.name, sub: `Missed ${x.day}. Do it, move it or skip it.`, act: `pickDay:${x.id}` })).join('')}</ul>` : ''}
    ${s.id === S.today ? `<h3 class="sec">Something else</h3><ul class="list">${link({ label: 'Make me a session', sub: 'Pick a time and a focus', act: 'make' })}${link({ label: 'Build your own', sub: 'Blank, from a template or a past session', act: 'buildStart' })}${S.saved.map((w, i) => link({ label: w.name, sub: `Your workout, about ${w.min} min`, act: `openSaved:${i}` })).join('')}</ul>` : ''}`;
  },
});

export const dayScreen = (id) => ({ title: slot(id).name, body: () => dayView(slot(id)) });
on({
  pickDay: (id) => { S.sel = id; showTab('today'); $('#tab-today .body').scrollTop = 0; refresh(); },
  openDay: (id) => push(dayScreen(id)),
  addMenu: () => menu('New workout', [['Make me a session', 'make', '', 'Pick a time and a focus'], ['Build your own', 'buildStart', '', 'Blank, from a template or a past session']]),
  start: (id) => startWorkout({ id, name: slot(id).name, items: slot(id).items }),
  dayMenu(id) {
    const s = slot(id); const done = isDone(s);
    menu(s.name, [
      ...(done ? [] : [['Move to another day', `moveDay:${id}`], [s.status === 'skipped' ? 'Undo skip' : 'Skip this session', `skipDay:${id}`]]),
      ['Edit a copy', `buildFrom:${id}`, '', 'Opens in the workout builder'],
    ]);
  },
  skipDay(id) { const s = slot(id); if (s.status === 'skipped') { s.status = s.was; toast('Back in the plan'); } else { s.was = s.status; s.status = 'skipped'; s.moved = null; toast('Skipped. The plan carries on.'); } refresh(); },
  moveDay(id) {
    const s = slot(id); const from = S.week.findIndex((x) => x.id === S.today);
    sheet({ title: `Move ${s.name}`, body: () => `<ul class="list">${S.week.slice(from).filter((d) => d.id !== id).map((d) => link({ label: d.id === S.today ? `Today, ${d.day}` : d.day, sub: d.status === 'rest' ? 'Rest day' : `Also has ${d.name}`, act: `moveTo:${id}:${d.id}` })).join('')}</ul><p class="gf">Your levels carry over whichever day you do it.</p>` });
  },
  moveTo(id, to) { closeSheet(); slot(id).moved = to; toast(`Moved to ${slot(to).day}`); refresh(); },
  editDone: (id) => editDone(slot(id)),
  openItem(id, i) { const it = slot(id).items[i]; if (it.r) push(routineScreen(it.r)); else import('./library.js').then((m) => push(m.exerciseScreen(it.ex, { slot: id, i: +i }))); },
});

const routineScreen = (r) => ({ title: ROUTINES[r].name, large: true, body: () => `<p class="lede">${plural(ROUTINES[r].moves.length, 'move')}, about ${ROUTINES[r].min} min. Guided, with a timer for the holds.</p><div style="height:12px"></div><ul class="list">${ROUTINES[r].moves.map((m) => moveRow(m)).join('')}</ul>` });
export const doseText = (d) => (typeof d === 'number' ? `${d} sec each side` : d);
const moveRow = (m) => `<li><button class="row" data-do="openEx:${m}"><span class="g"><span>${esc(EX[m].name)}</span><span class="sub">${esc(doseText(EX[m].dose))}</span></span>${fig(EX[m].fig, 'thumb')}${ic('chev', 'chev')}</button></li>`;

function editDone(s) {
  sheet({ title: 'Edit results', tall: true, body: () => s.items.map((it, i) => (it.r ? '' : `<p class="gh ${i === 1 ? 'first' : ''}">${esc(itemName(it))}${it.kg ? `, ${it.kg} kg` : ''}</p><ul class="list">${it.got.map((g, j) => `<li><div class="row"><span class="g num">${it.got.length > 1 ? `Set ${j + 1}: ` : ''}<span class="b" style="display:inline">${g}</span> ${U[EX[it.ex].unit]}</span><span class="step" role="group"><button data-do="fix:${s.id}:${i}:${j}:-1" aria-label="Less">${ic('minus')}</button><button data-do="fix:${s.id}:${i}:${j}:1" aria-label="More">${ic('plus')}</button></span></div></li>`).join('')}</ul>`)).join(''),
    bar: () => '<button class="btn main" data-do="closeSheet">Done</button>' });
}
on({ fix(id, i, j, d) { const g = slot(id).items[i].got; g[j] = Math.max(0, g[j] + +d); refresh(); } });

/* ---------- swap ---------- */
let sw = null;
export function openSwap(ex, session, apply) { sw = { ex, session, apply, scope: 'session', to: null }; swapSheet(); }
function swapSheet() {
  sheet({ title: `Swap ${EX[sw.ex].name}`, tall: true,
    body() {
      const o = options(sw.ex, sw.session); const li = (x) => radio({ label: x.name, sub: `${x.eq.length ? x.eq.map((q) => EQ1[q] || EQ[q]).join(', ') : 'No equipment'}, ${x.level.toLowerCase()}`, on: sw.to === x.id, act: `swapPick:${x.id}` });
      return `${seg('How long', [['session', 'This session'], ['always', 'From now on']], sw.scope, 'swapScope')}
      <p class="gf">${sw.scope === 'session' ? `Only this time. ${esc(EX[sw.ex].name)} is back in the next one.` : `Replaces it in every planned session. ${esc(EX[sw.ex].name)} keeps its history.`}</p>
      ${o.near.length ? `<p class="gh">Closest match</p><ul class="list" role="radiogroup">${o.near.map(li).join('')}</ul>` : ''}
      ${o.far.length ? `<p class="gh">Other ${EX[sw.ex].pattern.toLowerCase()} exercises</p><ul class="list" role="radiogroup">${o.far.map(li).join('')}</ul>` : ''}
      ${!o.near.length && !o.far.length ? '<p class="gh">Nothing else fits your equipment here.</p>' : ''}
      <p class="gf">${o.hidden ? `${plural(o.hidden, 'other')} left out: not in your ${S.loc} equipment.` : `Everything here works with your ${S.loc} equipment.`}</p>
      <ul class="list" style="margin-top:26px"><li><button class="row del" data-do="neverAsk:${sw.ex}"><span class="g">Never show me ${esc(EX[sw.ex].name)}</span></button></li></ul>`;
    },
    bar: () => `<button class="btn main" data-do="swapDo" ${sw.to ? '' : 'disabled'}>${sw.to ? `Swap to ${esc(EX[sw.to].name)}` : 'Choose an exercise'}</button>` });
}
on({
  swapScope: (v) => { sw.scope = v; refresh(); }, swapPick: (id) => { sw.to = id; refresh(); },
  swapDo() { const { to, ex, scope, apply } = sw; closeSheet(); if (scope === 'always') S.always[ex] = to; apply(to, scope); refresh(); toast(scope === 'always' ? `${EX[to].name} from now on` : `${EX[to].name}, this session`); },
  neverAsk: (id) => ask(`Never show ${EX[id].name}?`, 'It leaves your plan and suggestions. Its history stays, and you can bring it back from the Library.', [['Never show it', `neverDo:${id}`, 'danger'], ['Cancel', null]]),
  neverDo(id) { S.never.add(id); refresh(); toast('Hidden. Pick what replaces it.'); },
});
export const swapItem = (it, to) => { const e = EX[to]; const same = EX[it.ex].unit === e.unit; Object.assign(it, { ex: to, sets: e.sets, n: e.n, kg: e.kg, note: undefined, why: 'First time: start easy, find your level', last: null }); if (!same) it.iv = undefined; };

/* ---------- plan ---------- */
const planLight = [4, 8];
root('plan', {
  title: 'Plan', large: true,
  body: () => `<p class="lede">12-week program, week 6</p>
  <div class="block12" role="img" aria-label="Week 6 of 12. Weeks 4 and 8 are lighter.">${Array.from({ length: 12 }, (_, i) => `<i class="${i < 6 ? 'on' : ''} ${planLight.includes(i + 1) ? 'l' : ''}"></i>`).join('')}</div><p class="foot">Short bars are lighter weeks.</p>
  <h3 class="sec">This week</h3><ul class="list">${S.week.map((s) => link({ label: s.name, sub: dayStatus(s), act: `openDay:${s.id}` })).join('')}</ul>
  <h3 class="sec">Balance</h3><div class="bal">${S.balance.map(([n, a, b, t]) => `<div><div class="top"><span>${n}</span><span class="dim">${t}</span></div><div class="track"><i style="width:${(100 * a) / b}%"></i></div></div>`).join('')}</div>
  <h3 class="sec">Next</h3><ul class="list">${link({ label: 'Start a new block', sub: 'See how this one went, then choose a focus', act: 'newBlock' })}</ul>`,
});

/* ---------- progress ---------- */
root('progress', {
  title: 'Progress', large: true,
  body: () => `<p class="lede">Since week 1</p><h3 class="sec">Exercises</h3><ul class="list">${Object.entries(HISTORY).map(([id, h]) => link({ label: EX[id].name, sub: `${h[0][1]} kg × ${h[0][2]}, now ${h[h.length - 1][1]} kg × ${h[h.length - 1][2]}`, act: `openEx:${id}` })).join('')}</ul>
  <h3 class="sec">Retests</h3><ul class="list">${[['Dead hang', '28 sec, now 40 sec'], ['2 km row', '9:12, now 8:58']].map(([a, b]) => `<li><div class="row"><span class="g"><span>${a}</span><span class="sub num">${b}</span></span></div></li>`).join('')}</ul><p class="foot" style="margin-top:10px">Next retest at the end of week 8.</p>`,
});
