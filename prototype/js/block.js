// Start a new block: how the last one went, a focus, then a week to edit.
import { EX } from './data.js';
import { S } from './state.js';
import { choose, remember, DAYS } from './pick.js';
import { buildBlock, blockStart, NOW } from './plan.js';
import { on, push, popToRoot, refresh, sheet, closeSheet, menu, ask, toast, esc, ic, radio, seg, showTab } from './ui.js';

export const FOCI = {
  balanced: ['Balanced', 'Strength, VO2 max, endurance and mobility share the week.'],
  strength: ['Strength first', 'An extra strength day. Cardio holds steady.'],
  cardio: ['VO2 max and endurance first', 'Two interval days and a longer easy one. Strength holds steady.'],
  rotate: ['Rotating focus', 'Four weeks each: strength, VO2 max, then endurance.'],
};
export const K = { focus: 'balanced', days: 5, min: 45, week: null };
const A = ['Strength A', 'Squat, press, deadlift, swings']; const B = ['Strength B', 'Pull-ups, row, swings, carry']; const C = ['Strength C', 'Kettlebell complex, Cossack squat']; const F = ['Strength, whole body', 'Every pattern in one session'];
const I = ['Intervals', 'The one hard cardio day']; const I2 = ['Short intervals', 'A second, shorter hard day']; const E = ['Easy cardio and mobility', 'Builds endurance without tiring you']; const L = ['Long easy cardio', 'Most of your endurance minutes'];
/** One template per focus and number of days. No hard intervals the day before heavy lower-body work. */
const PLANS = {
  balanced: { 3: { Mon: F, Wed: [I[0], 'Hard cardio, then easy minutes to finish'], Fri: F }, 4: { Mon: A, Tue: E, Thu: B, Fri: I }, 5: { Mon: A, Tue: I, Wed: B, Thu: E, Fri: C }, 6: { Mon: A, Tue: I, Wed: B, Thu: E, Fri: C, Sat: L } },
  strength: { 3: { Mon: A, Wed: B, Fri: [C[0], `${C[1]}, short intervals to finish`] }, 4: { Mon: A, Tue: B, Thu: C, Fri: I }, 5: { Mon: A, Tue: B, Wed: E, Thu: ['Strength C', 'Heavier squat and hinge'], Fri: ['Strength D', 'Press, pull and carry'] }, 6: { Mon: A, Tue: B, Wed: E, Thu: ['Strength C', 'Heavier squat and hinge'], Fri: ['Strength D', 'Press, pull and carry'], Sat: I } },
  cardio: { 3: { Mon: F, Wed: I, Fri: L }, 4: { Mon: F, Tue: I, Thu: F, Sat: L }, 5: { Mon: F, Tue: I, Wed: E, Thu: ['Strength, whole body', 'Keeps what you have built'], Fri: I2 }, 6: { Mon: F, Tue: I, Wed: E, Thu: ['Strength, whole body', 'Keeps what you have built'], Fri: I2, Sat: L } },
};
PLANS.rotate = PLANS.strength;
const KIND = { 'Strength A': 'a', 'Strength B': 'b', 'Strength C': 'c', 'Strength D': 'd', 'Strength, whole body': 'whole' };
/** Real exercises for a strength day, from the equipment given. Fewer when sessions are short. */
const fill = (name, kit, taken, easy) => { const n = { 20: 2, 30: 3, 45: 5, 60: 6 }[K.min]; const ids = choose(DAYS[KIND[name]].slice(0, Math.max(n, 2)), kit, { taken, easy }); taken.push(...ids.filter((id) => !EX[id].main)); return ids; };
const words = (ids) => ids.map((id) => EX[id].name).join(', ');
const row = (d, a, b, kit, taken, easy) => { const ids = KIND[a] ? fill(a, kit, taken, easy) : []; return [d, a, words(ids) || b, ids]; };
export function proposed(kit = S.kit[S.loc], easy = false) { const taken = []; const w = week().map(([d, a, b]) => row(d, a, b, kit, taken, easy)); remember(taken); return w; }
const week = () => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => [d, ...(PLANS[K.focus][K.days][d] || ['Rest', ''])]);
const FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const reset = () => { K.week = proposed(); };

const first = { title: 'New block', large: true,
  body: () => `<p class="lede">You are in week 6 of 12. Your history and levels carry into the next block.</p>
    <h3 class="sec">How this one is going</h3><div class="bal">${[['Strength', 14, 15], ['VO2 max', 4, 5], ['Endurance', 5, 5]].map(([n, a, b]) => `<div><div class="top"><span>${n}</span><span class="dim num">${a} of ${b} sessions</span></div><div class="track"><i style="width:${(100 * a) / b}%"></i></div></div>`).join('')}</div><p class="foot" style="margin-top:12px">Weeks 1 to 5</p>
    <ul class="list" style="margin-top:12px">${[['Goblet squat', '16 kg × 8, now 20 kg × 10'], ['1-arm press', '12 kg × 6, now 16 kg × 5'], ['Dead hang', '28 sec, now 40 sec'], ['2 km row', '9:12, now 8:58']].map(([a, b]) => `<li><div class="row"><span class="g"><span>${a}</span><span class="sub num">${b}</span></span></div></li>`).join('')}</ul>
    <h3 class="sec">What comes first?</h3><ul class="list" role="radiogroup">${Object.entries(FOCI).map(([k, [a, b]]) => radio({ label: a, sub: b, on: K.focus === k, act: `kFocus:${k}` })).join('')}</ul>`,
  bar: () => '<button class="btn main" data-do="kNext">Continue</button>' };
export const weekList = (edit) => `<ul class="list">${K.week.map(([d, a, b], i) => `<li><button class="row" ${edit ? `data-do="kDay:${i}"` : 'disabled'}><span class="g"><span class="${a === 'Rest' ? 'dim' : ''}">${esc(a)}</span><span class="sub">${FULL[d]}${b ? `. ${esc(b)}` : ''}</span></span>${edit ? ic('chev', 'chev') : ''}</button></li>`).join('')}</ul>`;
const second = { title: 'Your week', large: true,
  body: () => `<p class="lede">${FOCI[K.focus][0]}, 12 weeks</p>
    <p class="gh" style="margin-inline:0">Days a week</p>${seg('Days a week', [3, 4, 5, 6], K.days, 'kDays')}<p class="gh" style="margin-inline:0">Minutes a session</p>${seg('Minutes a session', [20, 30, 45, 60], K.min, 'kMin')}
    <h3 class="sec">Proposed week</h3>${K.focus === 'rotate' ? '<p class="foot">Weeks 1 to 4, strength. It changes in weeks 5 and 9.</p>' : ''}${weekList(true)}<button class="btn text" data-do="kAll">Change the smaller exercises</button><p class="foot" style="margin-top:10px">Main lifts stay the same all block so they can progress. Uses your ${S.loc} equipment. Every fourth week is lighter. Tap a day to change it.</p>`,
  bar: () => '<button class="btn main" data-do="kStart">Use this week</button>' };
on({
  newBlock: () => { K.focus = S.year[1].focus; reset(); push(first); }, kFocus: (v) => { K.focus = v; reset(); refresh(); }, kNext: () => push(second), kDays: (v) => { K.days = +v; reset(); refresh(); }, kMin: (v) => { K.min = +v; reset(); refresh(); },
  kAgain: (i) => { K.week[i] = row(K.week[i][0], K.week[i][1], '', S.kit[S.loc], []); refresh(); }, kAll: () => { reset(); refresh(); toast('Main lifts stay, smaller ones changed'); },
  kDay: (i) => menu(FULL[K.week[i][0]], [...(KIND[K.week[i][1]] ? [['Change the smaller exercises', `kAgain:${i}`, '', 'Main lifts stay']] : []), ...[A, B, C, F, I, E, L, ['Rest', '']].map(([a, b]) => [a, `kSet:${i}:${a}:${b}`, '', KIND[a] ? 'Built from your equipment' : b])]), kSet: (i, a, b) => { K.week[i] = row(K.week[i][0], a, b, S.kit[S.loc], []); refresh(); },
  kStart: () => ask('When should it start?', 'Finishing the current block first gives you a full set of retests to compare.', [['After this block, 15 February', 'kGo:13', 'main'], ['This Monday, 4 January', 'kGo:7'], ['Cancel', null]]),
  kGo: (n) => { buildBlock(K.week, +n, K.focus); popToRoot(); showTab('plan'); toast(`Next block starts ${blockStart(+n)}`); },
});
