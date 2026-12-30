// Workout mode: one exercise at a time, the full list a swipe away.
import { EX, ROUTINES, KB_SIZES } from './data.js';
import { S, slot } from './state.js';
import { $, $$, on, more, openFull, closeFull, fullEl, refresh, menu, ask, toast, esc, ic, fig, itemName, target, stepper, mmss, plural, closeSheet } from './ui.js';
import { openSwap, swapItem } from './today.js';

let W = null; let tick = null;
const UNIT = { reps: 'reps', sec: 'sec', m: 'metres', min: 'min', rounds: 'rounds' };
const cur = () => W.items[W.i];
const REST = 75;

export function startWorkout({ id, name, items }) {
  if (W && W.id === id) { openFull({ label: 'Workout', render }); run(); return; }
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
  if (k >= st.length) { it.done = true; it.phase = 'end'; W.items.indexOf(it) === W.i && advance(); return; }
  it.k = Math.max(0, k); it.end = st[it.k].sec && (it.iv || it.on) ? Date.now() + st[it.k].sec * 1000 : null; it.paused = null;
}
function beat() {
  if (!W || !fullEl()) return;
  const c = $('#elapsed'); if (c) c.textContent = mmss((Date.now() - W.t0) / 1000);
  const it = cur(); if (!it) return;
  if (isTimed(it) && it.end && !it.paused && left(it) <= 0) { if (it.r) it.on = false; go(it, it.k + 1); refresh(); return; }
  if (it.phase === 'rest' && left(it) <= 0) { it.phase = 'ready'; refresh(); toast('Rest over'); return; }
  if (it.phase === 'count' && left(it) <= 0) { it.phase = 'hold'; it.from = Date.now(); refresh(); return; }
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
    const text = it.skipped ? 'Skipped.' : hit ? (it.grind ? 'Repeat this next time.' : `Next time: ${esc(nextStep(it))}.`) : 'Repeat this next time.';
    return `<div class="body">${head}<div class="big"><p class="b" style="font-size:var(--t-1);line-height:1.15">${hit ? `All ${plural(total, 'set')} hit` : it.skipped ? 'Skipped' : 'Logged'}</p><p class="lede num">${it.kg ? `${it.kg} kg, ` : ''}${it.logged.join(', ')} ${UNIT[e.unit]}${side}</p>
      <p style="margin-top:18px">${text}</p>${hit ? `<ul class="list" style="margin-top:14px"><li><button class="row" role="switch" aria-checked="${!!it.grind}" data-do="grind"><span class="g"><span>It was a grind</span><span class="sub">Stay at this level once more</span></span><span class="sw"></span></button></li></ul>` : ''}</div></div>${foot(`${nextRow()}<button class="btn main" data-do="wNext">${nextOpen() < 0 ? 'Finish' : 'Next exercise'}</button>`)}`;
  }
  if (it.phase === 'rest') {
    return `<div class="body">${head}<div class="big"><p class="lede">Rest</p><p class="clock" id="clock" role="timer">${mmss(left(it))}</p><div class="track" style="margin:16px 0"><i id="rbar" style="width:100%"></i></div>
      <p>Then set ${s + 1} of ${total}<span class="dim num">, ${it.kg ? `${it.kg} kg, ` : ''}${it.n} ${UNIT[e.unit]}${side}</span></p></div></div>${foot(`<div class="actions" style="margin:0 0 10px"><button class="btn" data-do="restAdd:-15" aria-label="15 seconds less">15 sec less</button><button class="btn" data-do="restAdd:15" aria-label="15 seconds more">15 sec more</button></div><button class="btn main" data-do="restEnd">Start set ${s + 1}</button>`)}`;
  }
  if (it.phase === 'count' || it.phase === 'hold') {
    return `<div class="body">${head}<div class="big"><p class="lede">${it.phase === 'count' ? 'Get ready' : `Hold. Aim for ${it.n} sec`}</p><p class="clock" id="clock" role="timer">0:00</p></div></div>${foot(`<button class="btn main" data-do="holdStop">${it.phase === 'count' ? 'Start now' : 'Stop'}</button>`)}`;
  }
  const hold = e.unit === 'sec' && !it.held;
  return `<div class="body lift">${head}<p class="lede">${total > 1 ? `Set ${s + 1} of ${total}. ` : ''}${esc(e.cue)}</p>${s === 0 && e.fig && e.fig !== it.ex ? fig(e.fig, 'mid', `Drawing of ${e.name}`) : ''}
    <div class="big">${it.kg ? `<div class="r"><p class="n">${it.kg}<small>kg</small></p>${stepper('weight', 'setKg')}</div>` : ''}
      <div class="r"><p class="n">${it.val}<small>${UNIT[e.unit]}</small></p>${stepper(UNIT[e.unit], 'setVal', { min: it.val <= 0 })}</div>${e.side ? '<p class="side">each side</p>' : ''}
      ${it.note ? `<p>${esc(it.note)}</p>` : ''}${it.last ? `<p class="sub num" style="margin-top:6px">Last time: ${esc(it.last)}</p>` : it.why ? `<p class="sub" style="margin-top:6px">${esc(it.why)}</p>` : ''}</div></div>
    ${foot(`${nextRow()}<button class="btn main" data-do="${hold ? 'holdStart' : 'logSet'}">${hold ? 'Start hold' : 'Log set'}</button>`)}`;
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
  return `<div class="body block"><h2 class="title">${esc(W.name)}</h2><p class="lede">${n} of ${W.items.length} done</p><div style="height:8px"></div><ul class="list">${W.items.map((it, i) => `<li><button class="row" data-do="wJump:${i}" ${i === W.i ? 'aria-current="true"' : ''}><span class="g"><span class="${i === W.i ? 'b' : ''}">${esc(itemName(it))}</span><span class="sub num">${it.skipped ? 'Skipped' : it.logged.length ? `${it.kg ? `${it.kg} kg, ` : ''}${it.logged.join(', ')} ${UNIT[EX[it.ex].unit]}` : esc(target(it))}</span></span>${it.done && !it.skipped ? `${ic('check', 'tick')}<span class="sr">Done</span>` : i === W.i ? '<span class="v">Now</span>' : ''}</button></li>`).join('')}</ul></div>
  <div class="bar" style="padding-bottom:6px"><button class="btn" data-do="finishAsk">Finish workout</button></div>`;
}

/** What the current app's ladder would give next. Simplified for the prototype. */
export function nextStep(it) {
  const e = EX[it.ex]; const T = { row: 10, goblet: 10, deadlift: 10, scap: 10, negs: 5, bandpu: 5, press: 8, swing: 20 }[it.ex]; const u = { sec: 'sec', m: 'm', rounds: 'rounds', min: 'min' }[e.unit] || 'reps';
  const own = Object.keys(S.bells).filter((k) => S.bells[k]).map(Number).sort((a, b) => a - b);
  const kg = it.kg ? `${it.kg} kg, ` : '';
  if (e.unit === 'sec') return `beat ${Math.max(...it.logged)} sec`;
  if (e.unit === 'm') return it.n < 50 ? `${kg}${it.n + 10} m` : `${own.find((b) => b > it.kg) || it.kg} kg, 30 m`;
  if (e.unit === 'min') return `${it.n + 2} min`;
  if (T && it.n >= T) { const up = own.find((b) => b > it.kg); return it.kg ? (up ? `${up} kg` : `${kg}hold here`) : 'the next level'; }
  return `${kg}${it.n + (it.ex === 'swing' ? 5 : 1)} ${u}`;
}

/* ---------- actions ---------- */
function advance() { const k = nextOpen(); if (k < 0) return false; W.i = k; const it = cur(); if (it.phase === 'end') it.phase = 'ready'; return true; }
function log(it, v) {
  it.logged.push(v); it.held = false;
  if (it.logged.length >= it.sets) { it.done = true; it.phase = 'end'; } else { it.phase = 'rest'; it.span = REST; it.end = Date.now() + REST * 1000; it.val = it.n; }
}
on({
  logSet: () => { log(cur(), cur().val); refresh(); },
  setVal: (d) => { const it = cur(); const st = { sec: 5, m: 10 }[EX[it.ex].unit] || 1; it.val = Math.max(0, it.val + d * st); refresh(); },
  setKg: (d) => { const it = cur(); const own = KB_SIZES.filter((k) => S.bells[k]); const k = own[own.indexOf(it.kg) + +d]; if (k) { it.kg = k; refresh(); } else toast(d > 0 ? 'That is your heaviest kettlebell' : 'That is your lightest kettlebell'); },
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
  wMenu: () => { const it = cur(); menu(itemName(it), [...(isTimed(it) || it.done ? [] : [['Swap exercise', 'wSwap'], ['Add a set', 'wAddSet']]), ['Skip this', 'wSkip'], ['Something hurts', 'pain'], ['All exercises', 'wView:1']]); },
  wSwap: () => { openSwap(cur().ex, W.items.filter((x) => x.ex).map((x) => x.ex), (to, scope) => { const it = cur(); swapItem(it, to); const e = EX[to]; Object.assign(it, { sets: e.sets, n: e.n, val: e.n, kg: e.kg, goalKg: e.kg, logged: [], phase: 'ready' }); if (scope === 'always') { const s = slot(W.id); if (s) swapItem(s.items[W.i], to); } }); },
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
  const ups = lifts.map((it) => { const hit = it.logged.length >= it.sets && it.logged.every((v) => v >= it.n) && !it.grind; return [EX[it.ex].name, hit ? nextStep(it) : 'repeat this level']; });
  const sets = lifts.reduce((a, it) => a + it.logged.length, 0);
  el.innerHTML = `<header class="nav"></header><div class="body"><h1 class="large">Workout done</h1><p class="lede">${esc(W.name)}, ${W.took} min${sets ? `, ${plural(sets, 'set')}` : ''}</p>
  ${ups.length ? `<h3 class="sec">Next time</h3><ul class="list">${ups.map(([a, b]) => `<li><div class="row"><span class="g"><span>${esc(a)}</span><span class="sub num">${esc(b[0].toUpperCase() + b.slice(1))}</span></span></div></li>`).join('')}</ul>` : ''}
  ${timedDone.length ? `<h3 class="sec">Also done</h3><ul class="list">${timedDone.map((it) => `<li><div class="row"><span class="g">${esc(itemName(it))}</span>${ic('check', 'tick')}</div></li>`).join('')}</ul>` : ''}
  ${!ups.length && !timedDone.length ? '<p style="margin-top:20px">Nothing was logged, so your plan has not changed.</p>' : ''}
  <h3 class="sec"><label for="wnote">Note</label></h3><div class="search"><input id="wnote" placeholder="How it felt"></div></div><div class="bar"><button class="btn main" data-do="finishDone">Done</button></div>`;
}
function run2() {
  const s = slot(W.id); const any = W.items.some((it) => it.done && !it.skipped) || W.items.some((it) => it.logged.length);
  if (s && any) {
    s.items = W.items.filter((it) => it.r || it.iv || it.logged.length || !it.done).map((it) => { const keep = structuredClone(it); delete keep.steps; const hit = it.logged.length >= it.sets && it.logged.every((v) => v >= it.n) && !it.grind; return { ...keep, got: it.logged.length ? it.logged : it.done && !it.skipped ? 1 : (it.r || it.iv) ? undefined : [0], next: it.logged.length ? (hit ? `Next time ${nextStep(it)}` : 'Repeat next time') : '' }; });
    s.status = 'done'; s.moved = null; s.doneOn = 'today'; s.took = W.took;
    const b = S.balance.find(([n]) => n === s.kind); if (b) { b[1] = Math.min(b[2], b[1] + 1); if (b[2] > 1) b[3] = `${b[1]} of ${b[2]} sessions`; else b[3] = 'Done'; }
  }
  if (s) S.sel = s.id; S.active = null; W = null; closeFull();
}
