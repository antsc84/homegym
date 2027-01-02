// Only for trying the prototype: other weeks to look at, since its date does not move. Not part of the app.
import { HISTORY, RETESTS } from './data.js';
import { S, slot } from './state.js';
import { minutes } from './ui.js';
import { weekOf, setNow } from './plan.js';
export const EXAMPLES = [['one', 'One workout skipped', 'Wednesday'], ['many', 'Four workouts skipped', 'Friday'], ['lifts', 'Two strength workouts skipped', 'Saturday'], ['light', 'After a light week', 'Monday, with 2 of 5 done last week']];
const fresh = structuredClone(S); const lifts = structuredClone(HISTORY); const tests = structuredClone(RETESTS); export let example = 'one';
const late = (s) => Object.assign(s, { status: 'skipped', late: true, took: undefined, items: s.items.map(({ got, next, ...x }) => x) });
/** Starts again from the sample data, on the day that shows the example. */
export function setExample(id) {
  const { design, look, text } = S; setNow(6); Object.assign(S, structuredClone(fresh), { design, look, text }); Object.assign(HISTORY, structuredClone(lifts)); RETESTS.splice(0, RETESTS.length, ...structuredClone(tests)); example = id; if (id === 'one') return;
  if (id === 'lifts') {
    for (const d of ['tue', 'thu']) { const s = slot(d); s.items.forEach((x) => { x.got = x.r || x.iv ? 1 : [x.n]; }); Object.assign(s, { status: 'done', late: false, took: minutes(s.items) }); }
    late(slot('wed')); late(slot('fri')); S.balance = [['Strength', 1, 3, '1 of 3 sessions'], ['VO2 max', 1, 1, 'Done'], ['Endurance', 1, 1, 'Done'], ['Mobility', 2, 4, '2 of 4 finishers']]; S.today = S.sel = 'sat'; return;
  }
  for (const d of ['mon', 'tue', 'wed']) if (d !== 'mon' || id === 'many') late(slot(d));
  const none = [['Strength', 0, 3, '0 of 3 sessions'], ['VO2 max', 0, 1, id === 'many' ? 'Tuesday was skipped' : 'Tuesday'], ['Endurance', 0, 1, id === 'many' ? 'Thursday was skipped' : 'Thursday'], ['Mobility', 0, 4, '0 of 4 finishers']]; S.balance = none;
  if (id === 'many') { late(slot('thu')); slot('fri').status = 'today'; S.today = S.sel = 'fri'; return; }
  const thu = slot('thu'); thu.items.forEach((x) => { x.got = x.r ? 1 : [x.n]; }); Object.assign(thu, { status: 'done', took: minutes(thu.items) }); late(slot('fri'));
  const old = S.week; const next = structuredClone(weekOf(7)); // next week, where what was not done waits at the same level
  S.week = next.map((s, i) => { const b = old[i]; const x = { ...s, id: b.id, day: b.day, status: i ? s.status : 'today', items: b.status === 'skipped' ? structuredClone(b.items) : s.items }; delete x.far; return x; });
  S.base = structuredClone(S.week); S.base[0].status = 'upcoming'; S.weeks = { 6: old.map((s, i) => ({ ...s, id: `w6-${s.id}`, far: true, bonus: s.status === 'optional', day: `${s.day} ${s.date} ${i < 4 ? 'December' : 'January'}` })) };
  setNow(7); S.today = S.sel = 'mon';
}
