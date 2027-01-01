// Chooses exercises from whatever equipment is ticked. Progress comes before variety: main lifts stay, smaller ones change.
import { EX } from './data.js';
import { S, have } from './state.js';

const SKIP = ['emom', 'complex', 'hang', 'scap', 'negs']; // these belong to the 12-week program
let recent = [];
const tools = (e, kit) => e.eq.map((q) => q.split('|').find((x) => kit.includes(x))).filter((x) => x && !['plates', 'bench', 'abench', 'rack'].includes(x));
/** How far each kind of equipment lets you progress. Main lifts use the one with the most room. */
const ROOM = { bb: 5, trap: 5, cable: 4, db: 4, adb: 4, landmine: 4, ez: 4, kb: 3, sandbag: 2, sled: 2, sus: 2, rings: 2, dip: 2, bar: 2, vest: 2, parallettes: 2, band: 1.5, mini: 1 };
const ok = (e, s, kit, easy) => e.pattern === s.p && (!s.sub || s.sub.includes(e.sub)) && !SKIP.includes(e.id) && !S.never.has(e.id) && have(e.id, kit) && !(easy && e.level === 'Advanced');
const planned = () => new Set(S.week.flatMap((d) => d.items.map((x) => x.ex)));

/** The main lift for a movement. The same answer every time, so it can progress: what you already train, unless better equipment turns up. */
export function lead(s, kit, { easy = false, not = [] } = {}) {
  const now = planned(); const room = (e) => Math.max(1, ...tools(e, kit).map((x) => ROOM[x] || 0));
  const score = (e) => room(e) + (now.has(e.id) || Object.values(S.always).includes(e.id) ? 1.5 : 0) + (S.level[e.id] ? 0.2 : 0) - (e.level === 'Advanced' ? 1.5 : 0) - (easy && e.level !== 'Beginner' ? 1 : 0);
  const l = Object.values(EX).filter((e) => e.main && ok(e, s, kit, easy) && !not.includes(e.id) && !S.always[e.id]);
  return l.map((e) => [score(e), e]).sort((a, b) => b[0] - a[0])[0]?.[1].id;
}
/**
 * slots: list of { p: pattern, sub, acc, main }. Returns one exercise id per slot that can be filled.
 * Main lifts stay the same. Smaller exercises change, and spread the work over different equipment.
 */
export function choose(slots, kit, { taken = [], easy = false } = {}) {
  const out = []; const used = {};
  for (const s of slots) {
    let id = s.main ? lead(s, kit, { easy, not: out }) : null;
    if (!id) {
      const list = Object.values(EX).filter((e) => ok(e, s, kit, easy) && !!e.acc === !!s.acc && !out.includes(e.id) && !taken.includes(e.id));
      const score = (e) => { const t = tools(e, kit); return Math.random() * 2 + Math.max(0, ...t.map((x) => ROOM[x] || 0)) / 2.5 - t.reduce((a, x) => a + (used[x] || 0), 0) - (recent.includes(e.id) ? 4 * (1 - recent.indexOf(e.id) / 14) : 0) - (e.level === 'Advanced' ? 1.5 : 0) + (e.unit === 'reps' || e.acc || ['Core', 'Carry'].includes(s.p) ? 0 : -2); };
      id = list.map((e) => [score(e), e]).sort((a, b) => b[0] - a[0])[0]?.[1].id;
    }
    if (!id) continue;
    out.push(id); tools(EX[id], kit).forEach((x) => { used[x] = (used[x] || 0) + 1; });
  }
  return out;
}
export const remember = (ids) => { recent = [...ids.filter((id) => !EX[id].main), ...recent].slice(0, 14); };

const H = ['Horizontal']; const O = ['Overhead']; const R = ['Row']; const V = ['Vertical'];
/** Movement slots for each kind of strength day. */
export const DAYS = {
  whole: [{ p: 'Squat', main: 1 }, { p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Hinge', main: 1 }, { p: 'Push', sub: ['Shoulders', 'Arms', 'Chest'], acc: 1 }, { p: 'Pull', sub: ['Arms', 'Upper back'], acc: 1 }, { p: 'Core' }, { p: 'Carry' }],
  /* the second whole body day of a week: the same patterns, led by the other ones */
  whole2: [{ p: 'Hinge', main: 1 }, { p: 'Push', sub: O, main: 1 }, { p: 'Pull', sub: V, main: 1 }, { p: 'Squat', sub: ['One leg', 'Side to side'], main: 1 }, { p: 'Pull', sub: ['Arms', 'Upper back'], acc: 1 }, { p: 'Push', sub: ['Shoulders', 'Arms', 'Chest'], acc: 1 }, { p: 'Carry' }, { p: 'Core' }],
  a: [{ p: 'Squat', main: 1 }, { p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Pull', sub: ['Arms'], acc: 1 }, { p: 'Core' }],
  b: [{ p: 'Hinge', main: 1 }, { p: 'Pull', sub: V, main: 1 }, { p: 'Push', sub: O, main: 1 }, { p: 'Push', sub: ['Arms', 'Shoulders'], acc: 1 }, { p: 'Carry' }],
  c: [{ p: 'Squat', sub: ['One leg', 'Side to side'], main: 1 }, { p: 'Hinge', main: 1 }, { p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: ['Upper back'], acc: 1 }, { p: 'Core' }],
  d: [{ p: 'Push', sub: O, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Push', sub: ['Shoulders', 'Chest', 'Arms'], acc: 1 }, { p: 'Pull', sub: ['Arms'], acc: 1 }, { p: 'Carry' }],
};
DAYS.lower = [{ p: 'Squat', main: 1 }, { p: 'Hinge', main: 1 }, { p: 'Squat', sub: ['One leg', 'Side to side'], main: 1 }, { p: 'Hinge' }, { p: 'Core' }, { p: 'Carry' }, { p: 'Core' }];
DAYS.upper = [{ p: 'Push', sub: H, main: 1 }, { p: 'Pull', sub: R, main: 1 }, { p: 'Push', sub: O, main: 1 }, { p: 'Pull', sub: V, main: 1 }, { p: 'Push', sub: ['Shoulders', 'Chest', 'Arms'], acc: 1 }, { p: 'Pull', sub: ['Arms', 'Upper back'], acc: 1 }, { p: 'Push', sub: ['Arms'], acc: 1 }, { p: 'Core' }];
/** Short upper body days: one push and pull pair, then two smaller lifts, so arms and shoulders are not always cut. */
export const shortUpper = () => { const [h, r, o, v, ...acc] = DAYS.upper; return [...(Math.random() < 0.5 ? [h, r] : [o, v]), ...acc]; };
export const cardio = (sub, kit) => { const l = Object.values(EX).filter((e) => e.pattern === 'Cardio' && e.sub === sub && e.eq.length && have(e.id, kit) && !S.never.has(e.id)); const f = l.filter((e) => !recent.includes(e.id)); const p = f.length ? f : l; return p[Math.floor(Math.random() * p.length)]?.id; };
