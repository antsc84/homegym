// Several workouts skipped in a week: one suggestion for the days that are left, which you can change before you use it.
import { S, slot, loose, thisWeek } from './state.js';
import { on, run, refresh, onToday, popToRoot, showTab, sheet, closeSheet, toast, esc, link, radio, nameOf, typeOf, minutes, plural } from './ui.js';
import { daysLeft, rearrange } from './makeup.js';

const KINDS = ['Strength', 'VO2 max', 'Endurance']; const WORTH = { Strength: 10, 'VO2 max': 9, Endurance: 8 };
const at = (id) => S.week.findIndex((x) => x.id === id);
const planned = (d) => ['today', 'upcoming'].includes(d.status);
/** Two days in a row: nothing, hard, or harder. Endurance and mobility are easy. */
const clash = (a, b) => { const k = [a, b].map((s) => s?.kind); if (k.some((x) => !['Strength', 'VO2 max'].includes(x))) return 0; return k[0] !== k[1] ? 1 : k[0] === 'Strength' ? 2 : 3; };

let C = null;
/** What can still move, and where. Days you have already rearranged are left alone. */
function open() {
  const late = S.week.filter((x) => x.late && !x.quiet && !x.made); const busy = (d) => d.moved || d.makes || d.from || d.put || S.week.some((x) => x.moved === d.id) || loose(d.id).some((x) => x.status !== 'optional');
  const days = daysLeft().filter((d) => !busy(d)); const sure = [...thisWeek().filter((x) => x.status === 'done' || (planned(x) && !days.includes(x))), ...S.extra].map((x) => x.kind);
  return { late, days, sure, pool: [...days.filter(planned), ...late] };
}
function worth(plan, { days, sure }) {
  let v = 0; const on5 = (i) => { const d = S.week[i]; return d && (d.id in plan ? slot(plan[d.id] || '') : d.status === 'done' || planned(d) ? d : null); };
  const list = days.map((d) => plan[d.id] && slot(plan[d.id])); const has = new Set([...sure, ...list.filter((s) => s && !s.late).map((s) => s.kind)]); const lifts = [...sure, ...list.map((s) => s?.kind)].filter((k) => k === 'Strength').length; for (const k of has) v += WORTH[k] || 0;
  const alone = (i) => clash(on5(i - 1), on5(i)) < 2 && clash(on5(i), i === 6 ? S.base[0] : on5(i + 1)) < 2; // no strength the day before or after
  days.forEach((d, n) => {
    const s = list[n]; if (!s) return; const fresh = WORTH[s.kind] && !has.has(s.kind); has.add(s.kind); const second = s.kind === 'Strength' && lifts === 2 && alone(at(d.id));
    v += (fresh ? WORTH[s.kind] : 0) + (s.late ? (fresh ? 0 : second ? 4 : -3) - 0.05 * n - 0.01 * at(s.id) - (s.focus && s.focus === S.base[0].focus ? 0.1 : 0) : 5) - (s.late || s.id === d.id ? 0 : 2.5) - ({ rest: 1, optional: 0.5 }[d.status] || 0);
  });
  for (let i = at(days[0].id); i <= 7; i += 1) v -= i === 7 ? clash(on5(6), S.base[0]) / 2 : clash(on5(i - 1), on5(i));
  return v;
}
/** Tries every way to place them: one each of strength, intervals and endurance first, then what was planned, then a second strength workout if that leaves a day between it and the next one. It moves as little as it can. */
function suggest(c) {
  let best = null; let top = -Infinity; const plan = {};
  const go = (i) => { if (i === c.days.length) { const v = worth(plan, c); if (v > top) { top = v; best = { ...plan }; } return; } const id = c.days[i].id; for (const s of [null, ...c.pool]) { if (s && Object.values(plan).includes(s.id)) continue; plan[id] = s ? s.id : null; go(i + 1); delete plan[id]; } };
  go(0); return best;
}
/** True when the days on screen differ from the week as it stands. */
const moves = () => Object.entries(C.plan).some(([d, id]) => (id ? id !== d : planned(slot(d))));
const names = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
function why() {
  const list = C.days.map((d) => C.plan[d.id] && slot(C.plan[d.id])); const kinds = new Set([...C.sure, ...list.filter(Boolean).map((s) => s.kind)]); const got = KINDS.filter((k) => kinds.has(k)).map((k) => typeOf({ kind: k }).toLowerCase()); const hard = list.filter((s) => s && clash(s, { kind: 'Strength' })).length;
  const lifts = [...C.sure, ...list.filter(Boolean).map((s) => s.kind)].filter((k) => k === 'Strength').length; const more = lifts === 2 && list.some((s) => s?.late && s.kind === 'Strength') ? ' There is room for a second strength workout.' : '';
  const apart = hard > 1 && !list.some((s, i) => i && clash(list[i - 1], s)); const t = names(got) || ''; if (got.length === 3 && !moves()) return 'This week already covers strength, intervals and endurance, so nothing needs to move.';
  return `${got.length === 3 ? 'Strength, intervals and endurance each get a day this week.' : got.length ? `This week gets ${t}.` : 'Nothing is planned.'}${more}${apart ? ' No two hard days in a row.' : ''}`;
}
const dayLead = (d) => `<span class="dow">${d.dow}</span>`;
const blank = (d) => (d.status === 'optional' ? nameOf(d) : 'Rest');
function line(d) {
  const s = C.plan[d.id] && slot(C.plan[d.id]); const t = d.id === S.today ? 'Today, ' : '';
  if (!s) return link({ lead: dayLead(d), label: blank(d), sub: `${t}${d.status === 'optional' ? 'optional' : planned(d) ? 'nothing planned' : 'as planned'}`.replace(/^./, (x) => x.toUpperCase()), act: `catchDay:${d.id}` });
  return link({ lead: dayLead(d), label: nameOf(s), sub: `${t}${minutes(s.items)} min, ${s.late ? `skipped ${s.day}` : s.id === d.id ? 'as planned' : `moved from ${s.day}`}`, act: `catchDay:${d.id}` });
}
on({
  catchUp() {
    C = open(); if (!C.days.length) { toast('No free days left this week'); return; } C.plan = suggest(C);
    sheet({ title: 'Catch up', tall: true, body() {
      const used = Object.values(C.plan); const off = C.pool.filter((s) => !used.includes(s.id)); const extra = C.days.find((d) => d.status === 'optional' && C.plan[d.id]);
      return `<p class="gf lead0">${why()} Tap a day to ${moves() ? 'change it' : 'add one anyway'}.</p><ul class="list catch">${C.days.map(line).join('')}</ul>${extra ? `<p class="gf">${esc(nameOf(extra))} is still there on ${extra.day}, as an optional extra.</p>` : ''}
      ${off.length ? `<p class="gh">Left out this week</p><ul class="list catch">${off.map((s) => `<li><div class="row">${dayLead(s)}<span class="g"><span>${esc(nameOf(s))}</span></span></div></li>`).join('')}</ul><p class="gf">${off.length > 1 ? 'They do' : 'It does'} not carry into next week.</p>` : ''}`;
    }, bar: () => `<button class="btn main" data-do="catchDo">${moves() ? 'Use these days' : 'Leave them skipped'}</button>` });
  },
  catchDay(day) {
    const d = slot(day); const now = C.plan[day];
    sheet({ title: d.day, body: () => `<ul class="list" role="radiogroup">${C.pool.map((s) => { const o = Object.keys(C.plan).find((k) => C.plan[k] === s.id); return radio({ label: nameOf(s), sub: `${minutes(s.items)} min, ${o && o !== day ? `now on ${slot(o).day}, so they swap` : s.late ? `skipped ${s.day}` : `planned for ${s.day}`}`, on: now === s.id, act: `catchSet:${day}:${s.id}` }); }).join('')}${radio({ label: blank(d), sub: d.status === 'optional' ? 'Optional' : 'Nothing planned', on: !now, act: `catchSet:${day}:` })}</ul>` });
  },
  catchSet(day, id) { const o = id && Object.keys(C.plan).find((k) => C.plan[k] === id); if (o) C.plan[o] = C.plan[day]; C.plan[day] = id || null; closeSheet(); refresh(); },
  catchDo() {
    const n = C.late.filter((s) => Object.values(C.plan).includes(s.id)).length; const off = C.late.length - n; rearrange(C.plan, C.late.map((s) => s.id)); closeSheet(); if (onToday()) refresh(); else { popToRoot(); showTab('today'); } run(`pickDay:${S.today}`);
    toast(n ? `Your week is set.${off ? ` ${plural(off, 'workout')} ${off > 1 ? 'stay' : 'stays'} skipped.` : ''}` : 'Left as skipped. The plan carries on.');
  },
});
