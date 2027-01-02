// Today, the shared day view, and swapping.
import { EX, eqText, ROUTINES } from './data.js';
import { S, slot, loose, options } from './state.js';
import { $, on, run, root, push, pop, refresh, showTab, sheet, closeSheet, menu, ask, toast, esc, ic, fig, link, menuButton, sessionHead, sections, radio, seg, itemName, nameOf, typeOf, onToday, target, minutes, plural, mmss } from './ui.js';
import { startAt } from './paths.js';
import { startWorkout } from './workout.js';
import { LOOK } from './looks.js';
import { weekOf, weekNo, NOW, weekNow, blockLen, todayLong, lightWeek } from './plan.js';
import { goTo, ready } from './pager.js';
import { canUndo, undoAll, undoNote, daysLeft, dayNote } from './makeup.js';

const isDone = (s) => s.status === 'done';
const when = (s) => (s.moved ? S.week.find((x) => x.id === s.moved) : s);
export const dayStatus = (s) => {
  const min = `about ${minutes(s.items)} min${s.full ? ', shortened' : ''}`; const d = when(s); const why = s.makes ? `, makes up ${s.makes}` : s.from ? `, moved from ${s.from}` : '';
  if (s.status === 'done') return `Done ${s.doneOn || s.day}, ${s.took} min${why}`; if (s.made) return `Skipped ${s.day}, ${madeText(s)}`;
  if (s.moved) return `Moved to ${d.day}, ${min}`;
  return { today: `Today, ${min}${why}`, upcoming: `${s.day}, ${min}${why}`, optional: `${s.day}, optional, ${min}`, skipped: `Skipped ${s.day}, ${min}`, rest: s.day }[s.status];
};

/** What became of a skipped workout you are making up. */
export const madeText = ({ made }) => { const d = (made.at || made.id) === S.today ? 'today' : made.day; return made.status === 'done' ? `made up ${made.doneOn || d}` : d === 'today' ? 'doing it today' : `set for ${d}`; };

const canTrim = (s) => !s.made && !isDone(s) && S.active !== s.id && !s.far && minutes(s.full || s.items) > 20;
/** One layout for every day: name and menu on one line, status, a full-width button, then the list. */
export function dayView(s, notes = '') {
  if (s.status === 'rest' && !LOOK[S.design]) return `<h2 class="title">Rest day</h2><p class="lede">${s.day}. Nothing planned.</p>`;
  const look = LOOK[S.design]; if (look) return look.day(s, helpers(s, notes));
  const btn = button(s);
  return `${sessionHead(nameOf(s), `dayMenu:${s.id}`)}<p class="lede">${dayStatus(s)}</p>
  <div class="actions"><button class="btn ${btn[2]}" data-do="${btn[1]}">${btn[0]}</button></div>
  ${notes}${sections(s.items, (it, i) => dayRow(s, it, i))}`;
}
/** The main button for a day: words, action and weight. */
function button(s) {
  const active = S.active === s.id;
  if (s.made) return [`Go to ${(s.made.at || s.made.id) === S.today ? 'today' : s.made.day}`, s.made.at ? `openDay:${s.made.id}` : `pickDay:${s.made.id}`, '']; if (s.late) return ['Do it today', `makeUp:${s.id}`, 'main'];
  return isDone(s) ? ['Edit results', `editDone:${s.id}`, ''] : active ? ['Continue', `start:${s.id}`, 'main']
    : s.status === 'today' ? ['Start', `start:${s.id}`, 'main'] : ['Do it today', `start:${s.id}`, ''];
}
/** What a design concept needs to lay out a day. */
const helpers = (s, notes, after = '') => ({ status: dayStatus, button, notes, after, strip: strip(slot(S.sel)?.far ? weekOf(weekNo(S.sel)) : S.week), row: (it, i) => dayRow(s, it, i) });
const U = { reps: 'reps', sec: 'sec', m: 'm', min: 'min', rounds: 'rounds' };
/** One line for an exercise: the result when it is done, otherwise the target. */
export const lineOf = (s, it) => { const e = EX[it.ex]; return isDone(s) && Array.isArray(it.got) ? [it.kg ? `${it.kg} kg` : '', it.note, `${e.race ? mmss(it.got[0]) : `${it.got.join(', ')} ${U[e.unit]}`}${e.side ? ' each side' : ''}`].filter(Boolean).join(', ') : target(it); };
function dayRow(s, it, i) {
  const done = isDone(s); const text = lineOf(s, it);
  const extra = done ? it.next : it.why === 'Easier week' ? it.why : '';
  return `<li><button class="row" data-do="openItem:${s.id}:${i}"><span class="g"><span>${esc(itemName(it))}</span><span class="sub num">${esc(text)}</span>${extra ? `<span class="sub">${esc(extra)}</span>` : ''}</span>${done && it.got ? `${ic('check', 'tick')}<span class="sr">Done</span>` : ic('chev', 'chev')}</button></li>`;
}

const MARK = { done: ic('check'), skipped: '<em></em>', upcoming: '<b></b>', today: '<b></b>', optional: '', rest: '' };
/** Seven days. list is any week; sel is the day to mark, if it is in this one. */
export const strip = (list = S.week, sel = S.sel) => `<div class="week" role="tablist" aria-label="${list === S.week ? 'This week' : `Week of ${list[0].day}`}">${list.map((s) => {
  const words = s.moved ? 'moved' : { today: 'today', rest: 'rest day' }[s.status] || s.status;
  return `<button role="tab" class="${s.id === S.today ? 'today' : ''}" data-st="${s.status}" aria-selected="${sel === s.id}" aria-label="${s.day}${s.far ? '' : ` ${s.date}`}, ${esc(nameOf(s))}, ${words}" data-do="pickDay:${s.id}"><span class="d">${s.dow}</span><span class="n">${s.date}</span><span class="s">${s.moved ? '' : MARK[s.status]}${loose(s.id).filter((x) => x.status !== 'optional').map((x) => MARK[x.status]).join('')}</span></button>`;
}).join('')}</div>`;

root('today', {
  title: 'Today', large: true, after: (el) => ready(el),
  actions: () => `<button class="ib" data-do="addMenu" aria-label="New workout">${ic('plus')}</button>${menuButton()}`,
  body() {
    if (S.paused) return `<p class="lede">${todayLong()}</p><h2 class="title" style="margin-top:28px">Plan paused</h2><p class="lede">Week ${weekNow()} is waiting. Nothing counts as skipped.</p><div class="actions"><button class="btn main" data-do="resume">Restart the plan</button></div>${backupRow()}${extras()}`;
    const s = slot(S.sel); const late = S.week.filter((x) => x.late && !x.quiet && !x.made && x.id !== s.id);
    const note = s.id === S.today || S.design === 'mix' ? notes(late) : ''; const also = alsoOn(s.id);
    const look = LOOK[S.design]; if (look) return look.today(s, helpers(s, note, also));
    return `<p class="lede">${todayLong()}, week ${weekNow()} of ${blockLen()}</p>${strip()}${dayView(s, note)}${also}`;
  },
});
/** Sessions moved to a day, and anything extra done on it. */
export const alsoOn = (id) => `${S.week.filter((x) => x.moved === id).map((x) => `<h3 class="sec">Also on ${slot(id).day}</h3><ul class="list">${link({ label: nameOf(x), sub: `Moved from ${x.day}, about ${minutes(x.items)} min`, act: `openDay:${x.id}` })}</ul>`).join('')}${loose(id).length ? `<h3 class="sec">Also ${id === S.today ? 'today' : `on ${slot(id).day}`}</h3><ul class="list">${loose(id).map((x) => link({ label: nameOf(x), sub: x.status === 'optional' ? `Optional, about ${minutes(x.items)} min` : x.status === 'done' ? `Done, ${x.took} min` : `${x.makes ? `Makes up ${x.makes}` : `Moved from ${x.from}`}, about ${minutes(x.items)} min`, act: `openDay:${x.id}` })).join('')}</ul>` : ''}${id === S.today ? extras() : ''}`;
const extras = () => (S.extra.length ? `<h3 class="sec">Also done today</h3><ul class="list">${S.extra.map((x) => link({ label: x.name, sub: `${x.took} min, counts towards ${x.kind}`, act: `openDay:${x.id}` })).join('')}</ul>` : '');
/** Only there when something needs you. */
const backupRow = () => (S.backup > 30 ? `<ul class="list notes">${link({ label: 'Back up your data', sub: `Last copy ${S.backup} days ago`, act: 'backup' })}</ul>` : '');
const notes = (late) => { const few = S.asked !== NOW && lightWeek(); const all = S.week.filter((x) => x.late && !x.quiet && !x.made); const left = daysLeft().length;
  const l = (few ? link({ lead: '<i class="dash"></i>', label: `Last week: ${few.done} of ${few.of} done`, sub: `Repeat week ${few.again}, or move on`, act: 'lastWeek' }) : '') + (all.length > 1 && left ? link({ lead: '<i class="dash"></i>', label: `${all.length} workouts skipped`, sub: left > 1 ? `Catch up in the ${left} days left` : 'Catch up today', act: 'catchUp' }) : late.map((x) => link({ lead: '<i class="dash"></i>', label: `${typeOf(x)}, skipped ${x.day}`, sub: 'Do it today instead', act: `makeUp:${x.id}` })).join('')) + backupRow().replace(/<\/?ul[^>]*>/g, ''); return l ? `<ul class="list notes">${l}</ul>` : ''; };

export const dayScreen = (id) => ({ title: nameOf(slot(id)), body: () => dayView(slot(id)), bar: () => LOOK[S.design]?.bar?.(slot(id), helpers(slot(id), '')) });
on({
  pickDay: (id) => { if (S.design === 'mix' && goTo(id)) return; S.sel = id; showTab('today'); $('#tab-today .body').scrollTop = 0; refresh(); },
  /* tapping Today again goes back to today */
  tab: (id) => { if (id === 'today' && onToday() && S.sel !== S.today) run(`pickDay:${S.today}`); else showTab(id); },
  openDay: (id) => push(dayScreen(id)),
  addMenu: () => menu('Something extra', [['Make me a session', 'make', '', 'Ready in one tap'], ['Build your own', 'buildStart', '', 'Blank, from a template or a past session'], ...S.saved.map((w, i) => [w.name, `openSaved:${i}`, '', `Your workout, about ${w.min} min`])]),
  start: (id) => startWorkout({ id, name: nameOf(slot(id)), items: slot(id).items }),
  dayMenu(id) {
    const s = slot(id); const done = isDone(s);
    menu(nameOf(s), [
      ...(canTrim(s) ? [s.full ? ['Change the length', `trim:${id}`, '', `Now about ${minutes(s.items)} min`] : ['Short on time?', `trim:${id}`, '', 'Pick a shorter version']] : []),
      ...((s.makes || s.put || s.from) && canUndo(s) ? [[undoAll() ? 'Undo the catch-up' : s.makes ? 'Undo the swap' : 'Take it off this day', 'undoMake', '', undoNote()]] : []),
      ...(s.late && !s.made && !s.far ? [['Do it today', `makeUp:${id}`]] : []),
      ...(done && !s.far ? [['Edit results', `editDone:${id}`]] : []),
      ...(done || s.far || s.made || s.makes || s.at ? [] : [['Move to another day', `moveDay:${id}`], s.late ? [s.quiet ? 'Remind me on Today again' : 'Leave it skipped', `skipDay:${id}`, '', s.quiet ? '' : 'Takes the reminder off Today'] : [s.status === 'skipped' ? 'Undo skip' : 'Skip this session', `skipDay:${id}`]]),
      ['Edit a copy', `buildFrom:${id}`, '', 'Opens in the workout builder'],
    ]);
  },
  skipDay(id) { const s = slot(id); if (s.late) { s.quiet = !s.quiet; toast(s.quiet ? 'Left as skipped. The plan carries on.' : 'The reminder is back on Today'); } else if (s.status === 'skipped') { s.status = s.was; toast('Back in the plan'); } else { s.was = s.status; s.status = 'skipped'; s.moved = null; toast('Skipped. The plan carries on.'); } refresh(); },
  moveDay(id) {
    const s = slot(id); const go = s.late ? 'makeUp' : 'moveTo';
    sheet({ title: `Move ${nameOf(s)}`, body: () => `<ul class="list">${daysLeft().filter((d) => d.id !== id).map((d) => link({ label: d.id === S.today ? `Today, ${d.day}` : d.day, sub: go === 'makeUp' && ['today', 'upcoming'].includes(d.status) ? `Has ${nameOf(d)}` : dayNote(d, minutes(s.items)), act: `${go}:${id}:${d.id}` })).join('')}</ul><p class="gf">Your levels carry over whichever day you do it.</p>` });
  },
  moveTo(id, to) { closeSheet(); const s = slot(id); if (s.status === 'skipped') s.status = s.was; s.moved = to; toast(`Moved to ${slot(to).day}`); refresh(); },
  editDone: (id) => editDone(slot(id)),
  openItem(id, i) { const it = slot(id).items[i]; if (it.r) push(routineScreen(it.r)); else import('./library.js').then((m) => push(m.exerciseScreen(it.ex, { slot: id, i: +i }))); },
});

const routineScreen = (r) => ({ title: ROUTINES[r].name, large: true, body: () => `<p class="lede">${plural(ROUTINES[r].moves.length, 'move')}, about ${ROUTINES[r].min} min. Guided, with a timer for the holds.</p><div style="height:12px"></div><ul class="list">${ROUTINES[r].moves.map((m) => moveRow(m)).join('')}</ul>` });
export const doseText = (d, id) => (typeof d === 'number' ? `${d} sec each ${id === 'slant-board-calf-stretch' ? 'way' : 'side'}` : d);
const moveRow = (m) => `<li><button class="row" data-do="openEx:${m}"><span class="g"><span>${esc(EX[m].name)}</span><span class="sub">${esc(doseText(EX[m].dose, m))}</span></span>${fig(EX[m].fig, 'thumb')}${ic('chev', 'chev')}</button></li>`;

function editDone(s) {
  sheet({ title: 'Edit results', tall: true, body: () => s.items.map((it, i) => (!Array.isArray(it.got) ? '' : `<p class="gh ${i === 1 ? 'first' : ''}">${esc(itemName(it))}${it.kg ? `, ${it.kg} kg` : ''}</p><ul class="list">${it.got.map((g, j) => `<li><div class="row"><span class="g num">${it.got.length > 1 ? `Set ${j + 1}: ` : ''}<span class="b" style="display:inline">${g}</span> ${U[EX[it.ex].unit]}</span><span class="step" role="group"><button data-do="fix:${s.id}:${i}:${j}:-1" aria-label="Less">${ic('minus')}</button><button data-do="fix:${s.id}:${i}:${j}:1" aria-label="More">${ic('plus')}</button></span></div></li>`).join('')}</ul>`)).join(''),
    bar: () => '<button class="btn main" data-do="closeSheet">Done</button>' });
}
on({ fix(id, i, j, d) { const g = slot(id).items[i].got; g[j] = Math.max(0, g[j] + +d); refresh(); } });

/* ---------- swap ---------- */
let sw = null;
export function openSwap(ex, session, apply, scope = 'session') { sw = { ex, session, apply, scope, to: null }; swapSheet(); }
function swapSheet() {
  sheet({ title: `Swap ${EX[sw.ex].name}`, tall: true,
    body() {
      const o = options(sw.ex, sw.session); const li = (x) => radio({ label: x.name, sub: `${eqText(x, S.kit[S.loc])}, ${x.level.toLowerCase()}`, on: sw.to === x.id, act: `swapPick:${x.id}` });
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
  neverAsk: (id) => ask(`Never show ${EX[id].name}?`, 'It leaves your plan and suggestions. Its history stays, and you can bring it back from Exercises in the menu.', [['Never show it', `neverDo:${id}`, 'danger'], ['Cancel', null]]),
  neverDo(id) { S.never.add(id); refresh(); toast('Hidden. Pick what replaces it.'); },
});
export const swapItem = (it, to) => { const s = startAt(to); const same = EX[it.ex].unit === EX[to].unit; const { hit, ...x } = s; Object.assign(it, { kg: undefined, note: undefined }, x, { why: S.level[to] ? 'Where you left it' : 'First time: start easy, find your level', last: null }); if (!same) it.iv = undefined; };
