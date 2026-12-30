// Everything the prototype remembers, in memory only. Reloading starts again.
import { WEEK, TODAY, EX, LOCATIONS, BELLS, BALANCE } from './data.js';
export const S = {
  week: structuredClone(WEEK), sel: TODAY, today: TODAY,
  loc: 'Home', kit: structuredClone(LOCATIONS), bells: { ...BELLS },
  never: new Set(), always: {}, saved: [], teen: false, active: null, balance: structuredClone(BALANCE), look: 'auto', text: 'auto',
};
export const slot = (id) => S.week.find((s) => s.id === id);
export const have = (id, kit = S.kit[S.loc]) => EX[id].eq.every((e) => kit.includes(e));
/** Swap options: the closest movement first, then the same pattern. Only what the equipment allows. */
export function options(id, inSession = []) {
  const e = EX[id];
  const all = Object.values(EX).filter((x) => x.pattern === e.pattern && x.id !== id && !inSession.includes(x.id) && !S.never.has(x.id));
  const ok = all.filter((x) => have(x.id));
  return { near: ok.filter((x) => x.sub === e.sub), far: ok.filter((x) => x.sub !== e.sub), hidden: all.length - ok.length };
}
