// Doing a skipped workout on another day. The day you skipped stays skipped. The workout takes the place of whatever was on the new day,
// and you choose whether that one moves or is left out this week.
import { S, slot, loose } from './state.js';
import { on, run, refresh, onToday, showTab, popToRoot, sheet, closeSheet, ask, toast, esc, link, nameOf, typeOf, minutes } from './ui.js';

const same = (d) => (d === S.today ? 'today' : `on ${slot(d).day}`);
const free = (s) => ['rest', 'skipped'].includes(s.status);
/** Days a workout can still go on, from today. */
export const daysLeft = () => S.week.slice(S.week.findIndex((x) => x.id === S.today)).filter((d) => d.status !== 'done' && S.active !== d.id);
/** What a day looks like to someone choosing one. */
export const dayNote = (d, extra = 0) => (d.status === 'rest' ? 'Rest day, free' : d.status === 'skipped' ? 'Free, its workout was skipped' : d.status === 'optional' ? `${nameOf(d)}, optional` : `Also has ${nameOf(d)}, about ${minutes(d.items) + extra} min in all`);

/* One make-up can be undone until it is done. */
let back = null;
const keep = (s, as) => Object.assign(s, as);
const body = (s) => ({ name: s.name, focus: s.focus, kind: s.kind, items: structuredClone(s.items), full: s.full && structuredClone(s.full), min: s.min });
function spare(s, day, as) { const x = { ...body(s), id: `mv${S.loose.length}-${s.id}`, at: day, dow: slot(day).dow, day: slot(day).day, status: day === S.today ? 'today' : 'upcoming', ...as }; S.loose.push(x); back.added.push(x); return x; }
function fill(day, s, as) { const d = slot(day); back.days.push([day, { ...d }]); return keep(d, { ...body(s), status: day === S.today ? 'today' : 'upcoming', moved: null, from: null, makes: null, was: null, edited: true, ...as }); }
/** Puts a workout on a day. A free day takes it as its own. Otherwise it is a second one that day. */
function put(s, day, as) {
  const d = slot(day); if (S.active === day || !(free(d) || d.status === 'optional')) return spare(s, day, as);
  const old = d.status === 'optional' ? { ...d, ...body(d) } : null; const x = fill(day, s, as); if (old) spare(old, day, { status: 'optional' }); return x;
}
/** from: the skipped day. to: the day to do it. other: where the workout already on that day goes, or '' to leave it out. */
function apply(from, to, other) {
  const m = slot(from); const d = slot(to); back = { from, to, days: [], added: [], name: nameOf(d), busy: other !== undefined };
  if (other === undefined) m.made = put(m, to, { makes: m.day });
  else { const old = { ...d, ...body(d) }; m.made = fill(to, m, { makes: m.day }); if (other) put(old, other, { from: old.day }); }
  closeSheet(); if (onToday()) refresh(); else popToRoot(); run(`pickDay:${to}`);
  toast(other ? `${typeOf(m)} is ${same(to)}. ${back.name} is ${same(other)}.` : `${typeOf(m)} is ${same(to)}.`);
}
/** Sets several days at once: { day: session id, or null for nothing }. The skipped ones left over stay skipped. */
export function rearrange(plan, late) {
  const was = Object.fromEntries(Object.values(plan).filter(Boolean).map((id) => [id, { ...slot(id), ...body(slot(id)) }])); const used = Object.values(plan);
  back = { all: true, to: S.today, days: [], added: [] }; for (const id of late) back.days.push([id, { ...slot(id) }]);
  for (const [day, id] of Object.entries(plan)) {
    const d = slot(day); if (id === day || (!id && ['rest', 'optional', 'skipped'].includes(d.status))) continue;
    if (!id) { back.days.push([day, { ...d }]); if (used.includes(day)) keep(d, { name: 'Rest day', focus: null, kind: 'Rest', status: 'rest', items: [], full: null }); else keep(d, { was: d.status, status: 'skipped' }); continue; }
    const s = was[id]; const old = d.status === 'optional' ? { ...d, ...body(d) } : null; const x = fill(day, s, s.late ? { makes: s.day } : { from: s.day }); if (s.late) slot(id).made = x; if (old) spare(old, day, { status: 'optional' });
  }
  for (const id of late) if (!slot(id).made) slot(id).quiet = true;
}
export const undoAll = () => !!back?.all;
export const canUndo = (s) => back && (back.all ? back.days.some(([id]) => slot(id) === s) : s === (back.from ? slot(back.from).made : back.put)) && ![...back.added, ...back.days.map(([id]) => slot(id))].some((x) => x.status === 'done' || S.active === x.id);
export const undoNote = () => (back.all ? 'Your week goes back to how it was' : !back.from ? (back.busy ? `${back.name} goes back to ${slot(back.to).day}` : 'It comes off this day') : back.busy ? `${back.name} goes back to ${slot(back.to).day}` : `${slot(back.from).day} stays skipped`);

/** Puts a workout from the library, or one of yours, on a day this week. over: it takes the place of what is there. */
export function addTo(w, day, over) {
  const d = slot(day); back = { from: null, to: day, days: [], added: [], name: nameOf(d), busy: over || d.status === 'optional' }; const as = { from: null, makes: null };
  back.put = over ? fill(day, w, as) : put(w, day, as); back.put.put = true; popToRoot(); showTab('today'); run(`pickDay:${day}`); toast(`${nameOf(back.put)} is ${same(day)}.`);
}

on({
  /* a skipped workout, on today unless another day is given */
  makeUp(from, day) { const to = typeof day === 'string' ? day : S.today;
    const m = slot(from); const d = slot(to); closeSheet();
    if (S.active === to || free(d) || ['done', 'optional'].includes(d.status)) { apply(from, to); return; }
const l = daysLeft().filter((x) => x.id !== to); const best = l.find(free) || l.find((x) => x.status === 'optional');
    ask(`Do ${typeOf(m)} ${same(to)}?`, `It takes the place of ${nameOf(d)}. What should happen to that one?`, [...(best ? [[`Move it to ${best.day}`, `makeDo:${from}:${to}:${best.id}`, 'main']] : []), ['Choose another day', `makeMove:${from}:${to}`, best ? '' : 'main'], ['Leave it out this week', `makeDo:${from}:${to}:`], ['Cancel', null]]);
  },
  makeMove(from, to) {
    const d = slot(to); const days = daysLeft().filter((x) => x.id !== to);
    sheet({ title: 'Move it to', body: () => `<p class="gh first">${esc(nameOf(d))}</p><ul class="list">${days.map((x) => link({ label: x.day, sub: dayNote(x, x.status === 'rest' ? 0 : minutes(d.items)), act: `makeDo:${from}:${to}:${x.id}` })).join('')}</ul><p class="gf">${esc(typeOf(slot(from)))} goes ${same(to)} once you pick a day.</p>` });
  },
  makeDo: (from, to, other) => apply(from, to, other || ''),
  undoMake() {
    const { from, to, days, added } = back; for (const [id, was] of days.reverse()) { const d = slot(id); for (const k of Object.keys(d)) delete d[k]; Object.assign(d, was); }
    S.loose = loose().filter((x) => !added.includes(x)); if (from) delete slot(from).made; back = null; if (onToday()) refresh(); else popToRoot(); run(`pickDay:${to}`); toast('Back as it was');
  },
});
