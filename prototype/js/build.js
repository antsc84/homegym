// Build your own, and "Make me a session".
import { EX, EQ, EQ1, ROUTINES, KB_SIZES } from './data.js';
import { S, slot, have } from './state.js';
import { on, push, pop, popToRoot, refresh, sheet, closeSheet, menu, ask, toast, esc, ic, link, seg, pick, radio, stepper, itemName, target, minutes, plural, showTab } from './ui.js';
import { pickExercises, onType } from './library.js';
import { startWorkout } from './workout.js';

const T = {
  warmup: ['Warm-up', 'Six moves, 7 minutes'], sets: ['Sets', 'One exercise at a time, with rest'], superset: ['Superset', 'Two exercises back to back'], circuit: ['Circuit', 'Three or more, round after round'],
  emom: ['Every minute', 'Start a set at the top of each minute'], intervals: ['Intervals', 'Hard and easy, with a timer'], steady: ['Steady cardio', 'One easy pace'], mobility: ['Mobility', 'Guided holds and slow reps'], cooldown: ['Cooldown', 'A few minutes to finish'],
};
const it = (ex, more = {}) => ({ ex, sets: EX[ex].sets, n: EX[ex].n, kg: EX[ex].kg, ...more });
const mk = {
  warmup: () => ({ type: 'warmup', items: [{ r: 'warmup' }] }), sets: (l = []) => ({ type: 'sets', rest: 75, items: l }), superset: (l = [], rounds = 3) => ({ type: 'superset', rounds, rest: 60, items: l }), circuit: (l = [], rounds = 3) => ({ type: 'circuit', rounds, rest: 60, items: l }),
  emom: (l = []) => ({ type: 'emom', min: 10, items: l }), intervals: (ex = 'rowint', iv = [8, 60, 60]) => ({ type: 'intervals', items: [{ ex, iv }] }), steady: (ex = 'easyrow', n = 20) => ({ type: 'steady', items: [it(ex, { n })] }),
  mobility: (r = 'fri') => ({ type: 'mobility', items: [{ r }] }), cooldown: () => ({ type: 'cooldown', items: [it('walk', { n: 5 })] }),
};
const TEMPLATES = {
  full: ['Full body', () => [mk.warmup(), mk.sets([it('goblet'), it('row')]), mk.superset([it('floorpress'), it('rollout')]), mk.mobility('fri')]],
  short: ['Short and hard', () => [mk.warmup(), mk.emom([it('swing', { n: 10, sets: 1 })]), mk.intervals('bikeint', [8, 20, 40])]],
  easy: ['Easy cardio and mobility', () => [mk.steady('easybike', 25), mk.mobility('thu')]],
};
let B = null;
const perRound = (b) => ['superset', 'circuit'].includes(b.type);
const blockMin = (b) => (b.type === 'emom' ? b.min : perRound(b) ? Math.round(b.rounds * (b.items.reduce((a, x) => a + (EX[x.ex].side ? 1.4 : 0.8), 0) + b.rest / 60)) : minutes(b.items));
const total = () => B.blocks.reduce((a, b) => a + blockMin(b), 0);
const about = (b) => ({ superset: `${plural(b.rounds, 'round')}, ${b.rest} sec rest`, circuit: `${plural(b.rounds, 'round')}, ${b.rest} sec rest`, emom: `${b.min} minutes`, sets: `${b.rest} sec rest` }[b.type] || `About ${blockMin(b)} min`);
const oneTarget = (b, x) => (perRound(b) || b.type === 'emom' ? target({ ...x, sets: 1 }) : target(x));

const builder = () => ({ title: 'New workout', group: true, always: true,
  actions: () => `<button class="ib" data-do="bSave" ${B.blocks.length ? '' : 'disabled'}>Save</button>`,
  body: () => `<div style="padding:0 16px"><label class="sr" for="bname">Workout name</label><input class="field" id="bname" value="${esc(B.name)}" placeholder="Name"><p class="dim">${B.blocks.length ? `About ${total()} min` : 'Add a block to start'}</p></div>
    ${B.blocks.map((b, i) => `<div style="display:flex;align-items:center;margin:22px 4px 6px 16px"><div style="flex:1"><h3 class="b">${T[b.type][0]}</h3><p class="sub num">${about(b)}</p></div><button class="ib" data-do="bMenu:${i}" aria-label="More for ${T[b.type][0]}">${ic('more')}</button></div>
      <ul class="list">${b.items.map((x, j) => (x.r ? link({ label: itemName(x), sub: target(x), act: `bItem:${i}:${j}` }) : link({ label: itemName(x), sub: oneTarget(b, x), act: `bItem:${i}:${j}` }))).join('')}
      ${['sets', 'superset', 'circuit', 'emom'].includes(b.type) ? `<li><button class="row act" data-do="bAdd:${i}"><span class="g">Add exercise</span></button></li>` : ''}</ul>`).join('')}
    <ul class="list" style="margin-top:26px"><li><button class="row act" data-do="bBlock"><span class="g">Add block</span></button></li></ul>`,
  bar: () => `<button class="btn main" data-do="bStart" ${B.blocks.some((b) => b.items.length) ? '' : 'disabled'}>Start workout</button>` });
document.addEventListener('input', (e) => { if (e.target.id === 'bname') B.name = e.target.value; });

export function openBuilder(name, blocks) { B = { name, blocks }; push(builder()); }
export function addToWorkout(id) { const p = EX[id].pattern; openBuilder('My workout', [p === 'Mobility' ? { type: 'mobility', items: [{ r: 'fri' }] } : p === 'Cardio' ? (/int$/.test(id) ? mk.intervals(id) : mk.steady(id)) : mk.sets([it(id)])]); }
const fromItems = (items) => { const out = []; for (const x of items) { const c = structuredClone(x); ['got', 'next', 'why', 'last'].forEach((k) => delete c[k]); if (c.r) out.push({ type: c.r === 'warmup' ? 'warmup' : 'mobility', items: [c] }); else if (c.iv) out.push({ type: 'intervals', items: [c] }); else if (EX[c.ex].pattern === 'Cardio') out.push({ type: 'steady', items: [c] }); else { const l = out[out.length - 1]; if (l?.type === 'sets') l.items.push(c); else out.push(mk.sets([c])); } } return out; };

on({
  buildStart: () => sheet({ title: 'Build your own', body: () => `<ul class="list"><li><button class="row act" data-do="bNew"><span class="g">Start blank</span></button></li></ul><p class="gh">Templates</p><ul class="list">${Object.entries(TEMPLATES).map(([k, [n, f]]) => link({ label: n, sub: f().map((b) => T[b.type][0]).join(', '), act: `bTemplate:${k}` })).join('')}</ul><p class="gh">Past sessions</p><ul class="list">${S.week.filter((s) => s.status === 'done').map((s) => link({ label: s.name, sub: `${s.day}, ${s.took} min`, act: `buildFrom:${s.id}` })).join('')}</ul>` }),
  bNew: () => { closeSheet(); openBuilder('My workout', []); }, bTemplate: (k) => { closeSheet(); openBuilder(TEMPLATES[k][0], TEMPLATES[k][1]()); },
  buildFrom: (id) => { closeSheet(true); const s = slot(id); openBuilder(`${s.name} copy`, fromItems(s.items)); },
  openSaved: (i) => { const w = structuredClone(S.saved[i]); openBuilder(w.name, w.blocks); },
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
    const e = EX[x.ex]; const own = KB_SIZES.filter((k) => S.bells[k]); const row = (l, v, act, o) => `<li><div class="row"><span class="g"><span>${l}</span><span class="sub num">${v}</span></span>${stepper(l.toLowerCase(), act, o)}</div></li>`; const n = { reps: 'Reps', sec: 'Seconds', m: 'Metres', min: 'Minutes', rounds: 'Rounds' }[e.unit]; const cardio = e.pattern === 'Cardio';
    return sheet({ title: cardio ? T[b.type][0] : e.name, body: () => `${cardio ? `<ul class="list" role="radiogroup" style="margin-bottom:22px">${Object.values(EX).filter((y) => y.pattern === 'Cardio' && y.sub === EX[x.ex].sub && have(y.id)).map((y) => radio({ label: y.name, on: x.ex === y.id, act: `bMachine:${i}:${j}:${y.id}` })).join('')}</ul>` : ''}<ul class="list">${x.iv ? row('Rounds', x.iv[0], `bIv:${i}:${j}:0:1`) + row('Hard', `${x.iv[1]} sec`, `bIv:${i}:${j}:1:10`) + row('Easy', `${x.iv[2]} sec`, `bIv:${i}:${j}:2:10`)
      : `${b.type === 'sets' ? row('Sets', x.sets, `bVal:${i}:${j}:sets:1`) : ''}${row(n, `${x.n}${e.side ? ' each side' : ''}`, `bVal:${i}:${j}:n:${{ sec: 5, m: 10, min: 5 }[e.unit] || 1}`)}${x.kg ? row('Weight', `${x.kg} kg`, `bKg:${i}:${j}`, { min: x.kg === own[0], max: x.kg === own[own.length - 1] }) : ''}`}</ul>
      ${x.iv || cardio ? '' : '<p class="gf">Follows the same rule as your plan: hit every set and it moves up.</p>'}${b.items.length > 1 || !cardio ? `<ul class="list" style="margin-top:22px">${j > 0 ? `<li><button class="row act" data-do="bUp:${i}:${j}"><span class="g">Move up</span></button></li>` : ''}<li><button class="row del" data-do="bRemove:${i}:${j}"><span class="g">Remove</span></button></li></ul>` : ''}`,
    bar: () => '<button class="btn main" data-do="closeSheet">Done</button>' }); },
  bRoutine: (i, j, k) => { B.blocks[i].items[j].r = k; refresh(); }, bMachine: (i, j, id) => { B.blocks[i].items[j].ex = id; refresh(); },
  bIv: (i, j, k, st, d) => { const v = B.blocks[i].items[j].iv; v[k] = Math.max(+st, v[k] + st * d); refresh(); },
  bVal: (i, j, k, st, d) => { const x = B.blocks[i].items[j]; x[k] = Math.max(1, x[k] + st * d); refresh(); },
  bKg: (i, j, d) => { const x = B.blocks[i].items[j]; const own = KB_SIZES.filter((k) => S.bells[k]); x.kg = own[Math.min(own.length - 1, Math.max(0, own.indexOf(x.kg) + +d))]; refresh(); },
  bUp: (i, j) => { const l = B.blocks[i].items; const [x] = l.splice(+j, 1); l.splice(j - 1, 0, x); closeSheet(); refresh(); }, bRemove: (i, j) => { B.blocks[i].items.splice(+j, 1); if (!B.blocks[i].items.length) B.blocks.splice(+i, 1); closeSheet(); refresh(); },
  bSave: () => { const w = { name: B.name.trim() || 'My workout', min: total(), blocks: structuredClone(B.blocks) }; const k = S.saved.findIndex((x) => x.name === w.name); if (k < 0) S.saved.push(w); else S.saved[k] = w; popToRoot(); showTab('today'); toast('Saved. It is on Today, under Something else.'); },
  bStart: () => startWorkout({ id: 'own', name: B.name.trim() || 'My workout', items: B.blocks.flatMap((b) => b.items.map((x, j) => (perRound(b) ? { ...x, sets: b.rounds, note: `${T[b.type][0]} with ${b.items.filter((_, k) => k !== j).map(itemName).join(', ') || 'one exercise'}` } : b.type === 'emom' ? { ex: 'emom', sets: 1, n: b.min, kg: x.kg, note: `${x.n} ${itemName(x)} each minute` } : x))) }),
});
function addTo(i, fresh) { const b = B.blocks[i]; pickExercises({ done: (ids) => b.items.push(...ids.map((x) => it(x, b.type === 'sets' ? {} : { sets: 1 }))) }); }

/* ---------- make me a session ---------- */
const M = { min: 30, focus: 'auto', kit: null, seed: 0 };
const FOCUS = { auto: ['Whatever is behind', ''], strength: ['Strength', 'Whole body, main patterns'], vo2: ['VO2 max', 'Hard intervals'], end: ['Endurance', 'Easy, steady cardio'], mob: ['Mobility', 'Guided flow'] };
const POOL = [['goblet', 'minisquat', 'split'], ['row', 'susrow', 'bandrow', 'negs'], ['press', 'pushup', 'bandpress'], ['deadlift', 'bridge', 'ballcurl', 'slrdl'], ['carry', 'rack', 'sideplank'], ['rollout', 'fallout', 'pallof', 'sideplank']];
const behind = () => (slot('tue').status === 'done' ? 'end' : 'vo2');
function generate() {
  const f = M.focus === 'auto' ? behind() : M.focus; const items = []; let left = M.min;
  const ok = (id) => have(id, M.kit) && !S.never.has(id); const push2 = (x) => { items.push(x); left -= minutes([x]); };
  if (f !== 'mob' && left >= 20) push2({ r: 'warmup' });
  if (f === 'strength') { const fin = M.min >= 45; if (fin) left -= 5; for (const p of POOL) { const c = p.filter((id) => ok(id) && !items.some((x) => x.ex === id)); if (!c.length) continue; const x = it(c[M.seed % c.length]); if (minutes([x]) > left && left >= 5) x.sets = 2; if (minutes([x]) <= left) push2(x); } if (fin) { left += 5; push2({ r: ROUTINES.mon.moves.every((m) => have(m, M.kit)) ? 'mon' : 'fri' }); } return { items, name: 'Whole-body strength', why: 'One exercise per pattern, starting with legs, at your current levels.' }; }
  if (f === 'mob') { const r = M.min >= 17 ? 'sat' : M.min >= 10 ? 'thu' : 'fri'; push2({ r }); for (const x of ['thu', 'wed', 'mon', 'warmup']) if (r === 'sat' && left >= ROUTINES[x].min) push2({ r: x }); return { items, name: 'Mobility', why: 'Hips, ankles and upper back. Nothing that tires your legs for tomorrow.' }; }
  if (f === 'end') { const c = ['easyrow', 'easybike', 'walk'].filter(ok); const n = Math.max(5, Math.min(left, 45) - (left > 25 ? 5 : 0)); push2(it(c[M.seed % c.length], { n })); if (left >= 5) push2({ r: 'fri' }); return { items, name: 'Easy cardio', why: 'Counts towards your weekly endurance time. Keep it easy enough to talk.' }; }
  const c = ['rowint', 'bikeint', 'ropeint'].filter(ok); const iv = left >= 28 ? [4, 240, 180] : left >= 16 ? [8, 60, 60] : left >= 13 ? [6, 60, 60] : [Math.min(10, left), 20, 40];
  if (c.length) push2({ ex: c[M.seed % c.length], iv }); else push2(it('walk', { n: left, note: 'Fast up any hills' }));
  if (left >= 5) push2({ r: left >= 10 ? 'thu' : 'fri' });
  return { items, name: 'Intervals', why: M.focus === 'auto' && slot('tue').status === 'missed' ? 'You missed Tuesday, so VO2 max is what this week is short of. Tomorrow is easy, so hard work fits today.' : 'One hard interval session. Tomorrow is easy, so it fits today.' };
}
const makeScreen = { title: 'Make me a session', group: true, large: true,
  body: () => `<p class="gh">Time</p>${seg('Minutes', [[10, '10'], [20, '20'], [30, '30'], [45, '45'], [60, '60']], M.min, 'mMin')}<p class="gf">Minutes, warm-up included</p>
    <p class="gh">Focus</p><ul class="list" role="radiogroup">${Object.entries(FOCUS).map(([k, [a, b]]) => radio({ label: a, sub: k === 'auto' ? `${FOCUS[behind()][0]} this week` : b, on: M.focus === k, act: `mFocus:${k}` })).join('')}</ul>
    <p class="gh">Equipment</p><ul class="list">${link({ label: M.kit.length === S.kit[S.loc].length ? `Everything at ${S.loc}` : M.kit.length ? `${plural(M.kit.length, 'item')} of ${S.kit[S.loc].length}` : 'No equipment', sub: 'Change it for this session only', act: 'mKit' })}</ul>`,
  bar: () => '<button class="btn main" data-do="mGo">Make session</button>' };
const madeScreen = { title: 'Your session', body: () => { const g = M.out; return `<h2 class="title">${g.name}</h2><p class="lede">About ${minutes(g.items)} min</p><div class="actions"><button class="btn main" data-do="mStart">Start</button><button class="ib disc" data-do="mMore" aria-label="More">${ic('more')}</button></div><p style="margin-bottom:10px">${g.why}</p>
    <ul class="list">${g.items.map((x) => `<li><button class="row" data-do="${x.r ? `mRoutine:${x.r}` : `openEx:${x.ex}`}"><span class="g"><span>${esc(itemName(x))}</span><span class="sub num">${esc(target(x))}</span></span>${ic('chev', 'chev')}</button></li>`).join('')}</ul><button class="btn text" data-do="mAgain" style="margin-top:12px">Try another</button>`; } };
on({
  make: () => { closeSheet(true); M.kit = [...S.kit[S.loc]]; push(makeScreen); }, mMin: (v) => { M.min = +v; refresh(); }, mFocus: (v) => { M.focus = v; refresh(); },
  mKit: () => sheet({ title: 'Equipment today', tall: true, right: () => `<button class="ib" data-do="mAll">${M.kit.length ? 'None' : 'All'}</button>`, body: () => `<ul class="list">${S.kit[S.loc].map((e) => pick({ label: EQ[e] || EQ1[e], on: M.kit.includes(e), act: `mEq:${e}` })).join('')}</ul>`, bar: () => '<button class="btn main" data-do="closeSheet">Done</button>', onClose: () => setTimeout(refresh) }),
  mAll: () => { M.kit = M.kit.length ? [] : [...S.kit[S.loc]]; refresh(); }, mEq: (e) => { M.kit = M.kit.includes(e) ? M.kit.filter((x) => x !== e) : [...M.kit, e]; refresh(); },
  mGo: () => { M.seed = 0; M.out = generate(); push(madeScreen); }, mAgain: () => { M.seed += 1; const a = JSON.stringify(M.out.items); M.out = generate(); refresh(); toast(JSON.stringify(M.out.items) === a ? 'That is the only fit. Try another focus or more equipment.' : 'Here is another'); },
  mStart: () => startWorkout({ id: 'made', name: M.out.name, items: M.out.items }), mMore: () => menu(M.out.name, [['Edit in the builder', 'mEdit'], ['Try another', 'mAgain']]), mEdit: () => openBuilder(M.out.name, fromItems(M.out.items)),
  mRoutine: (r) => sheet({ title: ROUTINES[r].name, body: () => `<ul class="list">${ROUTINES[r].moves.map((m) => `<li><div class="row">${esc(EX[m].name)}</div></li>`).join('')}</ul>` }),
});
