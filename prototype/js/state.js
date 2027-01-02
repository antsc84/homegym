// Everything the prototype remembers, in memory only. Reloading starts again.
import { WEEK, TODAY, EX, LOCATIONS, BELLS, BALANCE, KB_SIZES } from './data.js';
export const S = {
  week: structuredClone(WEEK), /* the plan without one-off changes, for later weeks */ base: structuredClone(WEEK), sel: TODAY, today: TODAY,
  loc: 'Home', kit: structuredClone(LOCATIONS), bells: { ...BELLS },
  never: new Set(), always: {}, /* workouts and plans you made */ saved: [], plans: [], /* a workout you are looking at, not on any day */ view: null, extra: [], /* a second workout on a day, moved there */ loose: [], made: null, level: {}, miss: { press: 3 }, hush: new Set(), weeks: {}, next: null, /* changes to the plan you are on: its days as rows, and the same as sessions, from next week */ rows: null, later: null, nextFrom: 13, paused: false, /* weeks that do the one before again, and the week whose offer was answered */ again: [], asked: 0, sound: true, auto: true, backup: 12, teen: false, active: null, balance: structuredClone(BALANCE), look: 'auto', design: 'mix', open: new Set(), text: 'auto',
};
/** Any session by id: this week, another week, one you made, or one you did as an extra. */
export const loose = (day) => (day ? S.loose.filter((s) => s.at === day) : S.loose);
/** This week's sessions in order, second ones after the day's own. */
export const thisWeek = () => S.week.flatMap((s) => [s, ...loose(s.id)]);
export const slot = (id) => S.week.find((s) => s.id === id) || S.loose.find((s) => s.id === id) || S.extra.find((s) => s.id === id) || (id === 'made' ? S.made : id === 'lib' ? S.view : null) || Object.values(S.weeks).flat().find((s) => s.id === id);
export const have = (id, kit = S.kit[S.loc]) => EX[id].eq.every((e) => e.split('|').some((x) => kit.includes(x)));
/** Swap options: the closest movement first, then the same pattern. Only what the equipment allows. */
export function options(id, inSession = []) {
  const e = EX[id];
  const all = Object.values(EX).filter((x) => x.pattern === e.pattern && x.id !== id && !inSession.includes(x.id) && !S.never.has(x.id));
  const ok = all.filter((x) => have(x.id));
  return { near: ok.filter((x) => x.sub === e.sub), far: ok.filter((x) => x.sub !== e.sub), hidden: all.length - ok.length };
}
/** The next weight up or down for an exercise, or null at the end. Kettlebells use the ones you own. */
export function stepKg(id, kg, d) {
  const e = EX[id]; if (!e.load) { const own = KB_SIZES.filter((k) => S.bells[k]); return (d > 0 ? own.find((k) => k > kg) : own.filter((k) => k < kg).pop()) ?? null; }
  return kg + d * e.load > 0 ? kg + d * e.load : null;
}
