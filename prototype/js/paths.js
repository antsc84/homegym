// Progression paths: every exercise leads somewhere. More reps, then more weight, then a harder version.
// Also the forecast. The numbers here are design choices for the prototype and need checking before the real app.
import { EX, HISTORY, KB_SIZES, RETESTS } from './data.js';
import { S, have } from './state.js';

/* A stage: { ex, reps: [from, to], step, note | notes, from: share of your heaviest bell to start at, top: heaviest bell only, why }. */
const SLOW = '3 sec down';
export const PATHS = [
  { id: 'squat', name: 'Squat', stages: [
    { ex: 'sussquat', reps: [8, 12] }, { ex: 'goblet', reps: [8, 10] },
    { ex: 'kbsplit', reps: [8, 10], from: 0.6, why: 'One leg does most of the work, so a lighter bell is hard again.' },
    { ex: 'kbrfess', reps: [8, 10], from: 0.5, why: 'With your back foot raised, the front leg takes nearly all of it.' },
    { ex: 'kbrfess', reps: [8, 10], top: 1, note: SLOW }] },
  { id: 'hinge', name: 'Deadlift', stages: [{ ex: 'deadlift', reps: [8, 10] }, { ex: 'slrdl', reps: [6, 8], from: 0.5, why: 'One leg at a time loads your hamstrings and trains balance.' }, { ex: 'slrdl', reps: [6, 8], top: 1, note: SLOW }] },
  { id: 'swing', name: 'Swing', stages: [{ ex: 'swing', reps: [15, 20], step: 5 }, { ex: 'swing1', reps: [10, 15], step: 5, from: 0.6, why: 'One hand makes your grip and side work much harder.' }] },
  { id: 'emom', name: 'Swings every minute', stages: [{ ex: 'emom', reps: [10, 10], notes: ['10 swings', '12 swings', '15 swings'] }] },
  { id: 'press', name: 'Overhead press', stages: [{ ex: 'halfkneel', reps: [6, 8] }, { ex: 'press', reps: [5, 8] }, { ex: 'press', reps: [5, 8], top: 1, note: SLOW }, { ex: 'pikefeet', reps: [5, 10], why: 'Your own body weight is more than your heaviest kettlebell.' }] },
  { id: 'floor', name: 'Chest press', stages: [{ ex: 'floorpress', reps: [8, 10] }, { ex: 'pushfeet', reps: [8, 12], why: 'Raising your feet puts more of your weight on your chest and shoulders.' }, { ex: 'suspush', reps: [5, 12], why: 'The straps move, so your middle has to work as well.' }] },
  { id: 'pushup', name: 'Push-up', stages: [{ ex: 'incline', reps: [8, 12] }, { ex: 'pushup', reps: [8, 12] }, { ex: 'pushfeet', reps: [8, 12], why: 'Raising your feet puts more of your weight on your chest and shoulders.' }, { ex: 'suspush', reps: [5, 12], why: 'The straps move, so your middle has to work as well.' }, { ex: 'suspush', reps: [5, 12], note: SLOW }] },
  { id: 'row', name: 'Row', stages: [{ ex: 'row', reps: [8, 10] }, { ex: 'row', reps: [8, 10], top: 1, note: '2 sec pause at the top' }, { ex: 'susrow1', reps: [5, 8], why: 'One arm holds most of your body weight.' }, { ex: 'susrow1', reps: [5, 8], note: 'Feet further forward' }] },
  { id: 'susrow', name: 'Suspension row', stages: [{ ex: 'susrow', reps: [8, 12] }, { ex: 'susrow', reps: [8, 12], note: 'Feet further forward' }, { ex: 'susrow1', reps: [5, 8], why: 'One arm holds most of your body weight.' }, { ex: 'susrow1', reps: [5, 8], note: 'Feet further forward' }] },
  { id: 'pullup', name: 'Pull-up', stages: [{ ex: 'bandpu', reps: [3, 5], notes: ['Heaviest band', 'Heavy band', 'Medium band', 'Light band', 'Lightest band'] }, { ex: 'pullup', reps: [2, 8], why: 'You no longer need the band.' }, { ex: 'wpullup', reps: [3, 5], why: 'Eight clean pull-ups means you can add weight.' }] },
  { id: 'negs', name: 'Pull-up negatives', stages: [{ ex: 'negs', reps: [3, 5], notes: ['5 sec down', '8 sec down'] }, { ex: 'pullup', reps: [2, 8], why: 'If you can lower for 8 seconds, you are close to pulling up.' }, { ex: 'wpullup', reps: [3, 5], why: 'Eight clean pull-ups means you can add weight.' }] },
  { id: 'scap', name: 'Scap pulls', stages: [{ ex: 'scap', reps: [5, 10] }, { ex: 'scap', reps: [5, 10], note: '2 sec pause at the top' }] },
  { id: 'carry', name: 'Carry', stages: [{ ex: 'carry', reps: [30, 50], step: 10 }, { ex: 'rack', reps: [30, 50], step: 10, from: 0.6, why: 'Holding the bell at your shoulder works your middle and upper back harder.' }] },
  { id: 'cossack', name: 'Cossack squat', stages: [{ ex: 'suscossack', reps: [5, 8] }, { ex: 'cossack', reps: [5, 5], notes: ['Holding support', 'To a box', 'Full depth', 'Full depth, 3 sec down'] }] },
  { id: 'complex', name: 'Kettlebell complex', stages: [{ ex: 'complex', reps: [4, 6] }] },
  { id: 'rollout', name: 'Rollout', stages: [{ ex: 'rollout', reps: [8, 12] }, { ex: 'fallout', reps: [6, 12], why: 'Your arms are straight, so your abs work harder.' }, { ex: 'fallout', reps: [6, 12], note: 'Feet further back' }] },
  { id: 'sideplank', name: 'Side plank', stages: [{ ex: 'sideplank', reps: [20, 45], step: 5 }, { ex: 'sideplank', reps: [15, 45], step: 5, note: 'Top leg raised' }] },
  { id: 'hang', name: 'Dead hang', stages: [{ ex: 'hang', reps: [20, 90], step: 5 }] },
];
const isBell = (id) => EX[id].eq.includes('kb');
export const owned = () => KB_SIZES.filter((k) => S.bells[k]);
/** What an exercise does when no path is written for it: its own steps, slower lowering without weights, then its harder version. */
function own(id) {
  const e = EX[id]; const n = e.n; const st = { sec: 5, m: 10, min: 2 }[e.unit] || 1;
  const reps = e.load ? (e.load === 2.5 && n <= 8 ? [5, 8] : [Math.min(8, n), 12]) : e.unit === 'min' ? [n, n + 24] : e.unit === 'sec' ? [n, n + 30] : [n, n + (n >= 10 ? 5 : 4)];
  const l = [{ ex: id, reps, step: st }]; if (!e.load && !isBell(id) && e.unit === 'reps') l.push({ ex: id, reps, step: st, note: SLOW }); return l;
}
/** The path an exercise belongs to. */
export function pathOf(id, seen = []) {
  const p = PATHS.find((x) => x.stages.some((s) => s.ex === id)); if (p) return p;
  const e = EX[id]; const more = e.harder && !seen.includes(e.harder) ? pathOf(e.harder, [...seen, id]) : null; const from = more ? more.stages.findIndex((s) => s.ex === e.harder) : 0;
  return { id, name: e.name, stages: [...own(id), ...(more ? more.stages.slice(from) : [])] };
}
/** The weights a stage can use. */
function loads(s) {
  const e = EX[s.ex];
  if (e.load) { const a = S.level[s.ex]?.kg ?? e.kg; const lo = Math.min(a, e.kg); return Array.from({ length: 60 }, (_, i) => lo + i * e.load); }
  if (!isBell(s.ex)) return [undefined];
  const own1 = owned(); if (!own1.length) return [e.kg]; const max = own1[own1.length - 1]; if (s.top) return [max];
  const at = s.from ? own1.filter((k) => k <= max * s.from).pop() ?? own1[0] : own1[0]; return own1.filter((k) => k >= at);
}
/** Every step on a path, easiest first, using only what you own here. */
export function ladder(id, kit = S.kit[S.loc]) {
  return pathOf(id).stages.flatMap((s, i) => (s.ex !== id && !have(s.ex, kit) ? [] : loads(s).flatMap((kg) => (s.notes || [s.note]).flatMap((note) => {
    const out = []; for (let n = s.reps[0]; n <= s.reps[1]; n += s.step || 1) out.push({ ex: s.ex, kg, note, n, sets: EX[s.ex].sets, stage: i, why: s.why }); return out;
  }))));
}
/** Where an item sits on its ladder: the exact step, or the nearest one below. */
export function place(it, lad) {
  const e = EX[it.ex]; const n = it.n ?? e.n; const kg = 'kg' in it ? it.kg : e.kg; const mine = lad.map((s, i) => [s, i]).filter(([s]) => s.ex === it.ex); if (!mine.length) return -1;
  const near = mine.filter(([s]) => (s.note || '') === (it.note || '')); const l = near.length ? near : mine.filter(([s]) => s.note === mine[0][0].note);
  const w = kg == null ? l : l.filter(([s]) => s.kg <= kg); const k = w.length ? w[w.length - 1][0].kg : l[0][0].kg; const same = l.filter(([s]) => s.kg === k);
  return (same.filter(([s]) => s.n <= n).pop() || same[0])[1];
}
/** The next step: { step, kind } where kind is reps, weight, harder, new (another exercise) or end. */
export function nextOf(it) {
  const lad = ladder(it.ex); const i = place(it, lad); const a = lad[i]; const b = lad[i + 1];
  if (i < 0 || !b) return { kind: 'end' };
  return { step: b, from: a, kind: b.ex !== a.ex ? 'new' : (b.note || '') !== (a.note || '') ? 'harder' : b.kg !== a.kg ? 'weight' : 'reps' };
}
export const bellAfter = (k) => KB_SIZES.find((x) => x > k && x % 4 === 0);
const U = { reps: 'reps', sec: 'sec', m: 'm', min: 'min', rounds: 'rounds' };
export const stepText = (s) => [s.kg ? `${s.kg} kg` : '', s.note, s.ex === 'emom' ? '' : `${s.n} ${U[EX[s.ex].unit]}`].filter(Boolean).join(', ');
/** One line for the end of an exercise. */
export function nextText(it) {
  const r = nextOf(it);
  if (it.ex === 'row2k') return 'beat this time';
  if (r.kind === 'new') return `ready for ${EX[r.step.ex].name}`;
  if (r.kind === 'end') { const top = owned().pop(); return isBell(it.ex) && top ? `hold here. A ${bellAfter(top) || 'heavier'} kg kettlebell is the next step` : 'hold here, or swap to something new'; }
  return stepText(r.step);
}
/** Moves an item along its ladder, stopping before a new exercise: that is always your choice. */
export function shift(it, k) {
  if (!it.ex || it.iv) return it; const lad = ladder(it.ex); const i = place(it, lad); if (i < 0) return it;
  let j = i; for (let d = Math.abs(k); d > 0; d -= 1) { const n = lad[j + Math.sign(k)]; if (!n || n.ex !== it.ex) break; j += Math.sign(k); }
  const s = lad[j]; const { ex, kg, note, n } = s; return { ...it, ex, n, ...(kg == null ? {} : { kg }), note: note ?? (lad.some((x) => x.ex === ex && x.note === it.note) ? undefined : it.note) };
}
/** Where you would start an exercise: your saved level, or the first step of its stage. */
export function startAt(id) {
  const e = EX[id]; const l = S.level[id]; if (l) return { ex: id, sets: e.sets, ...l };
  const mine = ladder(id).filter((x) => x.ex === id); const s = mine.find((x) => x.kg === mine.filter((y) => y.kg <= e.kg).pop()?.kg) || mine[0]; const load = isBell(id) || !e.load; return { ex: id, sets: e.sets, n: load && s ? s.n : e.n, kg: isBell(id) ? s?.kg ?? e.kg : e.kg, ...(s?.note ? { note: s.note } : {}) };
}

/* ---------- what to do next ---------- */
/** Two kinds: ready for a new exercise, or stuck after three misses. */
export function tips() {
  const out = []; const seen = new Set();
  for (const [ex, l] of Object.entries(S.level)) {
    if (S.hush.has(ex) || seen.has(ex)) continue; seen.add(ex);
    if ((S.miss[ex] || 0) >= 3) out.push({ kind: 'stuck', ex, l });
    else if (l.hit) { const r = nextOf({ ex, ...l }); if (r.kind === 'new' && !S.always[ex]) out.push({ kind: 'new', ex, to: r.step }); else if (r.kind === 'end' && isBell(ex) && EX[ex].main) out.push({ kind: 'end', ex, l }); }
  }
  return out;
}

/* ---------- forecast ---------- */
const est = (kg, n) => kg * (1 + n / 30); // a common way to compare sets of different reps
const TAU = 26; const grow = (w) => TAU * (1 - Math.exp(-w / TAU)); // progress slows: the pace halves about every 18 weeks
const CARE = { low: 0.3, mid: 0.5, high: 0.8 }; // most people do not keep their early pace
/** Kettlebells you own, then the ones you could buy above them. */
const sizes = () => { const o = owned(); const top = o[o.length - 1] || 0; return [...o, ...[...KB_SIZES, 36, 40, 44, 48].filter((k) => k > top && k % 4 === 0)]; };
export const AHEAD = [[13, '3 months'], [26, '6 months'], [52, '12 months']];
function asSet(id, v) {
  const [lo, hi] = pathOf(id).stages.find((s) => s.ex === id).reps; const max = v / (1 + lo / 30); const e = EX[id];
  const kg = e.load ? Math.floor(max / e.load) * e.load : sizes().filter((k) => k <= max).pop() ?? sizes()[0]; return { kg, n: Math.max(lo, Math.min(hi, Math.floor((v / kg - 1) * 30 + 0.01))) };
}
/** Weight and reps in 3, 6 and 12 months if you carry on as you are, and where the same effort takes you with the equipment you own. Null without four weeks of results. */
export function forecast(id) {
  const h = HISTORY[id]; if (!h || S.teen) return null; const wk = (x) => +x[0].match(/\d+/)[0]; const a = h[0]; const b = h[h.length - 1]; const weeks = wk(b) - wk(a); if (weeks < 4) return null;
  const now = est(b[1], b[2]); const rate = Math.max(0, now - est(a[1], a[2])) / weeks; const at = (w, c) => asSet(id, now + rate * c * grow(w));
  const lad = ladder(id); const p = (x) => place({ ex: id, kg: x[1], n: x[2] }, lad); const pace = Math.max(0, p(b) - p(a)) / weeks; const top = owned().pop();
  return { now: { kg: b[1], n: b[2] }, weeks: weeks + 1, rows: AHEAD.map(([w, label]) => {
    const mid = at(w, CARE.mid); const step = lad[Math.min(lad.length - 1, p(b) + Math.round(pace * CARE.mid * grow(w)))];
    return { w, label, ...mid, low: at(w, CARE.low).kg, high: at(w, CARE.high).kg, needs: isBell(id) && mid.kg > top, own: isBell(id) ? step : null };
  }) };
}
/** The same idea for a retest: seconds held, or seconds to finish. */
export const foretest = (id) => { const t = RETESTS.find((x) => x[1] === id); return t && !S.teen ? AHEAD.map(([w, label]) => ({ label, v: Math.round(t[3] + ((t[3] - t[2]) / t[4]) * CARE.mid * grow(w)) })) : null; };

/* ---------- levels at the start, from the sample week ---------- */
for (const s of S.week) for (const it of s.items) if (it.ex && !it.iv && EX[it.ex].pattern !== 'Cardio') {
  const hit = it.got && it.got.length >= it.sets && it.got.every((v) => v >= it.n); const l = { n: it.n, sets: it.sets, ...(it.kg ? { kg: it.kg } : {}), ...(it.note ? { note: it.note } : {}) };
  if (hit) { const r = nextOf(it); S.level[it.ex] = ['new', 'end'].includes(r.kind) ? { ...l, hit: true } : { sets: it.sets, n: r.step.n, ...(r.step.kg ? { kg: r.step.kg } : {}), ...(r.step.note ? { note: r.step.note } : {}) }; } else S.level[it.ex] = l;
}
