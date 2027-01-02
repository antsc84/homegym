import { redoWeeks } from './plan.js';
// Workout mode: one exercise at a time, the full list a swipe away.
import { EX, ROUTINES, restOf } from './data.js';
import { S, slot, stepKg } from './state.js';
import { $, $$, on, more, openFull, closeFull, fullEl, refresh, menu, sheet, ask, askNumber, amount, toast, esc, ic, fig, radio, itemName, target, stepper, mmss, plural, closeSheet, covered } from './ui.js';
import { nextOf, nextText, owned, tips } from './paths.js';
import { record, tipRow } from './progress.js';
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
  arrive(10); S.active = id; openFull({ label: 'Workout', render }); run();
}
export const peek = () => W;
const run = () => { W.at = Date.now(); clearInterval(tick); tick = setInterval(beat, 250); };

/* ---------- timed parts ---------- */
const left = (it) => Math.max(0, it.end - Date.now()) / 1000;
/** Steps of a timed item: [label, seconds|null, detail, hard?] */
function steps(it) {
  if (it.steps) return it.steps;
  if (it.r) {
    const mv = ROUTINES[it.r].moves; it.steps = mv.flatMap((m, mi) => { const d = EX[m].dose; const x = { m, mi, label: EX[m].name, dose: d }; if (typeof d !== 'number') return [x]; const p = m === 'slant-board-calf-stretch' ? ['Knees straight', 'Knees bent'] : ['First side', 'Second side']; return p.map((part) => ({ ...x, sec: d, part })); });
    const reps = it.steps.filter((x) => !x.sec); const pace = Math.min(60, Math.max(30, (ROUTINES[it.r].min * 60 - it.steps.reduce((t, x) => t + 5 + (x.sec || 0), 0)) / (reps.length || 1))); reps.forEach((x) => { x.pace = Math.round(pace / 5) * 5; });
  }
  else { const [n, h, e] = it.iv; it.steps = [{ label: 'Get ready', sec: 10 }]; for (let i = 0; i < n; i++) it.steps.push({ label: 'Hard', sec: h, round: i + 1 }, { label: 'Easy', sec: e, round: i + 1 }); }
  return it.steps;
}
const isTimed = (it) => !!(it.r || it.iv);
/** Shows one step. Warm-ups and stretches start themselves after a few seconds to get into place. */
function go(it, k, lead = 5) {
  const st = steps(it); it.paused = null; it.lead = 0;
  if (k >= st.length) { it.done = true; it.phase = 'end'; it.end = null; if (W.items.indexOf(it) === W.i && !advance() && S.auto) finish(); return; }
  it.k = Math.max(0, k); const x = st[it.k];
  if (it.r && S.auto) { it.lead = lead; it.end = Date.now() + lead * 1000; } else it.end = x.sec && (it.iv || it.on) ? Date.now() + x.sec * 1000 : null;
}
/** Runs when an exercise comes on screen. */
function arrive(lead = 5) { const it = cur(); it.next = null; if (it.r && S.auto && !it.done && !it.end && !it.paused) go(it, it.k, lead); }
/** Stops the clock when you go somewhere else. */
function halt(it) { it.next = null; if (isTimed(it) && it.end && !it.paused) it.paused = left(it) || 1; if (['count', 'hold'].includes(it.phase)) it.phase = 'ready'; }
/** Strength holds log themselves at the target. Retests do not: there you go for your best. */
const selfHold = (it) => S.auto && W.id !== 'retest' && EX[it.ex]?.unit === 'sec' && !EX[it.ex].race;
const getReady = (it) => { it.phase = 'count'; it.aim = it.val; it.span = 5; it.end = Date.now() + 5000; };
const nextSet = (it) => { if (selfHold(it)) getReady(it); else it.phase = 'ready'; };
const STAY = 10;
function beat() {
  if (!W || !fullEl()) return;
  const now = Date.now(); const gap = now - W.at; W.at = now;
  const c = $('#elapsed'); if (c) c.textContent = mmss((now - W.t0) / 1000);
  const it = cur(); if (!it) return;
  if (it.r && it.end && !it.paused && covered()) { it.end += gap; return; }
  if (it.phase === 'end') { if (!it.next) return; if (W.view || covered()) it.next = now + STAY * 1000; const s = Math.ceil((it.next - now) / 1000); if (s <= 0) { if (!advance()) finish(); refresh(); return; } const d = $('#cd'); if (d) d.textContent = s; return; }
  if (isTimed(it) && it.end && !it.paused && left(it) <= 0) {
    const x = steps(it)[it.k]; if (it.lead) { it.lead = 0; it.end = now + (x.sec || x.pace) * 1000; beep(1); refresh(); return; }
    const nx = steps(it)[it.k + 1]; beep(nx?.label === 'Hard' ? 3 : 2, nx?.label === 'Easy' ? 660 : 880); if (it.r) it.on = false; go(it, it.k + 1); refresh(); return;
  }
  if (it.phase === 'rest' && left(it) <= 0) { nextSet(it); beep(); refresh(); toast('Rest over'); return; }
  if (it.phase === 'count' && left(it) <= 0) { it.phase = 'hold'; it.from = now; beep(1); refresh(); return; }
  if (it.phase === 'hold' && selfHold(it) && now - it.from >= it.aim * 1000) { beep(); if (EX[it.ex].side && !it.half) { it.half = true; const { aim } = it; getReady(it); it.aim = aim; } else { it.half = false; log(it, it.aim); } refresh(); return; }
  const k = $('#clock'); if (!k || (isTimed(it) && !it.end)) return;
  const s = it.phase === 'hold' ? (now - it.from) / 1000 : it.paused ? it.paused : left(it);
  k.textContent = it.phase === 'hold' ? mmss(s) : mmss(Math.ceil(s));
  const b = $('#rbar'); if (b) b.style.width = `${Math.min(100, (100 * s) / it.span)}%`;
}

/* ---------- drawing the screen ---------- */
/** Redrawing under a finger cancels the swipe, so timers wait until it lifts. */
let finger = false; let late = false;
document.addEventListener('touchstart', (e) => { finger = !!e.target.closest?.('.pager'); }, { passive: true, capture: true });
for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, (e) => { if (e.touches.length) return; finger = false; if (late) setTimeout(() => { if (late && !finger && W) refresh(); }, 350); }, { passive: true, capture: true });
function render(el) {
  if (!W) return; if (finger && $('.pager', el)) { late = true; return; } late = false; if (W.over) return summary(el);
  const at = W.drawn === W.view ? $('.pager', el)?.scrollLeft : null; const keep = $$('.pane .body', el).map((b) => b.scrollTop); const it = cur();
  el.innerHTML = `<header class="nav"><div class="side" style="min-width:${undoable() ? 92 : 44}px"><button class="ib plain" data-do="leave" aria-label="Leave workout">${ic('x')}</button></div><div class="t always num"><span class="sr">Time so far </span><span id="elapsed">${mmss((Date.now() - W.t0) / 1000)}</span></div><div class="side">${undoable() ? `<button class="ib plain" data-do="undo" aria-label="Undo last set, ${esc(itemName(W.items[W.last]))}">${ic('undo')}</button>` : ''}<button class="ib plain" data-do="wMenu" aria-label="More">${ic('more')}</button></div></header>
  <div class="pager" tabindex="-1"><section class="pane" aria-label="Current exercise">${isTimed(it) ? timed(it) : lifting(it)}</section><section class="pane" aria-label="All exercises">${listPane()}</section></div>
  <div class="dots" aria-hidden="true" style="margin-bottom:calc(var(--safe-b) + 10px)"><i></i><i></i></div>`;
  const p = $('.pager', el); p.scrollLeft = at ?? W.view * p.clientWidth; W.drawn = W.view; dots(el);
  $$('.pane .body', el).forEach((b, i) => { b.scrollTop = i ? keep[i] || 0 : 0; more(b.parentElement); b.addEventListener('scroll', () => more(b.parentElement), { passive: true }); });
  p.addEventListener('scroll', () => { const v = Math.round(p.scrollLeft / p.clientWidth); if (v !== W.view) { W.view = W.drawn = v; dots(el); } }, { passive: true });
  beat();
}
function dots(el) { $$('.dots i', el).forEach((d, i) => d.classList.toggle('on', i === W.view)); $$('.pane', el).forEach((x, i) => { x.inert = i !== W.view; }); }
const undoable = () => W.last != null && !!W.items[W.last]?.logged.length;
const nextOpen = () => { const n = W.items.length; for (let j = 1; j < n; j++) { const k = (W.i + j) % n; if (!W.items[k].done && !W.items[k].skipped) return k; } return -1; };
const nextRow = () => { const k = nextOpen(); return `<button class="next" data-do="wView:1"><span>${k < 0 ? 'This is the last one' : `Next: ${esc(itemName(W.items[k]))}`}</span>${ic('chev', 'chev')}<span class="sr">Show the full list</span></button>`; };

function lifting(it) {
  const e = EX[it.ex]; const s = it.logged.length; const total = it.sets; const side = e.side ? ' each side' : '';
  const bar = `<div class="sets" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < s ? 'on' : ''}"></i>`).join('')}</div>`;
  const head = `<h2 class="title">${esc(e.name)}</h2>${total > 1 ? bar : ''}`;
  const foot = (b) => `<div class="bar" style="padding-bottom:6px">${b}</div>`;
  if (it.done || it.phase === 'end') {
    const hit = it.logged.length >= total && it.logged.every((v) => v >= it.n) && (it.kg || 0) >= (it.goalKg || 0);
    const race = e.race && it.logged.length; const up = hit && !it.grind ? nextOf(it) : null; const third = !hit && !it.skipped && !race && !e.dose && (S.miss[it.ex] || 0) + 1 >= 3; const end = nextOpen() < 0;
    const text = it.skipped ? 'Skipped.' : race ? (it.logged[0] < it.n ? 'Faster than last time.' : 'Your best stays as it was.') : hit ? (it.grind ? 'Repeat this next time.' : up.kind === 'new' ? 'You have done all there is to do here with the weights you own.' : `Next time: ${esc(nextText(it))}.`) : third ? `That is ${Math.max(3, (S.miss[it.ex] || 0) + 1)} misses at this level.` : 'Repeat this next time.';
    return `<div class="body">${head}<div class="big"><p class="b" style="font-size:var(--t-1);line-height:1.15">${race ? mmss(it.logged[0]) : hit ? `All ${plural(total, 'set')} hit` : it.skipped ? 'Skipped' : 'Logged'}</p><p class="lede num">${it.kg ? `${it.kg} kg, ` : ''}${race ? `Last time ${mmss(it.n)}` : `${it.logged.join(', ')} ${UNIT[e.unit]}${side}`}</p>
      <p style="margin-top:18px">${text}</p>${hit && !race ? `<ul class="list" style="margin-top:14px"><li><button class="row" role="switch" aria-checked="${!!it.grind}" data-do="grind"><span class="g"><span>It was a grind</span><span class="sub">Stay at this level once more</span></span><span class="sw"></span></button></li></ul>` : ''}</div></div>${foot(`${nextRow()}${it.next ? `<div class="actions" style="margin:0"><button class="btn" data-do="stay">Wait</button><button class="btn main" data-do="wNext" aria-label="${end ? 'Finish' : 'Next exercise'}"><span class="num">${end ? 'Finish' : 'Next'} in <span id="cd">${Math.max(1, Math.ceil((it.next - Date.now()) / 1000))}</span></span></button></div>` : `<button class="btn main" data-do="wNext">${end ? 'Finish' : 'Next exercise'}</button>`}`)}`;
  }
  if (it.phase === 'rest') {
    return `<div class="body">${head}<div class="big"><p class="lede">Rest</p><p class="clock" id="clock" role="timer">${mmss(left(it))}</p><div class="track" style="margin:16px 0"><i id="rbar" style="width:100%"></i></div>
      <p>Then set ${s + 1} of ${total}<span class="dim num">, ${it.kg ? `${it.kg} kg, ` : ''}${it.n} ${UNIT[e.unit]}${side}</span></p>${W.last != null && W.items[W.last] ? `<p class="sub num" style="margin-top:6px">Logged ${esc(W.items[W.last] === it ? '' : `${itemName(W.items[W.last])}, `)}${W.items[W.last].logged.at(-1)} ${UNIT[EX[W.items[W.last].ex].unit]}</p>` : ''}</div></div>${foot(`<div class="actions" style="margin:0 0 10px"><button class="btn" data-do="restAdd:-15" aria-label="15 seconds less">15 sec less</button><button class="btn" data-do="restAdd:15" aria-label="15 seconds more">15 sec more</button></div><button class="btn main" data-do="restEnd">Start set ${s + 1}</button>`)}`;
  }
  if (it.phase === 'count' || it.phase === 'hold') {
    return `<div class="body">${head}<div class="big"><p class="lede">${it.phase === 'count' ? (it.half ? 'Switch sides' : 'Get ready') : e.race ? `Row. Beat ${mmss(it.n)}` : `Hold${it.half ? ', second side' : e.side && selfHold(it) ? ', first side' : ''}. ${selfHold(it) ? `Logs itself at ${it.aim} sec` : `Aim for ${it.n} sec`}`}</p><p class="clock" id="clock" role="timer">0:00</p></div></div>${foot(`<button class="btn main" data-do="holdStop">${it.phase === 'count' ? 'Start now' : 'Stop'}</button>`)}`;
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
  const prog = it.iv ? (x.round ? `Round ${x.round} of ${it.iv[0]}` : target(it)) : `${esc(itemName(it))}, ${x.mi + 1} of ${ROUTINES[it.r].moves.length}`;
  const running = !!it.end; it.span = it.lead || x.sec || x.pace || 1; const say = (t) => `<p class="b" style="font-size:var(--t-large);line-height:1.1">${esc(t)}</p>`; const dose = x.sec ? `${x.part}, ${x.sec} sec` : x.dose;
  const main = it.iv && !running ? ['Start', 'tGo'] : running ? [it.paused ? 'Carry on' : 'Pause', 'tPause'] : x.sec ? ['Start hold', 'tGo'] : ['Done', 'tNext'];
  const track = running ? '<div class="track" style="margin:16px 0"><i id="rbar" style="width:100%"></i></div>' : '';
  const clock = `<p class="clock" id="clock" role="timer">${mmss(running ? Math.ceil(it.paused || left(it)) : x.sec)}</p>${track}`;
  const mid = it.iv ? say(x.label) + clock : it.lead ? say(x.part && steps(it)[it.k - 1]?.m === x.m ? (x.part === 'Second side' ? 'Switch sides' : x.part) : 'Get ready') + clock + `<p>${esc(dose)}</p>` : x.sec ? say(x.part) + clock : `${say(x.dose)}${track}${running ? '<p class="sub num">Moves on in <span id="clock"></span></p>' : ''}`;
  const side = (a, i, l) => `<button class="ib disc" data-do="${a}" aria-label="${l}">${ic(i)}</button>`; const ends = running || (it.r && main[1] !== 'tNext');
  return `<div class="body"><h2 class="title">${esc(it.iv ? itemName(it) : x.label)}</h2><p class="lede">${prog}</p>${m ? fig(m.fig, 'mid', `Drawing of ${m.name}`) : ''}
  <div class="big">${mid}<p class="lede" style="margin-top:10px">${m ? esc(m.cue) : n ? `Then ${n.label.toLowerCase()}, ${mmss(n.sec)}` : 'Last one'}</p></div></div>
  <div class="bar" style="padding-bottom:6px">${nextRow()}<div class="actions transport" style="margin:0">${ends ? side('tPrev', 'prev', it.iv ? 'Back' : 'Previous move') : ''}<button class="btn main" data-do="${main[1]}">${main[0]}</button>${ends ? side('tNext', 'next', it.iv ? 'Skip ahead' : 'Next move') : ''}</div></div>`;
}

function listPane() {
  const n = W.items.filter((x) => x.done).length;
  return `<div class="body block"><h2 class="title">${esc(W.name)}</h2><p class="lede">${n} of ${W.items.length} done</p><div style="height:8px"></div><ul class="list">${W.items.map((it, i) => `<li><button class="row" data-do="wJump:${i}" ${i === W.i ? 'aria-current="true"' : ''}><span class="g"><span class="${i === W.i ? 'b' : ''}">${esc(itemName(it))}</span><span class="sub num">${it.skipped ? 'Skipped' : it.logged.length ? `${it.kg ? `${it.kg} kg, ` : ''}${EX[it.ex].race ? mmss(it.logged[0]) : `${it.logged.join(', ')} ${UNIT[EX[it.ex].unit]}`}` : esc(target(it))}</span></span>${it.done && !it.skipped ? `${ic('check', 'tick')}<span class="sr">Done</span>` : i === W.i ? '<span class="v">Now</span>' : ''}</button></li>`).join('')}</ul></div>
  <div class="bar" style="padding-bottom:6px"><button class="btn" data-do="finishAsk">Finish workout</button></div>`;
}

/* ---------- actions ---------- */
function advance() { const k = nextOpen(); if (k < 0) return false; W.i = k; const it = cur(); if (it.phase === 'end') it.phase = 'ready'; arrive(); return true; }
/** The items that share a superset or circuit with this one, itself included. */
const group = (it) => (it.grp ? W.items.filter((x) => x.grp === it.grp && !x.skipped) : [it]);
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
/** What to load on each end of a 20 kg bar. */
export function plates(kg) { let r = (kg - 20) / 2; if (r <= 0) return 'Just the 20 kg bar'; const out = []; for (const p of PLATES) while (r >= p - 0.001) { out.push(p); r -= p; } return `Each side: ${out.join(' + ')} kg`; }
const settle = (it) => { it.done = true; it.phase = 'end'; if (S.auto && it === cur()) it.next = Date.now() + STAY * 1000; };
function log(it, v) {
  W.last = W.items.indexOf(it); const g = group(it);
  if (g.length > 1) {
    it.logged.push(v); it.held = false; it.val = it.n; if (it.logged.length >= it.sets) settle(it);
    const mate = g.find((x) => x.logged.length < it.logged.length && x.logged.length < x.sets);
    if (mate) { W.i = W.items.indexOf(mate); it.next = null; mate.phase = 'ready'; toast(`Straight to ${itemName(mate)}`); return; }
    const open = g.find((x) => x.logged.length < x.sets); if (open) { it.next = null; W.i = W.items.indexOf(open); open.phase = 'rest'; open.span = restOf(open); open.end = Date.now() + open.span * 1000; }
    return;
  }
  it.logged.push(v); it.held = false;
  if (it.logged.length >= it.sets) settle(it); else { it.phase = 'rest'; it.span = restOf(it); it.end = Date.now() + it.span * 1000; it.val = it.n; }
}
on({
  logSet: () => { log(cur(), cur().val); refresh(); },
  setVal: (d) => { const it = cur(); const st = { sec: 5, m: 10 }[EX[it.ex].unit] || 1; it.val = Math.max(0, it.val + d * st); refresh(); },
  setKg: (d) => { const it = cur(); const k = stepKg(it.ex, it.kg, +d); if (k) { it.kg = k; refresh(); } else toast(EX[it.ex].load ? 'That is as light as it goes' : d > 0 ? 'That is your heaviest kettlebell' : 'That is your lightest kettlebell'); },
  undo: () => { const it = W.items[W.last] || cur(); if (!it.logged.length) return; halt(cur()); cur().phase = cur().phase === 'rest' ? 'ready' : cur().phase; W.i = W.items.indexOf(it); it.val = it.logged.pop(); it.done = false; it.phase = 'ready'; it.next = null; it.half = false; it.grind = false; it.held = EX[it.ex].unit === 'sec'; W.last = it.logged.length ? W.i : null; refresh(); toast('Set undone. Change it and log it again.'); },
  typeVal: () => { const it = cur(); const e = EX[it.ex]; askNumber(e.name, it.val, UNIT[e.unit], (v) => { it.val = Math.round(v); refresh(); }); },
  typeKg: () => { const it = cur(); const e = EX[it.ex]; if (!e.load) sheet({ title: 'Kettlebell', body: () => `<ul class="list" role="radiogroup">${owned().map((k) => radio({ label: `${k} kg`, on: k === it.kg, act: `pickKg:${k}` })).join('')}</ul>` }); else askNumber(`${e.name}, weight`, it.kg, 'kg', (v) => { it.kg = v || it.kg; refresh(); }, { decimal: true }); },
  pickKg: (k) => { cur().kg = +k; closeSheet(); refresh(); },
  wuSets: () => { const it = cur(); const at = (p) => Math.max(20, Math.round((it.kg * p) / 2.5) * 2.5); sheet({ title: 'Warm-up sets', body: () => `<ul class="list">${[[20, 8], [at(0.5), 5], [at(0.7), 3], [at(0.85), 1]].map(([k, n]) => `<li><div class="row"><span class="g"><span class="num">${k} kg × ${n}</span><span class="sub num">${plates(k)}</span></span></div></li>`).join('')}</ul><p class="gf">Not logged. Rest as long as you like, then start your first set at ${it.kg} kg.</p>` }); },
  wRest: () => { const it = cur(); sheet({ title: 'Rest between sets', body: () => `<ul class="list" role="radiogroup">${[45, 60, 75, 90, 120, 150, 180].map((s) => radio({ label: mmss(s), on: restOf(it) === s, act: `setRest:${s}` })).join('')}</ul><p class="gf">For ${esc(EX[it.ex].name)} in this workout.</p>` }); },
  setRest: (s) => { cur().rest = +s; closeSheet(); refresh(); },
  holdStart: () => { cur().half = false; getReady(cur()); refresh(); },
  holdStop: () => { const it = cur(); if (it.phase === 'count') { it.phase = 'hold'; it.from = Date.now(); } else { const v = Math.round((Date.now() - it.from) / 1000); if (selfHold(it) && !EX[it.ex].side) log(it, v); else { it.val = v; it.phase = 'ready'; it.half = false; it.held = true; } } refresh(); },
  restAdd: (d) => { const it = cur(); it.end = Math.max(Date.now() + 1000, it.end + d * 1000); it.span = Math.max(it.span, left(it)); beat(); },
  restEnd: () => { nextSet(cur()); refresh(); },
  grind: () => { cur().grind = !cur().grind; cur().next = null; refresh(); }, stay: () => { cur().next = null; refresh(); },
  autoSet: () => { S.auto = !S.auto; if (W && !W.over) { const it = cur(); if (it.r) { it.end = null; it.lead = 0; it.paused = null; } arrive(); } refresh(); toast(S.auto ? 'Moves on by itself' : 'Waits for you to tap'); },
  wNext: () => { if (!advance()) finish(); refresh(); },
  wView: (v) => { const p = $('.pager'); p.scrollTo({ left: v * p.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  wJump: (i) => { if (+i !== W.i) halt(cur()); W.i = +i; const it = cur(); if (it.skipped) { Object.assign(it, { skipped: false, done: false, phase: 'ready', k: 0, end: null, paused: null }); } W.view = 0; arrive(); refresh(); },
  tGo: () => { const it = cur(); it.on = true; go(it, it.k); refresh(); }, tPrev: () => { const it = cur(); const st = steps(it); it.on = false; if (it.iv) go(it, it.k - 1); else go(it, st.findIndex((x) => x.mi === Math.max(0, st[it.k].mi - 1))); refresh(); },
  tNext: () => { const it = cur(); it.on = false; const live = it.iv && it.end; const st = steps(it); const k = it.r ? st.findIndex((x) => x.mi > st[it.k].mi) : it.k + 1; go(it, k < 0 ? st.length : k); if (it.iv && !live) it.end = null; refresh(); },
  tPause: () => { const it = cur(); if (it.paused) { it.end = Date.now() + it.paused * 1000; it.paused = null; } else it.paused = left(it) || 1; refresh(); },
  wMenu: () => { const it = cur(); menu(itemName(it), [...(isTimed(it) || it.done ? [] : [['Swap exercise', 'wSwap'], ['Add a set', 'wAddSet'], ['Rest between sets', 'wRest', '', mmss(restOf(it))]]), ['Skip this', 'wSkip'], ['Something hurts', 'pain'], ['All exercises', 'wView:1'], [S.auto ? 'Stop moving on by itself' : 'Move on by itself', 'autoSet']]); },
  wSwap: () => { openSwap(cur().ex, W.items.filter((x) => x.ex).map((x) => x.ex), (to, scope) => { const it = cur(); swapItem(it, to); Object.assign(it, { val: it.n, goalKg: it.kg, logged: [], phase: 'ready' }); if (scope === 'always') { const s = slot(W.id); if (s) swapItem(s.items[W.i], to); } }); },
  wAddSet: () => { cur().sets += 1; refresh(); },
  wSkip: () => { const it = cur(); halt(it); it.skipped = true; it.done = true; it.phase = 'end'; if (!advance()) finish(); refresh(); },
  pain: () => ask('Stop this exercise', 'We will note it in your log. If the pain is sharp or does not settle, end here and get it checked.', [...(isTimed(cur()) ? [] : [['Swap it', 'wSwap', 'main']]), ['Skip it', 'wSkip'], ['End workout', 'finishNow', 'danger'], ['Cancel', null]]),
  leave: () => (W.over ? run2() : ask('Leave the workout?', 'What you have logged is kept. Carry on from Today.', [['Keep going', null, 'main'], ['Leave', 'leaveNow']])),
  leaveNow: () => { halt(cur()); clearInterval(tick); closeFull(); },
  finishAsk: () => { const n = W.items.filter((x) => !x.done).length; if (!n) { finish(); refresh(); } else ask('Finish now?', `${plural(n, 'exercise')} not done. They stay at the same level next time.`, [['Finish', 'finishNow', 'main'], ['Keep going', null]]); },
  finishNow: () => { finish(); refresh(); },
  /** Review only: finishes the workout with every set done. */
  demoFinish: () => { W.items.forEach((it) => { it.done = true; if (!isTimed(it)) it.logged = Array(it.sets).fill(it.n); }); finish(); W.took = 57; refresh(); }, finishDone: () => run2(),
});
function finish() {
  if (W.over) return; W.over = true; W.took = Math.max(1, Math.round((Date.now() - W.t0) / 60000)); clearInterval(tick);
  for (const it of W.items) if (it.ex && !it.iv && it.logged.length) record(it);
  W.tip = tips().find((x) => W.items.some((it) => it.ex === x.ex && it.logged.length))?.ex;
}

function summary(el) {
  const lifts = W.items.filter((it) => !it.r && !it.iv && it.logged.length); const timedDone = W.items.filter((it) => (it.r || it.iv) && it.done && !it.skipped);
  const ups = lifts.map((it) => { const e = EX[it.ex]; const hit = it.logged.length >= it.sets && it.logged.every((v) => v >= it.n) && !it.grind; return [e.name, e.race ? `${mmss(it.logged[0])}, last time ${mmss(it.n)}` : hit ? nextText(it) : (S.miss[it.ex] || 0) >= 3 ? `${S.miss[it.ex]} misses at this level` : 'repeat this level']; });
  const tip = W.tip && tips().find((x) => x.ex === W.tip);
  const sets = lifts.reduce((a, it) => a + it.logged.length, 0);
  el.innerHTML = `<header class="nav"></header><div class="body"><h1 class="large">Workout done</h1><p class="lede">${esc(W.name)}, ${W.took} min${sets ? `, ${plural(sets, 'set')}` : ''}</p>
  ${tip ? `<h3 class="sec">One suggestion</h3><ul class="list">${tipRow(tip)}</ul>` : ''}
  ${ups.length ? `<h3 class="sec">Next time</h3><ul class="list">${ups.map(([a, b]) => `<li><div class="row"><span class="g"><span>${esc(a)}</span><span class="sub num">${esc(b[0].toUpperCase() + b.slice(1))}</span></span></div></li>`).join('')}</ul>` : ''}
  ${timedDone.length ? `<h3 class="sec">Also done</h3><ul class="list">${timedDone.map((it) => `<li><div class="row"><span class="g">${esc(itemName(it))}</span>${ic('check', 'tick')}</div></li>`).join('')}</ul>` : ''}
  ${!ups.length && !timedDone.length ? '<p style="margin-top:20px">Nothing was logged, so your plan has not changed.</p>' : ''}
  <h3 class="sec"><label for="wnote">Note</label></h3><div class="search"><input id="wnote" placeholder="How it felt"></div></div><div class="bar"><button class="btn main" data-do="finishDone">Done</button></div>`;
  more(el); $('.body', el).addEventListener('scroll', () => more(el), { passive: true });
}
/** Every finished session is kept: a planned one in its day, anything else as an extra on today. */
function run2() {
  const any = W.items.some((it) => it.done && !it.skipped) || W.items.some((it) => it.logged.length); const planned = ['made', 'own', 'retest'].includes(W.id) ? null : slot(W.id); let s = planned;
  if (any) {
    if (!s) { const d = slot(S.today); s = { id: `x${S.extra.length}`, name: W.name, day: d.day, dow: d.dow, extra: true, kind: kindOf(W.items), items: [] }; S.extra.push(s); }
    s.items = W.items.filter((it) => it.r || it.iv || it.logged.length || !it.done).map((it) => { const keep = structuredClone(it); delete keep.steps; const hit = it.logged.length >= it.sets && it.logged.every((v) => v >= it.n) && !it.grind; const nt = it.logged.length && !EX[it.ex].race ? nextText(it) : ''; return { ...keep, got: it.logged.length ? it.logged : it.done && !it.skipped ? 1 : (it.r || it.iv) ? undefined : [0], next: nt ? (hit ? (nt.startsWith('ready') ? 'Ready for the next exercise' : `Next time ${nt}`) : 'Repeat next time') : '' }; });
    s.status = 'done'; s.moved = null; s.doneOn = 'today'; s.took = W.took; if (s.at) { s.at = S.today; s.day = slot(S.today).day; }
    const b = S.balance.find(([n]) => n === s.kind); if (b) { b[1] = Math.min(b[2], b[1] + 1); if (b[2] > 1) b[3] = `${b[1]} of ${b[2]} ${b[0] === 'Mobility' ? 'finishers' : 'sessions'}`; else b[3] = 'Done'; }
  }
  if (planned) S.sel = s.id in { mon: 1, tue: 1, wed: 1, thu: 1, fri: 1, sat: 1, sun: 1 } ? s.id : S.sel; else if (any) S.sel = S.today; if (any) redoWeeks(); S.active = null; W = null; closeFull();
}
export const kindOf = (l) => (l.some((x) => x.iv) ? 'VO2 max' : l.some((x) => x.ex && EX[x.ex].pattern !== 'Cardio') ? 'Strength' : l.some((x) => x.ex) ? 'Endurance' : 'Mobility');
