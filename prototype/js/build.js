// Build your own, and "Make me a session".
import { EX, EQ, EQ1, ROUTINES } from './data.js';
import { S, slot, have, stepKg } from './state.js';
import { on, push, pop, popToRoot, refresh, sheet, closeSheet, menu, ask, toast, esc, ic, link, seg, pick, radio, stepper, itemName, nameOf, target, minutes, plural, showTab, sessionHead, sections } from './ui.js';
import { pickExercises, onType } from './library.js';
import { startAt } from './paths.js';
import { choose, remember, cardio, DAYS, shortUpper } from './pick.js';
import { startWorkout } from './workout.js';
import { cardList } from './looks.js';
import { showWorkouts } from './plans.js';

const T = {
  warmup: ['Warm-up', 'Six moves, 7 minutes'], sets: ['Sets', 'One exercise at a time, with rest'], superset: ['Superset', 'Two exercises back to back'], circuit: ['Circuit', 'Three or more, round after round'],
  emom: ['Every minute', 'Start a set at the top of each minute'], intervals: ['Intervals', 'Hard and easy, with a timer'], steady: ['Steady cardio', 'One easy pace'], mobility: ['Mobility', 'Guided holds and slow reps'], cooldown: ['Cooldown', 'A few minutes to finish'],
};
const it = (ex, more = {}) => { const { hit, ...x } = ['Cardio', 'Mobility'].includes(EX[ex].pattern) ? { ex, sets: EX[ex].sets, n: EX[ex].n, kg: EX[ex].kg } : startAt(ex); return { ...x, ...more }; };
const mk = {
  warmup: () => ({ type: 'warmup', items: [{ r: 'warmup' }] }), sets: (l = []) => ({ type: 'sets', rest: 75, items: l }), superset: (l = [], rounds = 3) => ({ type: 'superset', rounds, rest: 60, items: l }), circuit: (l = [], rounds = 3) => ({ type: 'circuit', rounds, rest: 60, items: l }),
  emom: (l = []) => ({ type: 'emom', min: 10, items: l }), intervals: (ex = 'rowint', iv = [8, 60, 60]) => ({ type: 'intervals', items: [{ ex, iv }] }), steady: (ex = 'easyrow', n = 20) => ({ type: 'steady', items: [it(ex, { n })] }),
  mobility: (r = 'fri') => ({ type: 'mobility', items: [{ r }] }), cooldown: () => ({ type: 'cooldown', items: [it('walk', { n: 5 })] }),
};
const TEMPLATES = {
  full: ['Full body', () => [mk.warmup(), mk.sets([it('goblet'), it('row')]), mk.superset([it('floorpress'), it('rollout')]), mk.mobility('fri')]],
  short: ['Short and hard', () => [mk.warmup(), mk.emom([it('swing', { n: 10, sets: 1 })]), mk.intervals('bikeint', [8, 20, 40])]],
  easy: ['Endurance, easy', () => [mk.steady('easybike', 25), mk.mobility('thu')]],
};
let B = null;
const perRound = (b) => ['superset', 'circuit'].includes(b.type);
const blockMin = (b) => (b.type === 'emom' ? b.min : perRound(b) ? Math.round(b.rounds * (b.items.reduce((a, x) => a + (EX[x.ex].side ? 1.4 : 0.8), 0) + b.rest / 60)) : minutes(b.items));
const total = () => B.blocks.reduce((a, b) => a + blockMin(b), 0);
const about = (b) => ({ superset: `${plural(b.rounds, 'round')}, ${b.rest} sec rest`, circuit: `${plural(b.rounds, 'round')}, ${b.rest} sec rest`, emom: `${b.min} minutes`, sets: `${b.rest} sec rest` }[b.type] || `About ${blockMin(b)} min`);
const oneTarget = (b, x) => (perRound(b) || b.type === 'emom' ? target({ ...x, sets: 1 }) : target(x));

const builder = () => ({ title: typeof B.to === 'number' ? 'Edit workout' : B.to && !B.to.keep ? 'Edit this day' : 'New workout', group: true, always: true,
  actions: () => `${B.to?.label ? '' : `<button class="ib" data-do="bSave" ${B.blocks.length ? '' : 'disabled'}>Save</button>`}`,
  body: () => `<div style="padding:0 16px"><label class="sr" for="bname">Workout name</label><input class="field" id="bname" value="${esc(B.name)}" placeholder="Name"><p class="dim">${B.blocks.length ? `About ${total()} min` : 'Add a block to start'}</p></div>
    ${B.blocks.map((b, i) => `<div style="display:flex;align-items:center;margin:22px 4px 6px 16px"><div style="flex:1"><h3 class="b">${T[b.type][0]}</h3><p class="sub num">${about(b)}</p></div><button class="ib" data-do="bMenu:${i}" aria-label="More for ${T[b.type][0]}">${ic('more')}</button></div>
      <ul class="list">${b.items.map((x, j) => (x.r ? link({ label: itemName(x), sub: target(x), act: `bItem:${i}:${j}` }) : link({ label: itemName(x), sub: oneTarget(b, x), act: `bItem:${i}:${j}` }))).join('')}
      ${['sets', 'superset', 'circuit', 'emom'].includes(b.type) ? `<li><button class="row act" data-do="bAdd:${i}"><span class="g">Add exercise</span></button></li>` : ''}</ul>`).join('')}
    <ul class="list" style="margin-top:26px"><li><button class="row act" data-do="bBlock"><span class="g">Add block</span></button></li></ul>`,
  bar: () => `<button class="btn main" data-do="${B.to?.label ? 'bSave' : 'bStart'}" ${B.blocks.some((b) => b.items.length) ? '' : 'disabled'}>${B.to?.label || 'Start workout'}</button>` });
document.addEventListener('input', (e) => { if (e.target.id === 'bname') B.name = e.target.value; });

/** to: where Save puts it. Nothing for a new one, a number to change one of yours, or { label, keep, done } for a day in a plan. */
export function openBuilder(name, blocks, to) { B = { name, blocks, to }; push(builder()); }
/** Adds to your workouts. Two never share a name, so one cannot replace another. */
export function keepWorkout(w) { const has = (n) => S.saved.some((x) => x.name === n); let name = w.name; for (let i = 2; has(name); i += 1) name = `${w.name} ${i}`; w.name = name; S.saved.push(w); return S.saved.length - 1; }
export function addToWorkout(id) { const p = EX[id].pattern; openBuilder('My workout', [p === 'Mobility' ? { type: 'mobility', items: [{ r: 'fri' }] } : p === 'Cardio' ? (EX[id].sub === 'VO2 max' ? mk.intervals(id) : mk.steady(id)) : mk.sets([it(id)])]); }
/** Blocks as one list of exercises, ready to do. */
export const flat = (blocks) => blocks.flatMap((b) => b.items.map((x, j) => (perRound(b) ? { ...x, sets: b.rounds, rest: b.rest, grp: `g${blocks.indexOf(b)}`, note: `${T[b.type][0]} with ${b.items.filter((_, k) => k !== j).map(itemName).join(', ') || 'one exercise'}` } : b.type === 'emom' ? { ex: 'emom', sets: 1, n: b.min, kg: x.kg, note: `${x.n} ${itemName(x)} each minute` } : b.rest && x.ex ? { ...x, rest: b.rest } : x)));
export const fromItems = (items) => { const out = []; for (const x of items) { const c = structuredClone(x); ['got', 'next', 'why', 'last'].forEach((k) => delete c[k]); if (c.r) out.push({ type: c.r === 'warmup' ? 'warmup' : 'mobility', items: [c] }); else if (c.iv) out.push({ type: 'intervals', items: [c] }); else if (EX[c.ex].pattern === 'Cardio') out.push({ type: 'steady', items: [c] }); else { const l = out[out.length - 1]; if (l?.type === 'sets') l.items.push(c); else out.push(mk.sets([c])); } } return out; };

on({
  buildStart: () => sheet({ title: 'Build your own', body: () => `<ul class="list"><li><button class="row act" data-do="bNew"><span class="g">Start blank</span></button></li></ul><p class="gh">Templates</p><ul class="list">${Object.entries(TEMPLATES).map(([k, [n, f]]) => link({ label: n, sub: f().map((b) => T[b.type][0]).join(', '), act: `bTemplate:${k}` })).join('')}</ul><p class="gh">Past sessions</p><ul class="list">${S.week.filter((s) => s.status === 'done').map((s) => link({ label: s.name, sub: `${s.day}, ${s.took} min`, act: `buildFrom:${s.id}` })).join('')}</ul>` }),
  bNew: () => { closeSheet(); openBuilder('My workout', []); }, bTemplate: (k) => { closeSheet(); openBuilder(TEMPLATES[k][0], TEMPLATES[k][1]()); },
  buildFrom: (id) => { closeSheet(true); const s = slot(id); openBuilder(`${nameOf(s)} copy`, fromItems(s.items)); },
  bBlock: () => sheet({ title: 'Add block', body: () => `<ul class="list">${Object.entries(T).map(([k, [n, s]]) => link({ label: n, sub: s, act: `bType:${k}` })).join('')}</ul>` }),
  bType(k) { closeSheet(); B.blocks.push(mk[k]()); refresh(); if (['sets', 'superset', 'circuit', 'emom'].includes(k)) addTo(B.blocks.length - 1, true); },
  bAdd: (i) => addTo(+i),
  bMenu(i) { i = +i; const b = B.blocks[i]; menu(T[b.type][0], [...(perRound(b) || ['sets', 'emom'].includes(b.type) ? [['Edit block', `bEdit:${i}`, '', about(b)]] : []), ...(i ? [['Move up', `bMove:${i}:-1`]] : []), ...(i < B.blocks.length - 1 ? [['Move down', `bMove:${i}:1`]] : []), ['Duplicate', `bDup:${i}`], ['Remove block', `bDel:${i}`, 'del']]); },
  bMove(i, d) { const [b] = B.blocks.splice(+i, 1); B.blocks.splice(+i + +d, 0, b); refresh(); }, bDup: (i) => { B.blocks.splice(+i, 0, structuredClone(B.blocks[i])); refresh(); }, bDel: (i) => { B.blocks.splice(+i, 1); refresh(); },
  bEdit(i) { const b = B.blocks[i]; const row = (l, k, st, u, min) => `<li><div class="row"><span class="g"><span>${l}</span><span class="sub num">${b[k]}${u}</span></span>${stepper(l.toLowerCase(), `bSet:${i}:${k}:${st}:${min}`)}</div></li>`;
    sheet({ title: `Edit ${T[b.type][0].toLowerCase()}`, body: () => `<ul class="list">${perRound(b) ? row('Rounds', 'rounds', 1, '', 1) : ''}${b.type === 'emom' ? row('Minutes', 'min', 1, '', 1) : ''}${'rest' in b ? row('Rest', 'rest', 15, ' sec', 0) : ''}</ul>`, bar: () => '<button class="btn main" data-do="closeSheet">Done</button>' }); },
  bSet(i, k, st, min, d) { const b = B.blocks[i]; b[k] = Math.max(+min, b[k] + st * d); refresh(); },
  bItem(i, j) { const b = B.blocks[i]; const x = b.items[j];
    if (x.r) return sheet({ title: T[b.type][0], body: () => `<ul class="list" role="radiogroup">${Object.entries(ROUTINES).map(([k, r]) => radio({ label: r.name, sub: `${plural(r.moves.length, 'move')}, ${r.min} min`, on: b.items[j].r === k, act: `bRoutine:${i}:${j}:${k}` })).join('')}</ul>`, bar: () => '<button class="btn main" data-do="closeSheet">Done</button>' });
    const e = EX[x.ex]; const row = (l, v, act, o) => `<li><div class="row"><span class="g"><span>${l}</span><span class="sub num">${v}</span></span>${stepper(l.toLowerCase(), act, o)}</div></li>`; const n = { reps: 'Reps', sec: 'Seconds', m: 'Metres', min: 'Minutes', rounds: 'Rounds' }[e.unit]; const cardio = e.pattern === 'Cardio';
    return sheet({ title: cardio ? T[b.type][0] : e.name, body: () => `${cardio ? `<ul class="list" role="radiogroup" style="margin-bottom:22px">${Object.values(EX).filter((y) => y.pattern === 'Cardio' && y.sub === EX[x.ex].sub && have(y.id)).map((y) => radio({ label: y.name, on: x.ex === y.id, act: `bMachine:${i}:${j}:${y.id}` })).join('')}</ul>` : ''}<ul class="list">${x.iv ? row('Rounds', x.iv[0], `bIv:${i}:${j}:0:1`) + row('Hard', `${x.iv[1]} sec`, `bIv:${i}:${j}:1:10`) + row('Easy', `${x.iv[2]} sec`, `bIv:${i}:${j}:2:10`)
      : `${b.type === 'sets' ? row('Sets', x.sets, `bVal:${i}:${j}:sets:1`) : ''}${row(n, `${x.n}${e.side ? ' each side' : ''}`, `bVal:${i}:${j}:n:${{ sec: 5, m: 10, min: 5 }[e.unit] || 1}`)}${x.kg ? row('Weight', `${x.kg} kg`, `bKg:${i}:${j}`, { min: stepKg(x.ex, x.kg, -1) == null, max: stepKg(x.ex, x.kg, 1) == null }) : ''}`}</ul>
      ${x.iv || cardio ? '' : '<p class="gf">Follows the same rule as your plan: hit every set and it moves up.</p>'}${b.items.length > 1 || !cardio ? `<ul class="list" style="margin-top:22px">${j > 0 ? `<li><button class="row act" data-do="bUp:${i}:${j}"><span class="g">Move up</span></button></li>` : ''}<li><button class="row del" data-do="bRemove:${i}:${j}"><span class="g">Remove</span></button></li></ul>` : ''}`,
    bar: () => '<button class="btn main" data-do="closeSheet">Done</button>' }); },
  bRoutine: (i, j, k) => { B.blocks[i].items[j].r = k; refresh(); }, bMachine: (i, j, id) => { B.blocks[i].items[j].ex = id; refresh(); },
  bIv: (i, j, k, st, d) => { const v = B.blocks[i].items[j].iv; v[k] = Math.max(+st, v[k] + st * d); refresh(); },
  bVal: (i, j, k, st, d) => { const x = B.blocks[i].items[j]; x[k] = Math.max(1, x[k] + st * d); refresh(); },
  bKg: (i, j, d) => { const x = B.blocks[i].items[j]; x.kg = stepKg(x.ex, x.kg, +d) ?? x.kg; refresh(); },
  bUp: (i, j) => { const l = B.blocks[i].items; const [x] = l.splice(+j, 1); l.splice(j - 1, 0, x); closeSheet(); refresh(); }, bRemove: (i, j) => { B.blocks[i].items.splice(+j, 1); if (!B.blocks[i].items.length) B.blocks.splice(+i, 1); closeSheet(); refresh(); },
  bSave: () => { const w = { name: B.name.trim() || 'My workout', min: total(), blocks: structuredClone(B.blocks) }; const to = B.to;
    if (typeof to === 'number') { S.saved[to] = w; if (S.view?.mine === to) Object.assign(S.view, { name: w.name, items: flat(w.blocks) }); pop(); toast('Saved'); return; }
    if (to) { if (to.keep) keepWorkout(w); pop(); to.done(w); toast(to.keep ? 'Added, and kept in your workouts' : 'Changed in this plan'); return; }
    keepWorkout(w); showWorkouts(); toast('Saved to your workouts'); },
  bStart: () => startWorkout({ id: 'own', name: B.name.trim() || 'My workout', items: flat(B.blocks) }),
});
function addTo(i, fresh) { const b = B.blocks[i]; pickExercises({ done: (ids) => b.items.push(...ids.map((x) => it(x, b.type === 'sets' ? {} : { sets: 1 }))) }); }

/* ---------- make me a session ---------- */
const M = { min: 30, focus: 'auto', kit: null };
const FOCUS = { auto: ['Whatever is behind', ''], strength: ['Strength, whole body', 'Squat, push, pull and hinge'], upper: ['Strength, upper body', 'Push and pull, then arms and shoulders'], lower: ['Strength, lower body', 'Squat, hinge and core'], vo2: ['VO2 max', 'Hard intervals'], end: ['Endurance', 'Easy, steady cardio'], mob: ['Mobility', 'Guided flow'] };
const behind = () => (slot('tue').status === 'done' ? 'end' : 'vo2');
const any = (l) => l[Math.floor(Math.random() * l.length)];
function generate() { for (const k of S.open) if (k.startsWith('made:')) S.open.delete(k);
  const f = M.focus === 'auto' ? behind() : M.focus; const items = []; let left = M.min; const push2 = (x) => { items.push(x); left -= minutes([x]); };
  const done = (name, why) => { remember(items.map((x) => x.ex).filter(Boolean)); return { items, name, why }; };
  if (f !== 'mob' && left >= 20) push2({ r: 'warmup' });
  if (['strength', 'upper', 'lower'].includes(f)) {
    const fin = M.min >= 45; if (fin) left -= 5;
    const ids = choose(f === 'upper' && M.min <= 30 ? shortUpper() : DAYS[f === 'strength' ? 'whole' : f], M.kit);
    const mains = ids.filter((id) => EX[id].main).slice(0, 4).map((id) => it(id)); for (let i = mains.length - 1; i >= 0 && minutes(mains) > left; i -= 1) mains[i].sets = 2; // two sets of every pattern beats three sets of some
    for (const id of ids) { const x = mains.find((m) => m.ex === id) || it(id); if (minutes([x]) > left && left >= 4) x.sets = 2; if (minutes([x]) <= left) push2(x); }
    if (fin) { left += 5; push2({ r: ROUTINES.mon.moves.every((m) => have(m, M.kit)) ? 'mon' : 'fri' }); }
    return done(FOCUS[f][0], 'Your main lifts, at the level you have reached. They stay the same so you can progress them. Try another changes the smaller ones.');
  }
  if (f === 'mob') { const l = ['sat', 'thu', 'wed', 'mon', 'fri'].sort(() => Math.random() - 0.5); for (const r of l) if (ROUTINES[r].min <= left) push2({ r }); return done('Mobility', 'Guided holds and slow reps. Nothing that tires you for tomorrow.'); }
  if (f === 'end') { const n = Math.max(5, Math.min(left, 45) - (left > 25 ? 5 : 0)); push2(it(cardio('Endurance', M.kit) || 'walk', { n })); if (left >= 5) push2({ r: any(['fri', 'wed', 'mon']) }); return done('Endurance', 'Counts towards your weekly endurance time. Keep it easy enough to talk.'); }
  const iv = any(left >= 28 ? [[4, 240, 180], [6, 180, 90]] : left >= 16 ? [[8, 60, 60], [5, 120, 60], [16, 30, 30]] : left >= 13 ? [[6, 60, 60], [12, 30, 30]] : [[Math.min(10, left), 20, 40], [Math.min(10, left), 30, 30]]);
  const c = cardio('VO2 max', M.kit); if (c) push2({ ex: c, iv }); else push2(it('walk', { n: left, note: 'Fast up any hills' }));
  if (left >= 5) push2({ r: left >= 10 ? 'thu' : any(['fri', 'wed']) });
  return done('Intervals', M.focus === 'auto' && S.today === 'wed' && slot('tue').status === 'skipped' && !slot('tue').made ? 'Tuesday was skipped, so VO2 max is what this week is short of. Tomorrow is easy, so hard work fits today.' : 'One hard interval session. Tomorrow is easy, so it fits today.');
}
const makeSheet = { title: 'Change session', tall: true,
  body: () => `<p class="gh first">Time</p>${seg('Minutes', [[10, '10'], [20, '20'], [30, '30'], [45, '45'], [60, '60']], M.min, 'mMin')}<p class="gf">Minutes, warm-up included</p>
    <p class="gh">Equipment</p>${seg('Location', Object.keys(S.kit), S.loc, 'mLoc')}<ul class="list" style="margin-top:12px">${link({ label: M.kit.length === S.kit[S.loc].length ? `Everything at ${S.loc}` : M.kit.length ? `${plural(M.kit.length, 'item')} of ${S.kit[S.loc].length}` : 'No equipment', sub: 'Change it for this session only', act: 'mKit' })}</ul>
    <p class="gh">Focus</p><ul class="list" role="radiogroup">${Object.entries(FOCUS).map(([k, [a, b]]) => radio({ label: a, sub: k === 'auto' ? `${FOCUS[behind()][0]} this week` : b, on: M.focus === k, act: `mFocus:${k}` })).join('')}</ul>`,
  bar: () => '<button class="btn main" data-do="mGo">Update session</button>' };
const madeScreen = { title: 'Your session', body: () => { const g = M.out; return `${sessionHead(g.name, 'mMore')}<p class="lede">About ${minutes(g.items)} min</p><ul class="list" style="margin-top:10px"><li><button class="row" data-do="mChange"><span class="g sub">${M.min} min, ${S.loc}, ${FOCUS[M.focus][0].toLowerCase()}${M.kit.length < S.kit[S.loc].length ? ', less equipment' : ''}</span><span style="color:var(--accent-text)">Change</span></button></li></ul><div class="actions"><button class="btn main" data-do="mStart">Start</button></div><p style="margin-bottom:10px">${g.why}</p>
    ${['mix', 'cards'].includes(S.design) ? cardList({ ...g, id: 'made' }) : sections(g.items, (x, i) => `<li><button class="row" data-do="${x.r ? `mRoutine:${x.r}` : x.iv ? `openEx:${x.ex}` : `openItem:made:${i}`}"><span class="g"><span>${esc(itemName(x))}</span><span class="sub num">${esc(target(x))}</span></span>${ic('chev', 'chev')}</button></li>`)}<button class="btn text" data-do="mAgain" style="margin-top:12px">Try another</button>`; } };
on({
  make: () => { closeSheet(true); if (M.loc !== S.loc) { M.kit = [...S.kit[S.loc]]; M.loc = S.loc; } M.out = S.made = { id: 'made', status: 'upcoming', ...generate() }; push(madeScreen); }, mChange: () => sheet(makeSheet), mMin: (v) => { M.min = +v; refresh(); }, mFocus: (v) => { M.focus = v; refresh(); },
  mLoc: (l) => { S.loc = M.loc = l; M.kit = [...S.kit[l]]; refresh(); },
  mKit: () => sheet({ title: 'Equipment today', tall: true, right: () => `<button class="ib" data-do="mAll">${M.kit.length ? 'None' : 'All'}</button>`, body: () => `<ul class="list">${S.kit[S.loc].map((e) => pick({ label: EQ[e] || EQ1[e], on: M.kit.includes(e), act: `mEq:${e}` })).join('')}</ul>`, bar: () => '<button class="btn main" data-do="closeSheet">Done</button>', onClose: () => setTimeout(refresh) }),
  mAll: () => { M.kit = M.kit.length ? [] : [...S.kit[S.loc]]; refresh(); }, mEq: (e) => { M.kit = M.kit.includes(e) ? M.kit.filter((x) => x !== e) : [...M.kit, e]; refresh(); },
  mGo: () => { M.out = S.made = { id: 'made', status: 'upcoming', ...generate() }; closeSheet(true); refresh(); }, mAgain: () => { const a = JSON.stringify(M.out.items); for (let i = 0; i < 4 && JSON.stringify(M.out.items) === a; i++) M.out = S.made = { id: 'made', status: 'upcoming', ...generate() }; refresh(); toast(JSON.stringify(M.out.items) === a ? 'Main lifts stay the same. More time adds smaller exercises.' : 'Here is another'); },
  mStart: () => startWorkout({ id: 'made', name: M.out.name, items: M.out.items }), mMore: () => menu(M.out.name, [['Save to your workouts', 'mSave'], ['Edit in the builder', 'mEdit'], ['Try another', 'mAgain']]), mSave: () => { keepWorkout({ name: M.out.name, min: minutes(M.out.items), blocks: fromItems(M.out.items) }); toast('Saved to your workouts'); }, mEdit: () => openBuilder(M.out.name, fromItems(M.out.items)),
  mRoutine: (r) => sheet({ title: ROUTINES[r].name, body: () => `<ul class="list">${ROUTINES[r].moves.map((m) => `<li><div class="row">${esc(EX[m].name)}</div></li>`).join('')}</ul>` }),
});
