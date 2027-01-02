// Start a new block: how the last one went, a focus, then a week to edit.
import { EX } from './data.js';
import { S, have } from './state.js';
import { choose, remember, DAYS } from './pick.js';
import { NOW, buildBlock, blockStart, planNext, toSession } from './plan.js';
import { openBuilder, fromItems, flat } from './build.js';
import { kindOf } from './workout.js';
import { on, push, popToRoot, refresh, sheet, closeSheet, ask, toast, esc, ic, link, radio, seg, showTab, minutes } from './ui.js';

export const FOCI = {
  balanced: ['Balanced', 'Strength, VO2 max, endurance and mobility share the week.'],
  strength: ['Strength first', 'An extra strength day. Cardio holds steady.'],
  cardio: ['VO2 max and endurance first', 'Two interval days and a longer easy one. Strength holds steady.'],
  rotate: ['Rotating focus', 'Four weeks each: strength, VO2 max, then endurance.'],
};
/** What is being chosen. kit, rows, own, name and weeks are only set when it comes from the plan library or is a plan of your own. */
const PLAIN = { kit: null, rows: null, own: null, name: '', weeks: 12, done: null };
export const K = { focus: 'balanced', days: 5, min: 45, week: null, ...PLAIN };
export const plain = (more = {}) => Object.assign(K, PLAIN, more);
/* Type first, then what makes this one different. */
const A = ['Strength, squat and press', 'Squat, press and row']; const B = ['Strength, hinge and pull', 'Deadlift, pull-ups, press, carry']; const C = ['Strength, single leg and hinge', 'Split squat, deadlift, press']; const D = ['Strength, press and pull', 'Press, row and carry']; const F = ['Strength, whole body, squat first', 'Every pattern in one session']; const G = ['Strength, whole body, hinge first', 'Every pattern, led by the deadlift'];
const I = ['Intervals', 'Hard efforts, easy recovery between']; const I2 = ['Intervals, short', 'Thirty seconds hard, thirty easy']; const E = ['Endurance, easy', 'Builds endurance without tiring you']; const L = ['Endurance, long', 'Most of your endurance minutes']; const I3 = ['Intervals, long', 'Four minutes hard, three easy']; const M1 = ['Mobility, hips and back', 'Guided, about 15 min']; const M2 = ['Mobility, upper back', 'Guided, about 10 min']; const M3 = ['Mobility, full flow', 'Guided, about 17 min'];
const ALL = [A, B, C, D, F, G, I, I2, I3, E, L, M1, M2, M3];
/** One template per focus and number of days. No hard intervals the day before heavy lower-body work. */
const PLANS = {
  balanced: { 3: { Mon: F, Wed: [I[0], 'Hard cardio, then easy minutes to finish'], Fri: G }, 4: { Mon: A, Tue: E, Thu: B, Fri: I }, 5: { Mon: A, Tue: I, Wed: B, Thu: E, Fri: C }, 6: { Mon: A, Tue: I, Wed: B, Thu: E, Fri: C, Sat: L } },
  strength: { 3: { Mon: A, Wed: B, Fri: [C[0], `${C[1]}, short intervals to finish`] }, 4: { Mon: A, Tue: B, Thu: C, Fri: I }, 5: { Mon: A, Tue: B, Wed: E, Thu: C, Fri: D }, 6: { Mon: A, Tue: B, Wed: E, Thu: C, Fri: D, Sat: I } },
  cardio: { 3: { Mon: F, Wed: I, Fri: L }, 4: { Mon: F, Tue: I, Thu: G, Sat: L }, 5: { Mon: F, Tue: I, Wed: E, Thu: G, Fri: I2 }, 6: { Mon: F, Tue: I, Wed: E, Thu: G, Fri: I2, Sat: L } },
};
PLANS.rotate = PLANS.strength;
const KIND = { [A[0]]: 'a', [B[0]]: 'b', [C[0]]: 'c', [D[0]]: 'd', [F[0]]: 'whole', [G[0]]: 'whole2' };
/** Real exercises for a strength day, from the equipment given. Fewer when sessions are short. */
const fill = (name, kit, taken, easy) => { const n = { 20: 2, 30: 3, 45: 5, 60: 6 }[K.min]; const ids = choose(DAYS[KIND[name]].slice(0, Math.max(n, 2)), kit, { taken, easy }); taken.push(...ids.filter((id) => !EX[id].main)); return ids; };
const words = (ids) => ids.map((id) => EX[id].name).join(', ');
const kitNow = () => K.kit || S.kit[S.loc];
/** One day: [day, name, words, exercises, a workout of your own]. */
const row = (d, a, b, kit, taken, easy) => { const own = K.rows?.[d]; const ids = Array.isArray(own) && own[0] === a ? own[1].filter((id) => have(id, kit)).slice(0, K.min / 10) : KIND[a] ? fill(a, kit, taken, easy) : []; return [d, a, words(ids) || b, ids]; };
export function proposed(kit = kitNow(), easy = false) { const taken = []; const w = week().map(([d, a, b]) => row(d, a, b, kit, taken, easy)); remember(taken); return w; }
const week = () => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => { const r = K.rows && K.rows[d]; return [d, ...(K.rows ? (Array.isArray(r) ? [r[0], ''] : ALL.find((x) => x[0] === r) || ['Rest', '']) : PLANS[K.focus][K.days][d] || ['Rest', ''])]; });
const FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
export const resetWeek = () => { K.week = proposed(); }; const reset = resetWeek;
/* in place, so a plan of your own keeps the change */
const setDay = (i, r) => { K.week[i] = r; K.done?.(i); refresh(); };

/** A workout of your own on a day of a plan. */
const mine = (d, name, blocks, min) => { const items = flat(structuredClone(blocks)); items.forEach((x) => { if (x.iv) x.short = true; }); return [d, name, `About ${min || minutes(items)} min`, [], { name, kind: kindOf(items), items }]; };

const first = { title: 'New block', large: true,
  body: () => `<p class="lede">You are in week 6 of 12. Your history and levels carry into the next block.</p>
    <h3 class="sec">How this one is going</h3><div class="bal">${[['Strength', 14, 15], ['VO2 max', 4, 5], ['Endurance', 5, 5]].map(([n, a, b]) => `<div><div class="top"><span>${n}</span><span class="dim num">${a} of ${b} sessions</span></div><div class="track"><i style="width:${(100 * a) / b}%"></i></div></div>`).join('')}</div><p class="foot" style="margin-top:12px">Weeks 1 to 5</p>
    <ul class="list" style="margin-top:12px">${[['Goblet squat', '16 kg × 8, now 20 kg × 10'], ['1-arm press', '12 kg × 6, now 16 kg × 5'], ['Dead hang', '28 sec, now 40 sec'], ['2 km row', '9:12, now 8:58']].map(([a, b]) => `<li><div class="row"><span class="g"><span>${a}</span><span class="sub num">${b}</span></span></div></li>`).join('')}</ul>
    <h3 class="sec">What comes first?</h3><ul class="list" role="radiogroup">${Object.entries(FOCI).map(([k, [a, b]]) => radio({ label: a, sub: b, on: K.focus === k, act: `kFocus:${k}` })).join('')}</ul>`,
  bar: () => '<button class="btn main" data-do="kNext">Continue</button>' };
export const weekList = (edit, rows = K.week, act = 'kDay') => `<ul class="list">${rows.map(([d, a, b], i) => `<li><button class="row" ${edit ? `data-do="${act}:${i}"` : 'disabled'}><span class="g"><span class="${a === 'Rest' ? 'dim' : ''}">${esc(a)}</span><span class="sub">${FULL[d]}${b ? `. ${esc(b)}` : ''}</span></span>${edit ? ic('chev', 'chev') : ''}</button></li>`).join('')}</ul>`;
const second = { title: 'Your week', large: true,
  body: () => `<p class="lede">${FOCI[K.focus][0]}, 12 weeks</p>
    <p class="gh" style="margin-inline:0">Days a week</p>${seg('Days a week', [3, 4, 5, 6], K.days, 'kDays')}<p class="gh" style="margin-inline:0">Minutes a session, at most</p>${seg('Minutes a session', [20, 30, 45, 60], K.min, 'kMin')}
    <h3 class="sec">Proposed week</h3>${K.focus === 'rotate' ? '<p class="foot">Weeks 1 to 4, strength. It changes in weeks 5 and 9.</p>' : ''}${weekList(true)}<button class="btn text" data-do="kAll">Change the smaller exercises</button><p class="foot" style="margin-top:10px">Main lifts stay the same all block so they can progress. Uses your ${S.loc} equipment. Every fourth week is lighter. Tap a day to change it.</p>`,
  bar: () => '<button class="btn main" data-do="kStart">Use this week</button>' };
on({
  newBlock: () => { plain({ focus: S.year[1].focus, days: 5, min: 45 }); reset(); push(first); }, kFocus: (v) => { K.focus = v; reset(); refresh(); }, kNext: () => push(second), kDays: (v) => { K.days = +v; reset(); refresh(); }, kMin: (v) => { K.min = +v; if (K.own) K.own.min = K.min; const taken = []; K.week.forEach((r, i) => { if (KIND[r[1]] && !r[4]) K.week[i] = row(r[0], r[1], '', kitNow(), taken); }); refresh(); },
  kAgain: (i) => { closeSheet(); setDay(i, row(K.week[i][0], K.week[i][1], '', kitNow(), [])); }, kAll: () => { reset(); refresh(); toast('Main lifts stay, smaller ones changed'); },
  kDay(i) { const r = K.week[i]; const set = (l) => l.map(([a, b]) => link({ label: a, sub: KIND[a] ? 'Built from your equipment' : b, act: `kSet:${i}:${a}`, value: r[1] === a ? 'Now' : '' })).join('');
    sheet({ title: FULL[r[0]], tall: true, body: () => `<ul class="list">${r[1] === 'Rest' ? '' : link({ label: 'Edit this workout', sub: r[1], act: `kEdit:${i}` })}${KIND[r[1]] && !r[4] ? `<li><button class="row" data-do="kAgain:${i}"><span class="g"><span>Change the smaller exercises</span><span class="sub">Main lifts stay</span></span></button></li>` : ''}${link({ label: 'Build a new one', sub: 'Also kept in your workouts', act: `kBuild:${i}` })}${r[1] === 'Rest' ? '' : `<li><button class="row" data-do="kSet:${i}:Rest"><span class="g">Make it a rest day</span></button></li>`}</ul>
      ${S.saved.length ? `<p class="gh">Your workouts</p><ul class="list">${S.saved.map((w, k) => link({ label: w.name, sub: `About ${w.min} min`, act: `kMine:${i}:${k}` })).join('')}</ul>` : ''}<p class="gh">Strength</p><ul class="list">${set([A, B, C, D, F, G])}</ul><p class="gh">Cardio</p><ul class="list">${set([I, I2, I3, E, L])}</ul><p class="gh">Mobility</p><ul class="list">${set([M1, M2, M3])}</ul>` }); },
  kSet: (i, a) => { closeSheet(); setDay(i, row(K.week[i][0], a, ALL.find((x) => x[0] === a)?.[1] || '', kitNow(), [])); },
  kMine: (i, k) => { closeSheet(); const w = S.saved[k]; setDay(i, mine(K.week[i][0], w.name, w.blocks, w.min)); },
  kBuild: (i) => { closeSheet(true); openBuilder('My workout', [], { label: 'Use this workout', keep: true, done: (w) => setDay(i, mine(K.week[i][0], w.name, w.blocks, w.min)) }); },
  kEdit: (i) => { closeSheet(true); const s = toSession(K.week[i], i); openBuilder(K.week[i][1], fromItems(s.items), { label: 'Save to this plan', done: (w) => setDay(i, mine(K.week[i][0], w.name, w.blocks, w.min)) }); },
  kStart: () => ask('When should it start?', `Finishing the current block first gives you a full set of retests to compare. It takes the place of ${planNext().name} as your next block.`, [[`After this block, ${blockStart(S.nextFrom)}`, `kGo:${S.nextFrom}`, 'main'], [`Next Monday, ${blockStart(NOW + 1)}`, `kGo:${NOW + 1}`], ['Cancel', null]]),
  kGo: (n) => { buildBlock(K.week, +n); popToRoot(); showTab('plan'); toast(`${planNext().name} starts ${blockStart(+n)}`); },
});
