// Chooses exercises from whatever equipment is ticked. Simple on purpose: the real plan engine comes later.
import { EX } from './data.js';
import { S, have } from './state.js';

const SKIP = ['emom', 'complex', 'hang', 'scap', 'negs']; // these belong to the 12-week program
let recent = [];
const tools = (e, kit) => e.eq.map((q) => q.split('|').find((x) => kit.includes(x))).filter((x) => x && !['plates', 'bench', 'abench', 'rack'].includes(x));
/** Weights and machines first when you own them, bodyweight versions only to fill gaps. */
const HEAVY = ['bb', 'trap', 'cable', 'db', 'adb', 'landmine', 'kb', 'ez', 'sandbag', 'sled'];

/**
 * slots: list of { p: pattern, sub, acc, main }. Returns one exercise id per slot that can be filled.
 * Spreads the work over different equipment, and leaves out what it chose last time when there is another option.
 */
export function choose(slots, kit, { taken = [], easy = false } = {}) {
  const out = []; const used = {};
  for (const s of slots) {
    const list = Object.values(EX).filter((e) => e.pattern === s.p && (!s.sub || s.sub.includes(e.sub)) && !!e.acc === !!s.acc && !SKIP.includes(e.id) && !S.never.has(e.id)
      && !out.includes(e.id) && !taken.includes(e.id) && have(e.id, kit) && !(easy && e.level === 'Advanced'));
    if (!list.length) continue;
    const score = (e) => { const t = tools(e, kit); return Math.random() * 2 + (s.main && e.main ? 2 : 0) + (t.some((x) => HEAVY.includes(x)) ? 2 : t.length ? 1 : 0) - t.reduce((a, x) => a + (used[x] || 0), 0) * 1.5 - (recent.includes(e.id) ? 4 * (1 - recent.indexOf(e.id) / 14) : 0) - (e.level === 'Advanced' ? 1.5 : 0); };
    const best = list.map((e) => [score(e), e]).sort((a, b) => b[0] - a[0])[0][1];
    out.push(best.id); tools(best, kit).forEach((x) => { used[x] = (used[x] || 0) + 1; });
  }
  return out;
}
export const remember = (ids) => { recent = [...ids, ...recent].slice(0, 14); };

const H = ['Horizontal']; const O = ['Overhead']; const R = ['Row']; const V = ['Vertical'];
/** Movement slots for each kind of strength day. */
export const DAYS = {
  whole: [{ p: 'Squat', main: 1 }, { p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Hinge', main: 1 }, { p: 'Push', sub: ['Shoulders', 'Arms', 'Chest'], acc: 1 }, { p: 'Pull', sub: ['Arms', 'Upper back'], acc: 1 }, { p: 'Core' }, { p: 'Carry' }],
  a: [{ p: 'Squat', main: 1 }, { p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Pull', sub: ['Arms'], acc: 1 }, { p: 'Core' }],
  b: [{ p: 'Hinge', main: 1 }, { p: 'Push', sub: O, main: 1 }, { p: 'Pull', sub: V, main: 1 }, { p: 'Push', sub: ['Arms', 'Shoulders'], acc: 1 }, { p: 'Carry' }],
  c: [{ p: 'Squat', sub: ['One leg', 'Side to side'] }, { p: 'Hinge', main: 1 }, { p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: ['Upper back'], acc: 1 }, { p: 'Core' }],
  d: [{ p: 'Push', sub: O, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Push', sub: ['Shoulders', 'Chest', 'Arms'], acc: 1 }, { p: 'Pull', sub: ['Arms'], acc: 1 }, { p: 'Carry' }],
};
DAYS.lower = [{ p: 'Squat', main: 1 }, { p: 'Hinge', main: 1 }, { p: 'Squat', sub: ['One leg', 'Side to side'] }, { p: 'Hinge' }, { p: 'Core' }, { p: 'Carry' }, { p: 'Core' }];
DAYS.upper = [{ p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Push', sub: O, main: 1 }, { p: 'Pull', sub: V, main: 1 }, { p: 'Push', sub: ['Shoulders', 'Chest', 'Arms'], acc: 1 }, { p: 'Pull', sub: ['Arms', 'Upper back'], acc: 1 }, { p: 'Push', sub: ['Arms'], acc: 1 }, { p: 'Core' }];
/** Short upper body days: one push and pull pair, then two smaller lifts, so arms and shoulders are not always cut. */
export const shortUpper = () => { const [h, r, o, v, ...acc] = DAYS.upper; return [...(Math.random() < 0.5 ? [h, r] : [o, v]), ...acc]; };
export const cardio = (sub, kit) => { const l = Object.values(EX).filter((e) => e.pattern === 'Cardio' && e.sub === sub && e.eq.length && have(e.id, kit) && !S.never.has(e.id)); const f = l.filter((e) => !recent.includes(e.id)); const p = f.length ? f : l; return p[Math.floor(Math.random() * p.length)]?.id; };
