// Progress: how each lift is going, where it is heading, what to try next, and retests.
import { EX, HISTORY, RETESTS } from './data.js';
import { S, slot, thisWeek } from './state.js';
import { on, root, push, refresh, sheet, closeSheet, toast, esc, ic, link, menuButton, mmss } from './ui.js';
import { pathOf, ladder, place, nextOf, nextText, shift, startAt, stepText, tips, forecast, foretest, owned, bellAfter } from './paths.js';
import { openSwap, swapItem } from './today.js';
import { startWorkout } from './workout.js';
import { NOW } from './plan.js';

const levelText = (id, l) => stepText({ ex: id, ...l });
const open = () => [...thisWeek(), ...Object.values(S.weeks).flat()].filter((s) => s.status !== 'done');
/** Changes an exercise in every session still to come. */
export const everywhere = (ex, fn) => [...open(), ...S.base, ...(S.next?.week || [])].forEach((s) => s.items.forEach((it) => { if (it.ex === ex && !it.iv) fn(it); }));
const setLevel = (ex, l) => { S.level[ex] = l; everywhere(ex, (it) => Object.assign(it, { n: l.n, note: l.note, ...(l.kg ? { kg: l.kg } : {}) })); };

/** Saves the result of one exercise: hit every set and it moves up, miss and it repeats. */
export function record(it) {
  const e = EX[it.ex]; if (e.race || e.pattern === 'Cardio') { const t = RETESTS.find((x) => x[1] === it.ex); if (t && e.race) t[3] = Math.min(t[3], it.logged[0]); return; }
  if (it.ex === 'hang') { const t = RETESTS[0]; t[3] = Math.max(t[3], ...it.logged); }
  const l = { n: it.n, sets: it.sets, ...(it.kg ? { kg: it.kg } : {}), ...(it.note ? { note: it.note } : {}) }; const hit = it.logged.length >= it.sets && it.logged.every((v) => v >= it.n);
  const h = HISTORY[it.ex]; if (h && it.kg) { if (h[h.length - 1][0] === `Week ${NOW}`) h.pop(); h.push([`Week ${NOW}`, it.kg, Math.min(...it.logged)]); }
  if (it.light) return;
  if (!hit) { S.level[it.ex] = l; S.miss[it.ex] = (S.miss[it.ex] || 0) + 1; return; }
  S.miss[it.ex] = 0; const r = nextOf(it); if (it.grind) S.level[it.ex] = l; else if (['new', 'end'].includes(r.kind)) S.level[it.ex] = { ...l, hit: true }; else { const { n, kg, note } = r.step; S.level[it.ex] = { sets: it.sets, n, ...(kg ? { kg } : {}), ...(note ? { note } : {}) }; }
}

/** After a new kettlebell: lifts waiting at the top move on to it. */
export function relevel() {
  for (const [ex, l] of Object.entries(S.level)) { if (!l.hit) continue; const r = nextOf({ ex, ...l }); if (r.kind === 'weight') { setLevel(ex, { sets: l.sets, n: r.step.n, kg: r.step.kg }); toast(`${EX[ex].name}: ${stepText(r.step)} next time`); } }
}

/* ---------- next steps ---------- */
export const tipRow = (x) => (x.kind === 'new' ? link({ label: `Try ${EX[x.to.ex].name}`, sub: `You have reached the top of ${EX[x.ex].name} with what you own`, act: `tryIt:${x.ex}` })
  : x.kind === 'stuck' ? link({ label: `${EX[x.ex].name} is stuck`, sub: `Missed ${S.miss[x.ex]} times at ${levelText(x.ex, x.l)}`, act: `stuck:${x.ex}` })
    : link({ label: `${EX[x.ex].name} needs more weight`, sub: `A ${bellAfter(owned().pop()) || 'heavier'} kg kettlebell is the next step`, act: `lift:${x.ex}` }));
const tipsScreen = { title: 'Suggestions', large: true, body: () => { const t = tips(); return t.length ? `<ul class="list" style="margin-top:12px">${t.map(tipRow).join('')}</ul><p class="foot" style="margin-top:10px">Nothing changes unless you choose it.</p>` : '<p class="lede">Nothing to decide right now.</p>'; } };
on({
  tryIt(ex) {
    const l = S.level[ex]; const r = nextOf({ ex, ...l, ...(l?.kg ? {} : { kg: EX[ex].kg }) }); const step = r.kind === 'new' ? r.step : ladder(ex).find((s) => s.stage > ladder(ex)[place({ ex, ...l }, ladder(ex))].stage && s.ex !== ex); if (!step) return;
    const e = EX[step.ex]; const bell = l?.kg && EX[ex].eq.includes('kb') ? bellAfter(owned().pop()) : null;
    sheet({ title: 'Try this next', body: () => `<div style="padding:0 16px"><h2 class="title">${esc(e.name)}</h2><p class="lede">Instead of ${esc(EX[ex].name)}</p><p style="margin-top:14px">${esc(step.why || '')} ${esc(e.cue)}</p></div>
      <ul class="list" style="margin-top:18px"><li><div class="row"><span class="g">Start at</span><span class="v num">${esc(stepText(step))}</span></div></li>${link({ label: 'See the exercise', act: `seeEx:${step.ex}` })}</ul>
      <p class="gf">${bell ? `Or buy a ${bell} kg kettlebell and carry on with ${esc(EX[ex].name)}. ` : ''}Your history stays, and you can switch back.</p>`,
      bar: () => `<button class="btn main" data-do="tryDo:${ex}:${step.ex}">Put it in my plan</button><button class="btn text" data-do="tryNot:${ex}">Not yet</button>` });
  },
  tryDo(ex, to) { closeSheet(true); S.always[ex] = to; S.hush.add(ex); everywhere(ex, (it) => swapItem(it, to)); toast(`${EX[to].name} from the next session`); refresh(); },
  tryNot(ex) { S.hush.add(ex); closeSheet(true); toast('No rush. It is on the path in Progress.'); refresh(); },
  seeEx: (id) => { closeSheet(true); if (S.active && document.querySelector('.full')) { toast(EX[id].cue); return; } import('./library.js').then((m) => push(m.exerciseScreen(id))); },
  stuck(ex) {
    const l = S.level[ex] || startAt(ex); const lad = ladder(ex); const i = place({ ex, ...l }, lad); const back = lad.slice(0, i).filter((s) => s.ex === ex); const light = back.filter((s) => s.kg && s.kg < l.kg).pop(); const fewer = back.filter((s) => s.kg === lad[i].kg && s.n < l.n).pop();
    sheet({ title: 'What next?', body: () => `<p class="gf">You missed ${esc(EX[ex].name)} three times at ${esc(levelText(ex, l))}. It happens. What would you like to change?</p>
      <ul class="list" style="margin-top:14px">${light ? link({ label: 'Go lighter', sub: `${stepText(light)}, then build back up`, act: `unstick:${ex}:${lad.indexOf(light)}` }) : ''}${fewer ? link({ label: 'Fewer reps', sub: `${stepText(fewer)}, same weight`, act: `unstick:${ex}:${lad.indexOf(fewer)}` }) : ''}${link({ label: 'Swap it', sub: 'A different exercise for the same muscles', act: `unswap:${ex}` })}${link({ label: 'Keep trying', sub: `Stay at ${levelText(ex, l)}`, act: `keep:${ex}` })}</ul><p class="gf">Nothing changes unless you choose it.</p>` });
  },
  unstick(ex, i) { const s = ladder(ex)[i]; setLevel(ex, { sets: S.level[ex]?.sets || s.sets, n: s.n, ...(s.kg ? { kg: s.kg } : {}), ...(s.note ? { note: s.note } : {}) }); S.miss[ex] = 0; closeSheet(true); toast(`Next time: ${stepText(s)}`); refresh(); },
  unswap(ex) { closeSheet(true); openSwap(ex, [], (to, scope) => { S.miss[ex] = 0; if (scope === 'always') everywhere(ex, (it) => swapItem(it, to)); else { const s = open().find((d) => d.items.some((x) => x.ex === ex)); if (s) swapItem(s.items.find((x) => x.ex === ex), to); } }, 'always'); },
  keep(ex) { S.miss[ex] = 0; closeSheet(true); toast('Same again next time'); refresh(); },
});

/* ---------- one lift ---------- */
/** Weight so far and the estimate ahead. The rows under it hold the same numbers, so the picture is extra. */
function chart(id, f) {
  const h = HISTORY[id].map(([w, kg]) => [+w.match(/\d+/)[0] - f.weeks, kg]); const W = 350; const H = 150; const l = 6; const r = 58; const t = 22; const b = 24;
  const ys = [...h.map((p) => p[1]), ...f.rows.flatMap((x) => [x.low, x.high])]; const lo = Math.min(...ys); const hi = Math.max(...ys); const x0 = h[0][0]; const x = (w) => l + ((w - x0) / (52 - x0)) * (W - l - r); const y = (k) => t + (1 - (k - lo) / (hi - lo || 1)) * (H - t - b);
  const now = f.now.kg; const pts = (a) => a.map(([w, k]) => `${x(w).toFixed(1)},${y(k).toFixed(1)}`).join(' '); const fr = [[0, now], ...f.rows.map((q) => [q.w, q.kg])]; const end = f.rows[2];
  return `<svg class="ahead" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(EX[id].name)}: ${now} kg now, about ${end.kg} kg in 12 months, between ${end.low} and ${end.high}">
    <line x1="${l}" x2="${W - r}" y1="${H - b}" y2="${H - b}" stroke="var(--line)" stroke-width="1"/>
    <polygon points="${pts([[0, now], ...f.rows.map((q) => [q.w, q.high]), ...[...f.rows].reverse().map((q) => [q.w, q.low])])}" fill="var(--accent)" opacity=".13"/>
    <polyline points="${pts(h)}" fill="none" stroke="var(--accent)" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts(fr)}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>
    ${f.rows.map((q) => `<circle cx="${x(q.w)}" cy="${y(q.kg)}" r="4" fill="var(--bg)" stroke="var(--accent)" stroke-width="2"/>`).join('')}<circle cx="${x(0)}" cy="${y(now)}" r="5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2"/>
    <text class="v" x="${x(0)}" y="${y(now) - 11}" text-anchor="middle">${now} kg</text><text class="v" x="${W - r + 9}" y="${y(end.kg) + 5}">${end.kg} kg</text>
    <text x="${x(0)}" y="${H - 7}" text-anchor="middle">Now</text>${[[13, '3'], [26, '6'], [52, '12 mo']].map(([w, n]) => `<text x="${x(w)}" y="${H - 7}" text-anchor="middle">${n}</text>`).join('')}</svg>`;
}
const span = (r) => (r.low === r.high ? '' : `Likely ${r.low} to ${r.high} kg`);
function ahead(id) {
  const f = forecast(id); if (S.teen) return ''; const up = EX[id].main || HISTORY[id];
  if (!f) return up ? '<h3 class="sec">If you keep going like this</h3><p class="foot">The estimate starts after four weeks of results.</p>' : '';
  return `<h3 class="sec">If you keep going like this</h3>${chart(id, f)}<ul class="list">${f.rows.map((r) => `<li><div class="row"><span class="g"><span>In ${r.label}</span>${span(r) ? `<span class="sub num">${span(r)}</span>` : ''}${r.needs && r.own ? `<span class="sub num">With what you own: ${esc(r.own.ex === id ? '' : `${EX[r.own.ex].name}, `)}${esc(stepText(r.own))}</span>` : ''}</span><span class="val">${r.kg} kg × ${r.n}</span></div></li>`).join('')}</ul>
    <p class="foot" style="margin-top:8px">An estimate, not a promise. It uses your last ${f.weeks} weeks and expects progress to slow, as it does for most people. ${f.rows.some((r) => r.needs) ? 'The heavier weights need heavier kettlebells.' : ''}</p>`;
}
const REPS = { reps: 'reps', sec: 'sec', m: 'm', min: 'min', rounds: 'rounds' };
function pathList(id) {
  const p = pathOf(id); const lad = ladder(id); const l = S.level[id]; const at = l ? lad[place({ ex: id, ...l }, lad)]?.stage : -1; const rows = p.stages.map((s, i) => [s, i, lad.filter((x) => x.stage === i)]).filter(([, , q]) => q.length);
  const next = rows.find(([, i]) => i > at);
  return `<h3 class="sec">The path</h3><p class="foot">${rows.length > 1 ? 'Each exercise leads to the next. You decide when to change.' : 'One exercise, with more reps and then more weight.'}</p><ul class="list">${rows.map(([s, i, q]) => { const kg = q.filter((x) => x.kg).map((x) => x.kg); const w = !kg.length ? '' : EX[s.ex].load ? `From ${kg[0]} kg, ` : kg[0] === kg[kg.length - 1] ? `${kg[0]} kg, ` : `${kg[0]} to ${kg[kg.length - 1]} kg, `;
    const notes = s.notes ? `${s.notes[0]} to ${s.notes[s.notes.length - 1].toLowerCase()}, ` : s.note ? `${s.note}, ` : '';
    return `<li><button class="row" data-do="openEx:${s.ex}"><span class="g"><span class="${i === at ? 'b' : ''}">${esc(EX[s.ex].name)}</span><span class="sub num">${esc(`${w}${notes}${s.reps[0] === s.reps[1] ? s.reps[0] : `${s.reps[0]} to ${s.reps[1]}`} ${REPS[EX[s.ex].unit]}`)}</span></span>${i < at ? `${ic('check', 'tick')}<span class="sr">Done</span>` : i === at ? '<span class="v">Now</span>' : next && next[1] === i ? '<span class="v">Next</span>' : ic('chev', 'chev')}</button></li>`; }).join('')}</ul>`;
}
const liftScreen = (id) => ({ title: EX[id].name, large: true, body: () => { const l = S.level[id]; const h = HISTORY[id]; const r = l ? nextOf({ ex: id, ...l }) : null;
  return `<p class="lede num">${l ? `${l.hit ? 'Top step: ' : 'Next session: '}${esc(levelText(id, l))}` : 'Not started'}</p>
    ${l?.hit && r?.kind === 'new' ? `<ul class="list" style="margin-top:10px">${link({ label: `Try ${EX[r.step.ex].name}`, sub: 'You have reached the top of this one', act: `tryIt:${id}` })}</ul>` : ''}${(S.miss[id] || 0) >= 3 ? `<ul class="list" style="margin-top:10px">${link({ label: 'Change something', sub: 'Missed three times at this level', act: `stuck:${id}` })}</ul>` : ''}
    ${ahead(id)}${pathList(id)}
    ${h ? `<h3 class="sec">History</h3><ul class="list">${[...h].reverse().map(([w, kg, n]) => `<li><div class="row num"><span class="g">${w}</span><span class="v">${kg} kg × ${n}</span></div></li>`).join('')}</ul>` : ''}`; } });
on({ lift: (id) => push(liftScreen(id)) });

/* ---------- retests ---------- */
const show = (id, v) => (EX[id].race ? mmss(v) : `${v} sec`);
const testScreen = (id) => ({ title: RETESTS.find((x) => x[1] === id)[0], large: true, body: () => { const t = RETESTS.find((x) => x[1] === id); const f = foretest(id);
  return `<p class="lede num">${show(id, t[2])} in week 1, now ${show(id, t[3])}</p><p style="margin-top:12px">${esc(EX[id].cue)}</p>${f ? `<h3 class="sec">If you keep going like this</h3><ul class="list">${f.map((r) => `<li><div class="row"><span class="g">In ${r.label}</span><span class="val">${show(id, r.v)}</span></div></li>`).join('')}</ul><p class="foot" style="margin-top:8px">An estimate, not a promise. It expects progress to slow.</p>` : ''}`; },
  bar: () => `<button class="btn main" data-do="testGo:${id}">Start retest</button>` });
on({
  test: (id) => push(testScreen(id)),
  testGo: (id) => { const t = RETESTS.find((x) => x[1] === id); startWorkout({ id: 'retest', name: `Retest: ${t[0]}`, items: [{ r: 'warmup' }, { ex: id, sets: 1, n: t[3], why: `Best so far is ${show(id, t[3])}` }] }); },
});

const testsScreen = { title: 'Retests', large: true, body: () => `<p class="lede">Next in week 8, then at the end of the block</p><ul class="list" style="margin-top:12px">${RETESTS.filter(([, id]) => !S.teen || id !== 'row2k').map(([n, id, a, b]) => link({ label: n, sub: `${show(id, a)}, now ${show(id, b)}`, act: `test:${id}` })).join('')}</ul>` };
const balanceScreen = { title: 'This week\'s balance', large: true, body: () => `<div class="bal" style="margin-top:20px">${S.balance.map(([n, a, b, t]) => `<div><div class="top"><span>${n}</span><span class="dim">${t}</span></div><div class="track"><i style="width:${(100 * a) / b}%"></i></div></div>`).join('')}</div>` };
on({ tipsAll: () => push(tipsScreen), tests: () => push(testsScreen), balance: () => push(balanceScreen) });

root('progress', {
  title: 'Progress', large: true, actions: menuButton,
  body: () => { const t = tips(); return `${S.design === 'mix' ? '<h3 class="sec block5">Your lifts</h3>' : ''}<p class="lede">Now, and in 6 months at this pace</p>
  <ul class="list" style="margin-top:12px">${Object.entries(HISTORY).map(([id, h]) => { const f = S.teen ? null : forecast(id); const b = h[h.length - 1]; return link({ label: EX[id].name, sub: `${b[1]} kg × ${b[2]} now${f ? `, about ${f.rows[1].kg} kg in 6 months` : ''}`, act: `lift:${id}` }); }).join('')}</ul>
  ${t.length ? `<h3 class="sec">Next step</h3><ul class="list">${tipRow(t[0])}${t.length > 1 ? link({ label: `${t.length - 1} more`, act: 'tipsAll' }) : ''}</ul>` : ''}
  <h3 class="sec">Look closer</h3><ul class="list">${link({ label: 'Retests', sub: 'Next in week 8', act: 'tests' })}${link({ label: 'This week\'s balance', sub: `${S.balance.reduce((n, x) => n + (x[1] >= x[2] ? 1 : 0), 0)} of ${S.balance.length} complete`, act: 'balance' })}${link({ label: 'Past weeks', sub: 'Every session you have done', act: 'weeks' })}</ul>`; },
});
