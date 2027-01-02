// The plan beyond this week: any week, the year ahead, time off, and shorter sessions.
import { EX, HISTORY, RETESTS } from './data.js';
import { S, slot, have, thisWeek } from './state.js';
import { on, run, root, push, pop, refresh, sheet, closeSheet, menu, ask, toast, esc, link, menuButton, radio, itemName, nameOf, typeOf, target, minutes, plural } from './ui.js';
import { shift, startAt } from './paths.js';
import { dayStatus, dayScreen } from './today.js';
import { FOCI, K, plain, proposed, weekList } from './block.js';
import { plansBody, nowRows } from './plans.js';

export let NOW = 6; const START = Date.UTC(2026, 10, 23); const DAY = 864e5;
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']; const DAYN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']; const IDS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const dt = (n, d = 0) => new Date(START + ((n - 1) * 7 + d) * DAY); export const dmy = (x) => `${x.getUTCDate()} ${MON[x.getUTCMonth()]}`;
const range = (n) => { const a = dt(n); const b = dt(n, 6); return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()} to ${dmy(b)}` : `${dmy(a)} to ${dmy(b)}`; };
export const blockStart = (n) => dmy(dt(n));
/** Which block a week is in, and its number inside it. */
const where = (n) => (n >= S.nextFrom ? { b: 2, w: n - S.nextFrom + 1 } : { b: 1, w: n - S.again.filter((k) => k <= n).length });
export const weekNow = () => where(NOW).w;
/** How long this block is. A week you repeat does not count twice. */
export const blockLen = () => S.nextFrom - 1 - S.again.length;
/** Moves the prototype to another week, for the examples. */
export const setNow = (n) => { NOW = n; changed = new Set(); };
/** "Wednesday 30 December" */
export const todayLong = () => `${DAYN[IDS.indexOf(S.today)]} ${dmy(dt(NOW, IDS.indexOf(S.today)))}`;
export const monthNow = () => { const x = dt(NOW, IDS.indexOf(S.today)); return `${MON[x.getUTCMonth()].slice(0, 3)} ${x.getUTCFullYear()}`; };
export const todayShort = () => { const x = dt(NOW, IDS.indexOf(S.today)); return `${DAYN[IDS.indexOf(S.today)].slice(0, 3)} ${x.getUTCDate()} ${MON[x.getUTCMonth()].slice(0, 3)}`; };
/** How long the next block is. */
const span = () => S.next?.weeks || 12;
const light = (n) => { const { b, w } = where(n); return b === 1 ? [4, 8].includes(w) : w % 4 === 0; };
const tests = (n) => { const { b, w } = where(n); return b === 1 ? [8, 12].includes(w) : w === span() || (w === 8 && span() === 12); };
export const weekDays = () => S.base.filter((s) => !['rest', 'optional'].includes(s.status)).length;
export const lastWeek = () => S.nextFrom + span() - 1;
const halve = (it) => (it.ex && !it.iv && EX[it.ex].unit !== 'min' ? { ...it, sets: Math.max(1, Math.ceil((it.sets ?? EX[it.ex].sets) / 2)), light: true } : it.iv ? { ...it, iv: [Math.ceil(it.iv[0] / 2), it.iv[1], it.iv[2]] } : it);
const IV = (w) => (w <= 4 ? [10, 20, 100] : w <= 8 ? [8, 60, 60] : [4, 240, 180]);
const clean = (it) => { const { got, next, why, last, light: l, fresh, ...x } = it; return x; };

/* ---------- stepping through days, for the calendar line on Today ---------- */
export const weekNo = (id) => (id[0] === 'w' && id.includes('-') ? +id.slice(1, id.indexOf('-')) : NOW);
/** Days are counted from the Monday of week 1, starting at 0. */
export const dayNo = (id) => (weekNo(id) - 1) * 7 + IDS.indexOf(id.slice(-3));
export const idAt = (i) => { const n = Math.floor(i / 7) + 1; return `${n === NOW ? '' : `w${n}-`}${IDS[i % 7]}`; };
/** "18 Jan, week 9 of 12". Small phones leave out the total. */
export function dateLine(id) { const n = weekNo(id); const { b, w } = where(n); const x = dt(n, IDS.indexOf(id.slice(-3))); return `${x.getUTCDate()} ${MON[x.getUTCMonth()].slice(0, 3)}, ${b === 2 ? 'block 2, ' : ''}week ${w}${S.again.includes(n) ? ' again' : `<span class="total"> of ${b === 1 ? blockLen() : span()}</span>`}${light(n) ? ', lighter' : ''}`; }
export const dayName = (id) => DAYN[IDS.indexOf(id.slice(-3))];
/** After a workout your levels move, so later weeks are worked out again. Weeks you changed yourself stay. */
export const redoWeeks = () => { for (const n of Object.keys(S.weeks)) if (+n > NOW && !S.weeks[n].some((s) => s.edited || s.status === 'done')) delete S.weeks[n]; };

/** Sessions for any week. Past weeks use sample results; future ones assume you hit every set. */
export function weekOf(n) {
  if (n === NOW) return S.week; if (S.weeks[n]) return S.weeks[n];
  const { b, w } = where(n); const lt = light(n); if (b === 2 && !S.next) { const was = { ...K }; plain({ focus: S.year[1].focus, days: 5, min: 45 }); buildBlock(proposed(), S.nextFrom, true); Object.assign(K, was); } const base = b === 2 ? S.next.week : n > NOW && S.later ? S.later : S.base; const done = n < NOW; const off = { 2: 'fri', 3: 'tue' }[n];
  let ups = 0; for (let k = NOW + 1; k <= n; k += 1) if (!light(k)) ups += 1;
  return (S.weeks[n] = base.map((s, i) => {
    const x = { id: `w${n}-${IDS[i]}`, name: s.name, focus: s.focus, kind: s.kind, dow: s.dow, date: dt(n, i).getUTCDate(), day: `${DAYN[i]} ${dmy(dt(n, i))}`, far: true, bonus: s.status === 'optional', items: [] };
    x.items = s.items.map((it) => {
      if (it.r) return done ? { r: it.r, got: 1 } : { r: it.r }; let y = clean(it);
      if (it.iv) y = { ...y, iv: it.short ? it.iv : IV(w) };
      else if (EX[it.ex].pattern === 'Cardio') y = { ...y, n: it.hold ? it.n : (it.n ?? EX[it.ex].n) + (it.ex === 'walk' ? 0 : Math.max(-10, (b === 1 ? n - NOW : w - 1) * 2)) };
      else if (done) { const h = (HISTORY[it.ex] || []).filter((q) => +q[0].slice(5) <= n).pop(); y = h ? { ...y, kg: h[1], n: h[2] } : { ...shift(y, n - NOW), sets: y.sets }; }
      else { const l = S.level[it.ex]; const at = l ? { ...y, n: l.n, note: l.note, ...(l.kg ? { kg: l.kg } : {}) } : y; y = shift(at, b === 1 ? Math.max(0, ups - (it.fresh || S.week[i].status === 'done' ? 1 : 0)) : Math.max(0, w - 1 - Math.floor(w / 4))); y.sets = it.sets; }
      if (lt) y = halve(y); if (done) y.got = y.iv ? 1 : Array(y.sets ?? 1).fill(y.n ?? EX[y.ex].n); return y;
    });
    x.status = s.status === 'rest' ? 'rest' : done ? (off === IDS[i] ? 'skipped' : 'done') : s.status === 'optional' ? 'optional' : 'upcoming'; if (x.status === 'done') x.took = minutes(x.items); if (x.status === 'skipped') x.late = true; if (x.late) x.items.forEach((q) => { delete q.got; });
    return x;
  }));
}
/** Totals for the block, worked out from the sample sessions. Both sides count. */
export function stats() {
  const wk = Array.from({ length: NOW }, (_, i) => weekOf(i + 1)); const all = [...wk.flat(), ...S.loose]; const done = all.filter((s) => s.status === 'done');
  const one = (it) => (it.ex && Array.isArray(it.got) && it.ex === 'emom' ? (parseInt(it.note, 10) || 0) * it.got[0] : it.ex && Array.isArray(it.got) && EX[it.ex].unit === 'reps' ? it.got.reduce((x, y) => x + y, 0) * (EX[it.ex].side ? 2 : 1) : 0); const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
  const reps = (s) => (s.status === 'done' ? sum(s.items, one) : 0); const kilos = (s) => (s.status === 'done' ? sum(s.items, (it) => one(it) * (it.kg || 0)) : 0);
  return { hours: (sum(done, (s) => s.took) / 60).toFixed(1), reps: sum(done, reps), heavy: Math.max(...done.flatMap((s) => s.items.map((it) => it.kg || 0))), vol: wk.slice(0, -1).map((w) => sum(w, kilos)), days: wk[NOW - 2].map((s) => [s.dow, reps(s)]) };
}
const label = (n) => { const { b, w } = where(n); return b === 1 ? `Week ${w}${S.again.includes(n) ? ' again' : ''}` : `Block 2, week ${w}`; };
/** The last six weeks day by day, and how often each day of the week gets done. Days that were optional and not done are not counted against you. */
export function pattern() {
  const from = Math.max(1, NOW - 5); const weeks = Array.from({ length: NOW - from + 1 }, (_, i) => weekOf(from + i));
  const cell = (s) => (s.status === 'done' ? 'done' : s.status === 'skipped' ? 'skipped' : s.id === S.today ? 'now' : s.status === 'rest' ? 'rest' : '');
  const days = IDS.map((_, i) => { const l = weeks.map((w) => cell(w[i])); const s = S.base[i]; const done = l.filter((x) => x === 'done').length; const off = weeks.map((w, k) => [k, l[k], w[i]]).filter(([, x, q]) => x === 'skipped' && q.was !== 'optional').map(([k]) => { const d = dt(from + k, i); return `${d.getUTCDate()} ${MON[d.getUTCMonth()].slice(0, 3)}`; }); return { off, day: DAYN[i], type: typeOf(s), name: s.status === 'rest' ? s.name : s.kind === 'Strength' ? nameOf(s) : typeOf(s), done, of: done + off.length }; });
  const worst = days.filter((d) => d.of - d.done > 1).sort((a, b) => (b.of - b.done) / b.of - (a.of - a.done) / a.of)[0];
  return { rows: weeks.map((w, i) => [`${dt(from + i).getUTCDate()} ${MON[dt(from + i).getUTCMonth()].slice(0, 3)}`, w.map(cell)]), days, done: days.reduce((a, d) => a + d.done, 0), not: days.reduce((a, d) => a + d.off.length, 0),
    note: worst ? `Least done: ${worst.day} ${worst.type.toLowerCase()}, ${worst.done} of ${worst.of}.` : 'No day stands out as one you leave out.' };
}
const about = (n) => { const l = weekOf(n); const real = l.filter((s) => !['rest', 'optional'].includes(s.status) && !s.bonus); const d = (n === NOW ? thisWeek().filter((s) => s.status === 'done' && s.kind !== 'Mobility') : real.filter((s) => s.status === 'done')).length; return [range(n), n <= NOW ? `${d} of ${n === NOW ? weekDays() : real.length} done` : plural(real.length, 'session'), light(n) ? 'lighter' : '', tests(n) ? 'retests' : ''].filter(Boolean).join(', '); };
const weekScreen = (first) => { let n = first; const scr = { title: '', large: true, get n() { return n; }, set n(v) { n = v; scr.title = label(v); },
  body: () => `<p class="lede">${range(n)}${n === NOW ? ', this week' : ''}</p>${light(n) ? '<p style="margin-top:10px">A lighter week. Half the sets, and nothing moves up.</p>' : ''}
    <ul class="list" style="margin-top:12px">${(n === NOW ? thisWeek() : weekOf(n)).map((s) => (s.status === 'rest' ? `<li><div class="row"><span class="g"><span class="dim">${esc(s.name)}</span><span class="sub">${s.day}</span></span></div></li>` : link({ label: nameOf(s), sub: dayStatus(s), act: `openDay:${s.id}` }))).join('')}</ul>
    ${n > NOW && tests(n) ? `<h3 class="sec">Retests this week</h3><ul class="list">${RETESTS.filter(([, id]) => !S.teen || id !== 'row2k').map(([a, id]) => link({ label: a, sub: 'On any fresh day', act: `test:${id}` })).join('')}</ul>` : ''}
    ${n > NOW ? '<p class="foot" style="margin-top:10px">Weights assume you hit every set. They wait for you if you do not.</p>' : ''}`,
  bar: () => `<div class="actions" style="margin:0"><button class="btn" data-do="wk:-1" ${n <= 1 ? 'disabled' : ''}>Earlier</button><button class="btn" data-do="wk:1" ${n >= lastWeek() ? 'disabled' : ''}>Later</button></div>` }; scr.title = label(n); return scr; };
let here = null;
const weeksScreen = { title: 'All weeks', large: true, body: () => { const t = Array.from({ length: lastWeek() }, (_, i) => i + 1); const row = (n) => link({ label: label(n).replace('Block 2, week', 'Week'), sub: about(n), value: n === NOW ? 'Now' : '', act: `week:${n}` });
  return `<h3 class="sec" style="margin-top:14px">This block</h3><ul class="list">${t.filter((n) => where(n).b === 1).map(row).join('')}</ul><h3 class="sec">Next block, ${esc(planNext().name)}</h3><ul class="list">${t.filter((n) => where(n).b === 2).map(row).join('')}</ul>`; } };
on({ weeks: () => push(weeksScreen), week: (n) => { here = weekScreen(+n); push(here); }, wk: (d) => { here.n += +d; refresh(); document.querySelector('.tab.on .screen:last-child .body').scrollTop = 0; } });

/* ---------- the year ---------- */
S.year = [{ focus: 'balanced', why: 'You are here' }, { focus: 'cardio', why: 'VO2 max is the one you skip most' }, { focus: 'strength', why: 'Back to building after a cardio block' }, { focus: 'balanced', why: 'Hold what you have built, then choose again' }];
const yearWeek = (i) => (i ? S.nextFrom + (i > 1 ? span() + (i - 2) * 12 : 0) : 1);
/** A plan goes by its own name, or by what comes first in it. */
export const planName = (y) => y.name || FOCI[y.focus][0];
export const planNow = () => ({ name: planName(S.year[0]), word: 'Balanced', line: S.paused ? `Paused in week ${weekNow()}` : `Week ${weekNow()} of ${blockLen()}`, bar: `<div class="block12" role="img" aria-label="Week ${weekNow()} of ${blockLen()}. ${blockLen() > 7 ? 'Weeks 4 and 8 are' : 'Week 4 was'} lighter.">${Array.from({ length: blockLen() }, (_, i) => `<i class="${i < weekNow() ? 'on' : ''} ${[4, 8].includes(i + 1) ? 'l' : ''}"></i>`).join('')}</div>` });
export const planNext = () => ({ name: planName(S.year[1]), line: `${span()} weeks, from ${blockStart(S.nextFrom)}` });
const yearList = () => S.year.map((y, i) => link({ label: `${i === 0 ? 'Now: ' : ''}${planName(y)}`, sub: `${i === 0 ? `Until ${dmy(dt(S.nextFrom - 1, 6))}` : `From ${dmy(dt(yearWeek(i)))}`}. ${y.why}`, act: i === 0 ? 'weeks' : i === 1 ? 'newBlock' : `yearSet:${i}` })).join('');
on({
  yearSet: (i) => sheet({ title: `Block from ${dmy(dt(yearWeek(+i)))}`, body: () => `<ul class="list" role="radiogroup">${Object.entries(FOCI).map(([k, [a, b]]) => radio({ label: a, sub: b, on: S.year[i].focus === k, act: `yearDo:${i}:${k}` })).join('')}</ul><p class="gf">You can change this until the block starts.</p>` }),
  yearDo: (i, k) => { S.year[i] = { focus: k, why: 'Your choice' }; closeSheet(); refresh(); },
});

const MOB = { 'Mobility, hips and back': ['thu', 'fri'], 'Mobility, upper back': ['wed', 'mon'], 'Mobility, full flow': ['sat'] };
/** One day of a plan as a session: [day, name, words, exercise ids, a workout of your own]. Cardio is cut to fit short days. */
export function toSession([d, a, , ids, own], i) {
  const it = (id) => { const { hit, ...x } = startAt(id); return x; }; const R = (r) => ({ r }); const o = { id: IDS[i], dow: d, day: DAYN[i], status: 'upcoming', items: [] }; const kit = K.kit && !K.kit.length ? [] : S.kit[S.loc]; const small = K.min <= 30;
  if (a === 'Rest') return { ...o, name: 'Rest day', kind: 'Rest', status: 'rest' };
  if (own) return { ...o, ...structuredClone(own) };
  const f = a.slice(a.indexOf(', ') + 2); const focus = f[0].toUpperCase() + f.slice(1);
  if (ids?.length) return { ...o, focus, kind: 'Strength', items: [R('warmup'), ...ids.map(it), ...(K.min > 20 ? [R(K.kit ? 'fri' : ['mon', 'wed', 'fri'][i % 3])] : [])] };
  if (MOB[a]) return { ...o, focus, kind: 'Mobility', items: MOB[a].map(R) };
  if (/^Int/.test(a)) {
    const ex = ['rowint', 'bikeint', 'ropeint'].find((x) => have(x, kit)); if (!ex) return { ...o, focus: 'Brisk walk', kind: 'VO2 max', items: [R('warmup'), { ex: 'walk', sets: 1, n: Math.max(12, Math.min(25, K.min - 7)), hold: true, note: 'Fast up any hills, easy in between' }] };
    const [n, on5, off] = /long/.test(a) ? [4, 240, 180] : /short/.test(a) ? [12, 30, 30] : [8, 60, 60]; const fits = Math.max(2, Math.min(n, Math.floor(((K.min - 7) * 60) / (on5 + off))));
    return { ...o, kind: 'VO2 max', items: [R('warmup'), { ex, iv: [fits, on5, off], ...(small || n !== 8 ? { short: true } : {}) }] };
  }
  const ex = ['easyrow', 'easybike'].find((x) => have(x, kit)) || 'walk'; return { ...o, kind: 'Endurance', items: [{ ex, sets: 1, n: small ? (/long/.test(a) ? K.min : 20) : /long/.test(a) ? 40 : 25, ...(small ? { hold: true } : {}) }, ...(small ? [] : [R('thu')])] };
}
/** Makes the chosen week your next block, from a given week. auto: suggested, not chosen. */
export function buildBlock(rows, from, auto) {
  const week = rows.map(toSession); const redo = Math.min(from, S.nextFrom); for (const n of Object.keys(S.weeks)) if (+n >= redo) delete S.weeks[n]; /* earlier weeks keep their changes */
  S.next = { week, weeks: K.weeks }; S.nextFrom = from; if (!auto) S.year[1] = { focus: K.focus, name: K.name, why: S.year[1].focus === K.focus && !K.name ? S.year[1].why : 'Your choice' };
}

/* ---------- a light week, and doing it again ---------- */
/** Last week, when fewer than half of its workouts were done. Anything done counts, planned or not. */
export function lightWeek() {
  const n = NOW - 1; if (n < 1 || S.paused || where(NOW).b === 2 || S.again.includes(NOW)) return null;
  const of = weekOf(n).filter((s) => !['rest', 'optional'].includes(s.status) && !s.bonus).length; const done = weekOf(n).filter((s) => s.status === 'done').length;
  return done * 2 < of ? { done, of, again: where(n).w, next: where(NOW).w } : null;
}
const againMenu = () => { const l = lightWeek(); return S.again.includes(NOW) ? [[`Move on to week ${weekNow() + 1}`, 'againUndo', '', `Instead of week ${weekNow()} again`]] : l ? [[`Repeat week ${l.again}`, 'againDo', '', `Last week: ${l.done} of ${l.of} done`]] : []; };
/** Everything after this week moves by a week. Later sessions you changed yourself move with it. */
function slide(d, change) {
  const mine = Object.entries(S.weeks).filter(([n]) => +n > NOW).flatMap(([n, l]) => l.map((s, i) => [+n + d, i, s]).filter(([, , s]) => s.edited)); for (const n of Object.keys(S.weeks)) if (+n > NOW) delete S.weeks[n];
  change(); S.nextFrom += d; S.asked = NOW; for (const [n, i, s] of mine) if (n > NOW) Object.assign(weekOf(n)[i], { items: s.items, edited: true }); refresh();
}
on({
  lastWeek() { const l = lightWeek(); const ease = [4, 8].find((w) => w > l.again); ask(`Repeat week ${l.again}?`, `You did ${l.done} of ${l.of} workouts. Repeating moves ${ease ? 'the lighter week and ' : ''}the end of the block back a week. Your weights wait either way.`, [[`Repeat week ${l.again}`, 'againDo', 'main'], [`Move on to week ${l.next}`, 'againNo'], ['Decide later', null]]); },
  againDo() { slide(1, () => S.again.push(NOW)); toast(`Week ${weekNow()} again. The block now ends on ${dmy(dt(S.nextFrom - 1, 6))}.`); },
  againNo() { S.asked = NOW; refresh(); toast(`On to week ${weekNow()}`); },
  againUndo() { slide(-1, () => { S.again = S.again.filter((n) => n !== NOW); }); toast(`On to week ${weekNow()}. The block ends on ${dmy(dt(S.nextFrom - 1, 6))}.`); },
});

/* ---------- time off, and shorter sessions ---------- */
on({
  planMenu: () => menu('Plan', [S.paused ? ['Restart the plan', 'resume'] : ['Pause the plan', 'pause', '', 'Holidays, illness or a busy patch'], ['Start a new block', 'newBlock', '', 'See how this one went, then choose a focus'], ...againMenu()]),
  pause: () => ask('Pause the plan?', 'The weeks wait for you. Nothing is marked as skipped, and your levels stay. You can still do any session you like.', [['Pause', 'pauseDo', 'main'], ['Cancel', null]]),
  pauseDo: () => { S.paused = true; refresh(); toast(`Paused. You pick up in week ${weekNow()}.`); },
  resume: () => ask('Welcome back', 'After more than a week off, an easier week helps: half the sets, one step lighter. Then you carry on where you were.', [['Start with an easier week', 'resumeDo:1', 'main'], ['Carry on where I was', 'resumeDo:0']]),
  resumeDo: (easy) => { S.paused = false; if (+easy) thisWeek().filter((s) => !['done', 'rest'].includes(s.status)).forEach((s) => { s.items = s.items.map((it) => (it.ex && !it.iv && EX[it.ex].pattern !== 'Cardio' ? { ...halve(shift(it, -1)), why: 'Easier week' } : halve(it))); }); refresh(); toast(+easy ? 'This week is easier. Next week is back to normal.' : `Back to week ${weekNow()}`); },
  trim: (id) => { const s = slot(id); const full = minutes(s.full || s.items); sheet({ title: 'Short on time?', body: () => `<ul class="list">${[15, 20, 30, 40].filter((m) => m < full - 4).map((m) => { const l = cut(s.full || s.items, m); return link({ label: `${m} minutes`, sub: l.map(itemName).join(', '), act: `trimDo:${id}:${m}` }); }).join('')}${s.full ? link({ label: 'The full session', sub: `About ${full} min`, act: `trimDo:${id}:0` }) : ''}</ul><p class="gf">Main lifts first. What is left out stays at the same level. The 15 minute version has no warm-up, so make your first set an easy one.</p>` }); },
  trimDo: (id, m) => { const s = slot(id); s.full ||= s.items; if (+m) s.items = cut(s.full, +m); else { s.items = s.full; delete s.full; } closeSheet(); refresh(); },
});
/** Keeps the warm-up (when there is time) and the main lifts, then adds what fits, in the planned order. */
function cut(items, m) {
  const keep = []; let left = m; const size = (x) => minutes([x]); const add = (x) => { if (size(x) <= left) { keep.push(x); left -= size(x); } };
  const warm = items.find((x) => x.r === 'warmup'); if (warm && m >= 20) add(warm);
  const lifts = items.filter((x) => x.ex); const rank = (x) => (EX[x.ex].main || x.iv ? 0 : EX[x.ex].acc ? 2 : 1); for (const x of [...lifts].sort((a, b) => rank(a) - rank(b))) { const y = { ...x, src: x }; if (size(y) > left && y.sets > 2) y.sets = 2; if (x.iv && size(y) > left) y.iv = [Math.max(3, Math.floor((left * 60) / (x.iv[1] + x.iv[2]))), x.iv[1], x.iv[2]]; add(y); }
  if (!lifts.length) items.filter((x) => x.r !== 'warmup').forEach(add);
  return items.map((x) => keep.find((k) => k === x || k.src === x)).filter(Boolean).map(({ src, ...x }) => x);
}

/* ---------- the Plan tab ---------- */
const yearScreen = { title: 'The year ahead', large: true, body: () => `<ul class="list" style="margin-top:12px">${yearList()}</ul><p class="foot" style="margin-top:10px">Suggested from what you have done. Each block ends with retests and a look back, and you choose the next one.</p>` };
on({ year: () => push(yearScreen) });
/** The plan you are on: where you are in it, what is next, and how to change it. */
export const planBody = () => `<p class="foot" style="margin-top:12px">Until ${dmy(dt(S.nextFrom - 1, 6))}. Every fourth week is lighter.</p>${planNow().bar}
  ${S.nextFrom > NOW + 1 ? `<h3 class="sec">Your week</h3><p class="foot mixof">Tap a day to change it, from ${blockStart(NOW + 1)} on. This week stays as it is.</p>${weekList(true, S.rows || nowRows(), 'nowDay')}${S.rows ? '<button class="btn text" data-do="nowReset">Undo all changes to this plan</button>' : ''}` : ''}
  <h3 class="sec">Further ahead</h3><ul class="list">${link({ label: 'Next week', sub: about(NOW + 1), act: `week:${NOW + 1}` })}${link({ label: 'All weeks', sub: 'Look back, or further ahead', act: 'weeks' })}${link({ label: 'The year ahead', sub: `Next: ${planNext().name}`, act: 'year' })}${link({ label: S.paused ? 'Restart or change the plan' : 'Pause or change the plan', sub: 'Time off, or a new focus', act: 'planMenu' })}</ul>`;
/** Later weeks follow the changed days. This week and the weeks behind you stay as they were. */
function laterWeeks(i) { S.later = S.rows.map(toSession); if (i != null) changed.add(i); changed.forEach((d) => S.later[d].items.forEach((x) => { x.fresh = true; })); redoWeeks(); }
let changed = new Set();
on({
  nowDay: (i) => { const rows = S.rows || nowRows(); plain({ focus: S.year[0].focus, days: 5, min: 45, week: rows, done: (d) => { S.rows = rows; laterWeeks(d); toast(`${DAYN[d]} changes from ${blockStart(NOW + 1)}`); } }); run(`kDay:${i}`); },
  nowReset: () => ask('Undo all changes to this plan?', 'Every day goes back to how the plan had it.', [['Undo changes', 'nowResetDo', 'main'], ['Cancel', null]]), nowResetDo: () => { S.rows = S.later = null; changed = new Set(); redoWeeks(); refresh(); toast('Your plan is back as it was'); },
});
root('plan', { title: 'Plan', large: true, actions: menuButton, body: plansBody });
