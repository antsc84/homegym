// Workout mode: one exercise at a time, the full list a swipe away.
import { EX, ROUTINES, restOf } from './data.js';
import { S, slot, stepKg } from './state.js';
import { $, $$, on, more, openFull, closeFull, fullEl, refresh, menu, sheet, ask, askNumber, amount, toast, esc, ic, fig, link, radio, itemName, target, stepper, mmss, plural, closeSheet } from './ui.js';
import { nextOf, nextText, owned } from './paths.js';
import { record } from './progress.js';
import { openSwap, swapItem } from './today.js';

let W = null; let tick = null;
const UNIT = { reps: 'reps', sec: 'sec', m: 'metres', min: 'min', rounds: 'rounds' };
const cur = () => W.items[W.i];

/* ---------- sound: two short beeps when a rest, hold or interval ends ---------- */
let ac = null;
/** iPhone only allows sound after a tap, so this runs when a workout starts. */
function wake() { try { ac ||= new AudioContext(); ac.resume(); navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* silent is fine */ } }
export function beep(times = 2, hz = 880) {
  if (!S.sound || !ac) return; for (let i = 0; i < times; i++) { const o = ac.createOscillator(); const g = ac.createGain(); const t = ac.currentTime + i * 0.22; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.18); }
}

export function startWorkout({ id, name, items }) {
  wake(); if (W && W.id === id && id !== 'made' && id !== 'own') { openFull({ label: 'Workout', render }); run(); return; }
  W = { id, name, t0: Date.now() - 1000, i: 0, view: 0, items: structuredClone(items).map((it) => {
    const e = EX[it.ex];
    const w = { ...it, logged: [], done: false, k: 0, phase: 'ready' };
    if (!it.r && !it.iv) { w.sets = it.sets ?? e.sets; w.n = it.n ?? e.n; w.kg = 'kg' in it ? it.kg : e.kg; w.val = w.n; w.goalKg = w.kg; }
    return w;
  }) };
  S.active = id; openFull({ label: 'Workout', render }); run();
}
export const peek = () => W;
const run = () => { clearInterval(tick); tick = setInterval(beat, 250); };

/* ---------- timed parts ---------- */
const left = (it) => Math.max(0, it.end - Date.now()) / 1000;
/** Steps of a timed item: [label, seconds|null, detail, hard?] */
function steps(it) {
  if (it.steps) return it.steps;
  if (it.r) it.steps = ROUTINES[it.r].moves.map((m) => ({ m, label: EX[m].name, dose: EX[m].dose, sec: typeof EX[m].dose === 'number' ? EX[m].dose : null }));
  else { const [n, h, e] = it.iv; it.steps = [{ label: 'Get ready', sec: 10 }]; for (let i = 0; i < n; i++) it.steps.push({ label: 'Hard', sec: h, round: i + 1 }, { label: 'Easy', sec: e, round: i + 1 }); }
  return it.steps;
}
const isTimed = (it) => !!(it.r || it.iv);
function go(it, k) {
  const st = steps(it);
  if (k >= st.length) { it.done = true; it.phase = 'end'; it.end = null; W.items.indexOf(it) === W.i && advance(); return; }
  it.k = Math.max(0, k); it.end = st[it.k].sec && (it.iv || it.on) ? Date.now() + st[it.k].sec * 1000 : null; it.paused = null;
}
function beat() {
  if (!W || !fullEl()) return;
  const c = $('#elapsed'); if (c) c.textContent = mmss((Date.now() - W.t0) / 1000);
  const it = cur(); if (!it) return;
  if (isTimed(it) && it.end && !it.paused && left(it) <= 0) { const nx = steps(it)[it.k + 1]; beep(nx?.label === 'Hard' ? 3 : 2, nx?.label === 'Easy' ? 660 : 880); if (it.r) it.on = false; go(it, it.k + 1); refresh(); return; }
  if (it.phase === 'rest' && left(it) <= 0) { it.phase = 'ready'; beep(); refresh(); toast('Rest over'); return; }
  if (it.phase === 'count' && left(it) <= 0) { it.phase = 'hold'; it.from = Date.now(); beep(1); refresh(); return; }
  const k = $('#clock'); if (!k || (isTimed(it) && !it.end)) return;
  const s = it.phase === 'hold' ? (Date.now() - it.from) / 1000 : it.paused ? it.paused : left(it);
  k.textContent = it.phase === 'hold' ? mmss(s) : mmss(Math.ceil(s));
  const b = $('#rbar'); if (b) b.style.width = `${Math.min(100, (100 * s) / it.span)}%`;
}

/* ---------- drawing the screen ---------- */
function render(el) {
  if (!W) return; if (W.over) return summary(el);
  const keep = $$('.pane .body', el).map((b) => b.scrollTop); const it = cur();
  el.innerHTML = `<header class="nav"><button class="ib plain" data-do="leave" aria-label="Leave workout">${ic('x')}</button><div class="t always num"><span class="sr">Time so far </span><span id="elapsed">${mmss((Date.now() - W.t0) / 1000)}</span></div><button class="ib plain" data-do="wMenu" aria-label="More">${ic('more')}</button></header>
  <div class="pager" tabindex="-1"><section class="pane" aria-label="Current exercise">${isTimed(it) ? timed(it) : lifting(it)}</section><section class="pane" aria-label="All exercises">${listPane()}</section></div>
  <div class="dots" aria-hidden="true" style="margin-bottom:calc(var(--safe-b) + 10px)"><i></i><i></i></div>`;
  const p = $('.pager', el); p.scrollLeft = W.view * p.clientWidth; dots(el);
  $$('.pane .body', el).forEach((b, i) => { b.scrollTop = i ? keep[i] || 0 : 0; more(b.parentElement); b.addEventListener('scroll', () => more(b.parentElement), { passive: true }); });
  p.addEventListener('scroll', () => { const v = Math.round(p.scrollLeft / p.clientWidth); if (v !== W.view) { W.view = v; dots(el); } }, { passive: true });
  beat();
}
function dots(el) { $$('.dots i', el).forEach((d, i) => d.classList.toggle('on', i === W.view)); $$('.pane', el).forEach((x, i) => { x.inert = i !== W.view; }); }
const nextOpen = () => { const n = W.items.length; for (let j = 1; j < n; j++) { const k = (W.i + j) % n; if (!W.items[k].done && !W.items[k].skipped) return k; } return -1; };
const nextRow = () => { const k = nextOpen(); return `<button class="next" data-do="wView:1"><span>${k < 0 ? 'This is the last one' : `Next: ${esc(itemName(W.items[k]))}`}</span>${ic('chev', 'chev')}<span class="sr">Show the full list</span></button>`; };

function lifting(it) {
  const e = EX[it.ex]; const s = it.logged.length; const total = it.sets; const side = e.side ? ' each side' : '';
  const bar = `<div class="sets" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < s ? 'on' : ''}"></i>`).join('')}</div>`;
  const head = `<h2 class="title">${esc(e.name)}</h2>${total > 1 ? bar : ''}`;
  const foot = (b) => `<div class="bar" style="padding-bottom:6px">${b}</div>`;
  if (it.done || it.phase === 'end') {
    const hit = it.logged.length >= total && it.logged.every((v) => v >= it.n) && (it.kg || 0) >= (it.goalKg || 0);
    const race = e.race && it.logged.length; const up = hit && !it.grind ? nextOf(it) : null; const third = !hit && !it.skipped && !race && !e.dose && (S.miss[it.ex] || 0) + 1 >= 3;
    const text = it.skipped ? 'Skipped.' : race ? (it.logged[0] < it.n ? 'Faster than last time.' : 'Your best stays as it was.') : hit ? (it.grind ? 'Repeat this next time.' : up.kind === 'new' ? 'You have done all there is to do here with the weights you own.' : `Next time: ${esc(nextText(it))}.`) : third ? `That is ${Math.max(3, (S.miss[it.ex] || 0) + 1)} misses at this level.` : 'Repeat this next time.';
    const offer = up?.kind === 'new' ? link({ label: `Try ${EX[up.step.ex].name}`, sub: up.step.why || 'The next exercise on this path', act: `tryIt:${it.ex}` }) : third ? link({ label: 'Change something', sub: 'Go lighter, fewer reps, or swap', act: `stuck:${it.ex}` }) : '';
    return `<div class="body">${head}<div class="big"><p class="b" style="font-size:var(--t-1);line-height:1.15">${race ? mmss(it.logged[0]) : hit ? `All ${plural(total, 'set')} hit` : it.skipped ? 'Skipped' : 'Logged'}</p><p class="lede num">${it.kg ? `${it.kg} kg, ` : ''}${race ? `Last time ${mmss(it.n)}` : `${it.logged.join(', ')} ${UNIT[e.unit]}${side}`}</p>
      <p style="margin-top:18px">${text}</p>${offer || (hit && !race) ? `<ul class="list" style="margin-top:14px">${offer}${hit && !race ? `<li><button class="row" role="switch" aria-checked="${!!it.grind}" data-do="grind"><span class="g"><span>It was a grind</span><span class="sub">Stay at this level once more</span></span><span class="sw"></span></button></li>` : ''}</ul>` : ''}${it.logged.length ? '<button class="btn text" data-do="undo">Undo last set</button>' : ''}</div></div>${foot(`${nextRow()}<button class="btn main" data-do="wNext">${nextOpen() < 0 ? 'Finish' : 'Next exercise'}</button>`)}`;
  }
  if (it.phase === 'rest') {
    return `<div class="body">${head}<div class="big"><p class="lede">Rest</p><p class="clock" id="clock" role="timer">${mmss(left(it))}</p><div class="track" style="margin:16px 0"><i id="rbar" style="width:100%"></i></div>
      <p>Then set ${s + 1} of ${total}<span class="dim num">, ${it.kg ? `${it.kg} kg, ` : ''}${it.n} ${UNIT[e.unit]}${side}</span></p>${W.last != null && W.items[W.last] ? `<p class="sub num" style="margin-top:6px">Logged ${esc(W.items[W.last] === it ? '' : `${itemName(W.items[W.last])}, `)}${W.items[W.last].logged.at(-1)} ${UNIT[EX[W.items[W.last].ex].unit]}</p><button class="btn text" style="width:auto;padding-inline:0" data-do="undo">Undo set</button>` : ''}</div></div>${foot(`<div class="actions" style="margin:0 0 10px"><button class="btn" data-do="restAdd:-15" aria-label="15 seconds less">15 sec less</button><button class="btn" data-do="restAdd:15" aria-label="15 seconds more">15 sec more</button></div><button class="btn main" data-do="restEnd">Start set ${s + 1}</button>`)}`;
  }
  if (it.phase === 'count' || it.phase === 'hold') {
    return `<div class="body">${head}<div class="big"><p class="lede">${it.phase === 'count' ? 'Get ready' : e.race ? `Row. Beat ${mmss(it.n)}` : `Hold. Aim for ${it.n} sec`}</p><p class="clock" id="clock" role="timer">0:00</p></div></div>${foot(`<button class="btn main" data-do="holdStop">${it.phase === 'count' ? 'Start now' : 'Stop'}</button>`)}`;
  }
  const hold = e.unit === 'sec' && !it.held; const g = group(it); const bar1 = e.eq.includes('bb') && it.kg >= 20;
  return `<div class="body lift">${head}<p class="lede">${g.length > 1 ? `${g.length > 2 ? 'Circuit' : 'Superset'}, round ${s + 1} of ${total}. ` : total > 1 ? `Set ${s + 1} of ${total}. ` : ''}${esc(e.cue)}</p>${s === 0 && e.fig && e.fig !== it.ex ? fig(e.fig, 'mid', `Drawing of ${e.name}`) : ''}
    <div class="big">${it.kg ? `<div class="r"><button class="n" data-do="typeKg" aria-label="${it.kg} kg. Tap to choose">${it.kg}<small>kg</small></button>${stepper('weight', 'setKg')}</div>` : ''}
      <div class="r">${e.race ? `<p class="n">${mmss(it.val)}</p>` : `<button class="n" data-do="typeVal" aria-label="${it.val} ${UNIT[e.unit]}. Tap to type">${it.val}<small>${UNIT[e.unit]}</small></button>`}${stepper(UNIT[e.unit], 'setVal', { min: it.val <= 0 })}</div>${e.side ? '<p class="side">each side</p>' : ''}
      ${it.note ? `<p>${esc(it.note)}</p>` : ''}${bar1 ? `<p class="sub num">${plates(it.kg)}</p>${s === 0 && it.kg >= 40 ? '<button class="btn text" style="width:auto;padding-inline:0" data-do="wuSets">Warm-up sets</button>' : ''}` : ''}${it.last ? `<p class="sub num" style="margin-top:6px">Last time: ${esc(it.last)}</p>` : it.why ? `<p class="sub" style="margin-top:6px">${esc(it.why)}</p>` : ''}</div></div>
    ${foot(`${nextRow()}<button class="btn main" data-do="${hold ? 'holdStart' : 'logSet'}">${hold ? (e.race ? 'Start' : 'Start hold') : e.race ? 'Save time' : 'Log set'}</button>`)}`;
}

function timed(it) {
  const st = steps(it); const x = st[it.k]; const m = x.m && EX[x.m]; const n = st[it.k + 1];
  if (it.phase === 'end') return `<div class="body"><h2 class="title">${esc(itemName(it))}</h2><div class="big"><p class="b" style="font-size:var(--t-1)">${it.skipped ? 'Skipped' : 'Done'}</p></div></div><div class="bar">${nextRow()}<button class="btn main" data-do="wNext">${nextOpen() < 0 ? 'Finish' : 'Next exercise'}</button></div>`;
  const prog = it.iv ? (x.round ? `Round ${x.round} of ${it.iv[0]}` : target(it)) : `${esc(itemName(it))}, ${it.k + 1} of ${st.length}`;
  const running = !!it.end; it.span = x.sec || 1;
  const main = it.iv && !running ? ['Start', 'tGo'] : running ? [it.paused ? 'Carry on' : 'Pause', 'tPause'] : x.sec ? ['Start hold', 'tGo'] : ['Done', 'tNext'];
  return `<div class="body"><h2 class="title">${esc(it.iv ? itemName(it) : x.label)}</h2><p class="lede">${prog}</p>${m ? fig(m.fig, 'mid', `Drawing of ${m.name}`) : ''}
  <div class="big">${it.iv ? `<p class="b" style="font-size:var(--t-large);line-height:1.1">${x.label}</p>` : ''}
    ${x.sec ? `<p class="clock" id="clock" role="timer">${mmss(x.sec)}</p>${running ? '<div class="track" style="margin:16px 0"><i id="rbar" style="width:100%"></i></div>' : ''}` : `<p class="b" style="font-size:var(--t-large);line-height:1.1">${esc(x.dose)}</p>`}
    <p class="lede" style="margin-top:10px">${m ? esc(m.cue) + (x.sec ? ' Half the time each side.' : '') : n ? `Then ${n.label.toLowerCase()}, ${mmss(n.sec)}` : 'Last one'}</p></div></div>
  <div class="bar" style="padding-bottom:6px">${nextRow()}<div class="actions" style="margin:0"><button class="btn" data-do="tNext" ${main[1] === 'tNext' ? 'hidden' : ''}>Skip</button><button class="btn main" data-do="${main[1]}">${main[0]}</button></div></div>`;
}

function listPane() {
  const n = W.items.filter((x) => x.done).length;
  return `<div class="body block"><h2 class="title">${esc(W.name)}</h2><p class="lede">${n} of ${W.items.length} done</p><div style="height:8px"></div><ul class="list">${W.items.map((it, i) => `<li><button class="row" data-do="wJump:${i}" ${i === W.i ? 'aria-current="true"' : ''}><span class="g"><span class="${i === W.i ? 'b' : ''}">${esc(itemName(it))}</span><span class="sub num">${it.skipped ? 'Skipped' : it.logged.length ? `${it.kg ? `${it.kg} kg, ` : ''}${EX[it.ex].race ? mmss(it.logged[0]) : `${it.logged.join(', ')} ${UNIT[EX[it.ex].unit]}`}` : esc(target(it))}</span></span>${it.done && !it.skipped ? `${ic('check', 'tick')}<span class="sr">Done</span>` : i === W.i ? '<span class="v">Now</span>' : ''}</button></li>`).join('')}</ul></div>
  <div class="bar" style="padding-bottom:6px"><button class="btn" data-do="finishAsk">Finish workout</button></div>`;
}

/* ---------- actions ---------- */
function advance() { const k = nextOpen(); if (k < 0) return false; W.i = k; const it = cur(); if (it.phase === 'end') it.phase = 'ready'; return true; }
/** The items that share a superset or circuit with this one, itself included. */
const group = (it) => (it.grp ? W.items.filter((x) => x.grp === it.grp && !x.skipped) : [it]);
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
/** What to load on each end of a 20 kg bar. */
export function plates(kg) { let r = (kg - 20) / 2; if (r <= 0) return 'Just the 20 kg bar'; const out = []; for (const p of PLATES) while (r >= p - 0.001) { out.push(p); r -= p; } return `Each side: ${out.join(' + ')} kg`; }
function log(it, v) {
  W.last = W.items.indexOf(it); const g = group(it);
  if (g.length > 1) {
    it.logged.push(v); it.held = false; it.val = it.n; if (it.logged.length >= it.sets) { it.done = true; it.phase = 'end'; }
    const mate = g.find((x) => x.logged.length < it.logged.length && x.logged.length < x.sets);
    if (mate) { W.i = W.items.indexOf(mate); mate.phase = 'ready'; toast(`Straight to ${itemName(mate)}`); return; }
    const open = g.find((x) => x.logged.length < x.sets); if (open) { W.i = W.items.indexOf(open); open.phase = 'rest'; open.span = restOf(open); open.end = Date.now() + open.span * 1000; }
    return;
  }
  it.logged.push(v); it.held = false;
  if (it.logged.length >= it.sets) { it.done = true; it.phase = 'end'; } else { it.phase = 'rest'; it.span = restOf(it); it.end = Date.now() + it.span * 1000; it.val = it.n; }
}
on({
  logSet: () => { log(cur(), cur().val); refresh(); },
  setVal: (d) => { const it = cur(); const st = { sec: 5, m: 10 }[EX[it.ex].unit] || 1; it.val = Math.max(0, it.val + d * st); refresh(); },
  setKg: (d) => { const it = cur(); const k = stepKg(it.ex, it.kg, +d); if (k) { it.kg = k; refresh(); } else toast(EX[it.ex].load ? 'That is as light as it goes' : d > 0 ? 'That is your heaviest kettlebell' : 'That is your lightest kettlebell'); },
  undo: () => { const it = W.items[W.last] || cur(); if (!it.logged.length) return; cur().phase = cur().phase === 'rest' ? 'ready' : cur().phase; W.i = W.items.indexOf(it); it.val = it.logged.pop(); it.done = false; it.phase = 'ready'; it.grind = false; it.held = EX[it.ex].unit === 'sec'; W.last = it.logged.length ? W.i : null; refresh(); toast('Set undone. Change it and log it again.'); },
  typeVal: () => { const it = cur(); const e = EX[it.ex]; askNumber(e.name, it.val, UNIT[e.unit], (v) => { it.val = Math.round(v); refresh(); }); },
  typeKg: () => { const it = cur(); const e = EX[it.ex]; if (!e.load) sheet({ title: 'Kettlebell', body: () => `<ul class="list" role="radiogroup">${owned().map((k) => radio({ label: `${k} kg`, on: k === it.kg, act: `pickKg:${k}` })).join('')}</ul>` }); else askNumber(`${e.name}, weight`, it.kg, 'kg', (v) => { it.kg = v || it.kg; refresh(); }, { decimal: true }); },
  pickKg: (k) => { cur().kg = +k; closeSheet(); refresh(); },
  wuSets: () => { const it = cur(); const at = (p) => Math.max(20, Math.round((it.kg * p) / 2.5) * 2.5); sheet({ title: 'Warm-up sets', body: () => `<ul class="list">${[[20, 8], [at(0.5), 5], [at(0.7), 3], [at(0.85), 1]].map(([k, n]) => `<li><div class="row"><span class="g"><span class="num">${k} kg × ${n}</span><span class="sub num">${plates(k)}</span></span></div></li>`).join('')}</ul><p class="gf">Not logged. Rest as long as you like, then start your first set at ${it.kg} kg.</p>` }); },
  wRest: () => { const it = cur(); sheet({ title: 'Rest between sets', body: () => `<ul class="list" role="radiogroup">${[45, 60, 75, 90, 120, 150, 180].map((s) => radio({ label: mmss(s), on: restOf(it) === s, act: `setRest:${s}` })).join('')}</ul><p class="gf">For ${esc(EX[it.ex].name)} in this workout.</p>` }); },
  setRest: (s) => { cur().rest = +s; closeSheet(); refresh(); },
  holdStart: () => { const it = cur(); it.phase = 'count'; it.span = 5; it.end = Date.now() + 5000; refresh(); },
  holdStop: () => { const it = cur(); if (it.phase === 'count') { it.phase = 'hold'; it.from = Date.now(); } else { it.val = Math.round((Date.now() - it.from) / 1000); it.phase = 'ready'; it.held = true; } refresh(); },
  restAdd: (d) => { const it = cur(); it.end = Math.max(Date.now() + 1000, it.end + d * 1000); it.span = Math.max(it.span, left(it)); beat(); },
  restEnd: () => { cur().phase = 'ready'; refresh(); },
  grind: () => { cur().grind = !cur().grind; refresh(); },
  wNext: () => { if (!advance()) finish(); refresh(); },
  wView: (v) => { const p = $('.pager'); p.scrollTo({ left: v * p.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  wJump: (i) => { W.i = +i; const it = cur(); if (it.skipped) { it.skipped = false; it.done = false; it.phase = 'ready'; } W.view = 0; refresh(); },
  tGo: () => { const it = cur(); it.on = true; go(it, it.k); refresh(); }, tNext: () => { const it = cur(); it.on = false; const live = it.iv && it.end; go(it, it.k + 1); if (it.iv && !live) it.end = null; refresh(); },
  tPause: () => { const it = cur(); if (it.paused) { it.end = Date.now() + it.paused * 1000; it.paused = null; } else it.paused = left(it) || 1; refresh(); },
  wMenu: () => { const it = cur(); menu(itemName(it), [...(isTimed(it) || it.done ? [] : [['Swap exercise', 'wSwap'], ['Add a set', 'wAddSet'], ['Rest between sets', 'wRest', '', mmss(restOf(it))]]), ...(!isTimed(it) && it.logged.length ? [['Undo last set', 'undo']] : []), ['Skip this', 'wSkip'], ['Something hurts', 'pain'], ['All exercises', 'wView:1']]); },
  wSwap: () => { openSwap(cur().ex, W.items.filter((x) => x.ex).map((x) => x.ex), (to, scope) => { const it = cur(); swapItem(it, to); Object.assign(it, { val: it.n, goalKg: it.kg, logged: [], phase: 'ready' }); if (scope === 'always') { const s = slot(W.id); if (s) swapItem(s.items[W.i], to); } }); },
  wAddSet: () => { cur().sets += 1; refresh(); },
  wSkip: () => { const it = cur(); it.skipped = true; it.done = true; it.phase = 'end'; if (!advance()) finish(); refresh(); },
  pain: () => ask('Stop this exercise', 'We will note it in your log. If the pain is sharp or does not settle, end here and get it checked.', [...(isTimed(cur()) ? [] : [['Swap it', 'wSwap', 'main']]), ['Skip it', 'wSkip'], ['End workout', 'finishNow', 'danger'], ['Cancel', null]]),
  leave: () => (W.over ? run2() : ask('Leave the workout?', 'What you have logged is kept. Carry on from Today.', [['Keep going', null, 'main'], ['Leave', 'leaveNow']])),
  leaveNow: () => { clearInterval(tick); closeFull(); },
  finishAsk: () => { const n = W.items.filter((x) => !x.done).length; if (!n) { finish(); refresh(); } else ask('Finish now?', `${plural(n, 'exercise')} not done. They stay at the same level next time.`, [['Finish', 'finishNow', 'main'], ['Keep going', null]]); },
  finishNow: () => { finish(); refresh(); }, finishDone: () => run2(),
});
function finish() { W.over = true; W.took = Math.max(1, Math.round((Date.now() - W.t0) / 60000)); clearInterval(tick); }

function summary(el) {
  const lifts = W.items.filter((it) => !it.r && !it.iv && it.logged.length); const timedDone = W.items.filter((it) => (it.r || it.iv) && it.done && !it.skipped);
  const ups = lifts.map((it) => { const hit = it.logged.length >= it.sets && it.logged.every((v) => v >= it.n) && !it.grind; const r = hit && !EX[it.ex].race ? nextOf(it) : null; const third = !hit && !EX[it.ex].race && (S.miss[it.ex] || 0) >= 2; return [EX[it.ex].name, EX[it.ex].race ? `${mmss(it.logged[0])}, last time ${mmss(it.n)}` : hit ? nextText(it) : third ? 'third miss at this level' : 'repeat this level', r?.kind === 'new' ? `tryIt:${it.ex}` : third ? `stuck:${it.ex}` : '']; });
  const sets = lifts.reduce((a, it) => a + it.logged.length, 0);
  el.innerHTML = `<header class="nav"></header><div class="body"><h1 class="large">Workout done</h1><p class="lede">${esc(W.name)}, ${W.took} min${sets ? `, ${plural(sets, 'set')}` : ''}</p>
  ${ups.length ? `<h3 class="sec">Next time</h3><ul class="list">${ups.map(([a, b, act]) => (act ? link({ label: a, sub: b[0].toUpperCase() + b.slice(1), act }) : `<li><div class="row"><span class="g"><span>${esc(a)}</span><span class="sub num">${esc(b[0].toUpperCase() + b.slice(1))}</span></span></div></li>`)).join('')}</ul>` : ''}
  ${timedDone.length ? `<h3 class="sec">Also done</h3><ul class="list">${timedDone.map((it) => `<li><div class="row"><span class="g">${esc(itemName(it))}</span>${ic('check', 'tick')}</div></li>`).join('')}</ul>` : ''}
  ${!ups.length && !timedDone.length ? '<p style="margin-top:20px">Nothing was logged, so your plan has not changed.</p>' : ''}
  <h3 class="sec"><label for="wnote">Note</label></h3><div class="search"><input id="wnote" placeholder="How it felt"></div></div><div class="bar"><button class="btn main" data-do="finishDone">Done</button></div>`;
}
/** Every finished session is kept: a planned one in its day, anything else as an extra on today. */
function run2() {
  const any = W.items.some((it) => it.done && !it.skipped) || W.items.some((it) => it.logged.length); const planned = ['made', 'own', 'retest'].includes(W.id) ? null : slot(W.id); let s = planned;
  if (any) {
    if (!s) { const d = slot(S.today); s = { id: `x${S.extra.length}`, name: W.name, day: d.day, dow: d.dow, extra: true, kind: kindOf(W.items), items: [] }; S.extra.push(s); }
    for (const it of W.items) if (it.ex && !it.iv && it.logged.length) record(it);
    s.items = W.items.filter((it) => it.r || it.iv || it.logged.length || !it.done).map((it) => { const keep = structuredClone(it); delete keep.steps; const hit = it.logged.length >= it.sets && it.logged.every((v) => v >= it.n) && !it.grind; const nt = it.logged.length && !EX[it.ex].race ? nextText(it) : ''; return { ...keep, got: it.logged.length ? it.logged : it.done && !it.skipped ? 1 : (it.r || it.iv) ? undefined : [0], next: nt ? (hit ? (nt.startsWith('ready') ? 'Ready for the next exercise' : `Next time ${nt}`) : 'Repeat next time') : '' }; });
    s.status = 'done'; s.moved = null; s.doneOn = 'today'; s.took = W.took;
    const b = S.balance.find(([n]) => n === s.kind); if (b) { b[1] = Math.min(b[2], b[1] + 1); if (b[2] > 1) b[3] = `${b[1]} of ${b[2]} ${b[0] === 'Mobility' ? 'finishers' : 'sessions'}`; else b[3] = 'Done'; }
  }
  if (planned) S.sel = s.id in { mon: 1, tue: 1, wed: 1, thu: 1, fri: 1, sat: 1, sun: 1 } ? s.id : S.sel; else if (any) S.sel = S.today; S.active = null; W = null; closeFull();
}
const kindOf = (l) => (l.some((x) => x.iv) ? 'VO2 max' : l.some((x) => x.ex && EX[x.ex].pattern !== 'Cardio') ? 'Strength' : l.some((x) => x.ex) ? 'Endurance' : 'Mobility');
