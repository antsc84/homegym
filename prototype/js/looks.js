// Design concepts, drawn from the same sessions and actions as the current design. Combined takes the best of the others.
import { EX, HISTORY, ROUTINES, eqText, restOf } from './data.js';
import { S } from './state.js';
import { $, $$, on, sheet, esc, fig, ic, link, mmss, menuButton, minutes, itemName, nameOf, typeOf, focusOf, parts, plural, sections, sessionHead, target } from './ui.js';
import { poseOf, studio } from './poses.js';
import { stats, pattern, NOW, dateLine, dayName } from './plan.js';
import { dayPager, weekPager } from './pager.js';
import { doseText, lineOf } from './today.js';

export const LOOKS = [['mix', 'Combined', 'The parts you picked, in one design'], ['cards', 'Soft cards', 'White cards on grey, floating tab bar'], ['landscapes', 'Landscapes', 'A scene for each day'], ['studio', 'Studio blue', 'Calm blue, silhouettes'], ['charcoal', 'Charcoal', 'Dark tiles with your numbers'], ['current', 'Plain lists', 'The design before these']];

/** The day's status without its length, where the length has its own pill. */
const brief = (h, s) => h.status(s).replace(/, (about )?\d+ min/, '');
const count = (s) => s.items.filter((x) => x.ex).length;
const howMany = (s) => (count(s) ? plural(count(s), 'exercise') : plural(s.items.length, 'part'));
const mins = (s) => (s.status === 'done' ? s.took : minutes(s.items));
const isRest = (s) => s.status === 'rest';
const doneText = (s, it) => lineOf(s, it) + (s.status !== 'done' && it.why === 'Easier week' ? ', easier week' : '');
const pill = (icon, text) => `<span class="pill">${icon ? ic(icon) : ''}<span class="num">${esc(text)}</span></span>`;
const startBtn = ([label, act, cls], icon = '') => `<div class="actions"><button class="btn ${cls}" data-do="${act}">${icon}${label}</button></div>`;
const rest = (s) => `<h2 class="title">Rest day</h2><p class="lede">${s.day}. Nothing planned.</p>`;

/* ---------- 1. soft cards ---------- */
const fact = ([a, b]) => `<div><dt>${a}</dt><dd class="num">${esc(b)}</dd></div>`;
/** What a card shows when it opens: how to do it, then the facts that matter today. */
function inside(s, it, i) {
  const open = `openItem:${s.id}:${i}`; const guide = (t) => `<button class="btn" data-do="${open}">${t}</button>`;
  if (it.r) return `<ul class="moves">${ROUTINES[it.r].moves.map((m) => `<li><span>${esc(EX[m].name)}<span class="sub">${esc(doseText(EX[m].dose, m))}</span></span>${fig(EX[m].fig, 'thumb')}</li>`).join('')}</ul><div class="actions">${guide('How to do them')}</div>`;
  const e = EX[it.ex]; const unit = { reps: 'reps', sec: 'sec', m: 'm', min: 'min', rounds: 'rounds' }[e.unit]; const fin = s.status === 'done';
  if (fin) return `<dl class="facts">${Array.isArray(it.got) ? it.got.map((g, n) => [it.got.length > 1 ? `Set ${n + 1}` : 'Result', e.race ? mmss(g) : `${it.kg ? `${it.kg} kg × ` : ''}${g}${it.kg && e.unit === 'reps' ? '' : ` ${unit}`}${e.side ? ' each side' : ''}`]).map(fact).join('') : ''}${it.next ? fact([it.next.startsWith('Next') ? 'Next' : 'Note', it.next.replace('Next time ', '')]) : ''}</dl><div class="actions">${guide('Full guide')}</div>`;
  const last = HISTORY[it.ex]?.at(-1); const needs = eqText(e, S.kit[S.loc]);
  return `${fig(e.fig, 'mid', `Drawing of ${e.name}`)}<p>${esc(e.cue)}</p><dl class="facts">${[last && ['Last time', `${last[1]} kg × ${last[2]}`], (it.sets ?? e.sets) > 1 && !it.iv && ['Rest', `${restOf(it)} sec`], ['Needs', needs], ['Moving up', e.prog]].filter(Boolean).map(fact).join('')}</dl><div class="actions"><button class="btn" data-do="daySwap:${s.id}:${i}">Swap</button>${guide('Full guide')}</div>`;
}
const card = (s) => (it, i) => {
  const key = `${s.id}:${i}`; const open = S.open.has(key); const done = s.status === 'done' && it.got;
  return `<li class="card ${open ? 'open' : ''}"><button class="cardtop" data-do="card:${key}" aria-expanded="${open}"><span class="meta num">${esc(it.r ? `${ROUTINES[it.r].min} min` : doneText(s, it))}</span><span class="name">${esc(itemName(it))}</span><span class="where">${esc(it.r ? plural(ROUTINES[it.r].moves.length, 'guided move') : EX[it.ex].muscles)}</span>${done ? `<span class="mark on">${ic('check')}</span><span class="sr">Done</span>` : ''}${ic('down', 'turn')}</button><div class="fold" ${open ? '' : 'inert'}><div><div class="in">${inside(s, it, i)}</div></div></div></li>`;
};
on({
  card(id, i, el) {
    const key = `${id}:${i}`; const open = !S.open.has(key); S.open.clear(); if (open) S.open.add(key); const li = el.closest('.card'); // one at a time
    for (const c of $$('.card', el.closest('.body'))) { const on5 = c === li && open; c.classList.toggle('open', on5); $('.cardtop', c).setAttribute('aria-expanded', on5); $('.fold', c).inert = !on5; }
    if (open) setTimeout(() => { if (li.isConnected && S.open.has(key)) li.scrollIntoView({ block: li.offsetHeight > el.closest('.body').clientHeight - 24 ? 'start' : 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 260);
  },
});
export const cardList = (s) => parts(s.items).map((p) => `${p.length > 1 ? `<p class="count">${plural(p.length, 'exercise')}</p>` : ''}<ul class="cards">${p.map(([x, i]) => card(s)(x, i)).join('')}</ul>`).join('<div class="gap"></div>');
const cards = {
  head: (r) => `<h1 class="lead">${esc(r.title)}</h1>${r.id === 'today' ? '<span class="when">Dec 2026</span>' : ''}`, actions: menuButton,
  day: (s, h) => (isRest(s) ? rest(s) : `${sessionHead(nameOf(s), `dayMenu:${s.id}`)}<p class="lede">${h.status(s)}</p>${startBtn(h.button(s))}${h.notes}${cardList(s)}`),
  today: (s, h) => `${h.strip}${cards.day(s, h)}${h.after}`,
};

/* ---------- 2. landscapes ---------- */
/** Each kind of cardio and mobility has a scene, and each strength workout has its own, so you know it at a glance. */
const SCENE = { 'VO2 max': 'tue', Endurance: 'thu', Mobility: 'sat', Rest: 'sun' };
const LIFTS = { 'Squat and press': 'mon', 'Pull and carry': 'wed', 'Hinge and pull': 'wed', 'Kettlebell complex': 'fri', 'Single leg and hinge': 'fri', 'Lower body': 'fri', 'Press and pull': 'dusk', 'Upper body': 'dusk', 'Whole body, hinge first': 'dusk' };
const pic = (s) => SCENE[s.kind] || LIFTS[focusOf(s)] || 'gold';
export const scene = ({ img, word, tag, name = '', act, more = '', go = false, cls = '', label }) => `<div class="scene ${cls}" style="background-image:url(scenes/${img}.jpg);--k:${Math.max(5, word.length)}"><span class="word" aria-hidden="true">${esc(word)}</span>${act ? `<button class="cover" data-do="${act}" aria-label="${esc(label)}"></button>` : ''}<span class="tag num">${name ? `<b>${esc(name)}</b>` : ''}${esc(tag)}</span>${go ? `<span class="glass go" aria-hidden="true">${ic('chev')}</span>` : ''}${more ? `<button class="glass" data-do="${more}" aria-label="More for ${esc(word)}">${ic('more')}</button>` : ''}</div>`;
const dayScene = (s, cls) => scene({ img: pic(s), word: typeOf(s), cls, tag: `${s.id === S.today ? 'Today' : s.day}${isRest(s) ? '' : s.status === 'done' ? ', done' : s.status === 'missed' ? ', missed' : `, ${minutes(s.items)} min`}`, act: isRest(s) ? '' : `openDay:${s.id}`, more: isRest(s) ? '' : `dayMenu:${s.id}`, label: `${nameOf(s)}, ${s.day}. See the session` });
const landscapes = {
  head: (r) => (r.id === 'today' ? '<h1 class="lead"><button data-do="week:6">Week 6 <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.500 6 6 6-6"/></svg></button></h1>' : `<h1 class="lead">${esc(r.title)}</h1>`),
  day: (s, h) => (isRest(s) ? `${scene({ img: pic(s), word: 'Rest', tag: s.day, cls: 'hero' })}<div style="height:20px"></div>${rest(s)}` : `${scene({ img: pic(s), word: typeOf(s), tag: h.status(s), cls: 'hero' })}<div style="height:20px"></div>${sessionHead(nameOf(s), `dayMenu:${s.id}`)}<p class="lede">${howMany(s)}</p>${startBtn(h.button(s))}${sections(s.items, h.row)}`),
  today(_, h) {
    const at = S.week.findIndex((x) => x.id === S.today); const s = S.week[at];
    return `${dayScene(s, 'hero')}<p class="under"><span class="b">${esc(nameOf(s))}</span><span class="num">${howMany(s)}, ${mins(s)} min${s.full ? ', shortened' : ''}</span></p>${startBtn(h.button(s))}${h.notes.replaceAll('pickDay:', 'openDay:')}${h.after}
    <h3 class="sec">Coming up</h3><div class="scenes">${S.week.slice(at + 1).map((x) => dayScene(x)).join('')}</div>${at ? `<h3 class="sec">Earlier this week</h3><div class="scenes">${S.week.slice(0, at).reverse().map((x) => dayScene(x)).join('')}</div>` : ''}`;
  },
};

/* ---------- 3. studio blue ---------- */
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const tile = (s) => (it, i) => `<li><button class="shot" data-do="openItem:${s.id}:${i}">${studio(poseOf(it))}<span class="pill num">${esc(it.r ? `${ROUTINES[it.r].min} min` : doneText(s, it))}</span><span class="name">${esc(itemName(it))}</span></button></li>`;
const blue = {
  head: (r) => (r.id === 'today' ? `<div><h1 class="lead small">${hello()}</h1><p class="foot">Wednesday 30 December</p></div>` : `<h1 class="lead">${esc(r.title)}</h1>`),
  day(s, h) {
    if (isRest(s)) return rest(s); const b = h.button(s); const first = s.items.find((x) => x.ex) || s.items[0];
    return `<div class="hero4">${studio(poseOf(first), true)}<div class="over"><p class="sub">${brief(h, s)}</p>${sessionHead(nameOf(s), `dayMenu:${s.id}`)}<div class="pills">${pill('clock', `${mins(s)} min`)}${pill('library', howMany(s))}</div>${startBtn(b)}</div></div>${h.notes}
    <div class="duo"><h3 class="sec">In this session</h3><span class="sub">${s.items.length} parts</span></div><ul class="shots">${s.items.map(tile(s)).join('')}</ul>`;
  },
  today: (s, h) => `<div class="duo first"><h3 class="sec">Training plan</h3><span class="sub">Week 6 of 12</span></div>${h.strip}${blue.day(s, h)}${h.after}`,
};

/* ---------- 4. charcoal ---------- */
const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
const play = '<svg class="i play" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.500v7l5.500-3.500z"/></svg>';
function trend(v) {
  const W = 160; const H = 58; const lo = Math.min(...v) * 0.75; const hi = Math.max(...v); const p = v.map((n, i) => [(i / (v.length - 1)) * W, 4 + (1 - (n - lo) / (hi - lo)) * (H - 14)]);
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="M${p.map((q) => q.map((n) => n.toFixed(1)).join()).join('L')}V${H}H0z"/><path class="line" vector-effect="non-scaling-stroke" d="M${p.map((q) => q.map((n) => n.toFixed(1)).join()).join('L')}"/></svg>`;
}
/** A row for each week and a column for each day, so a day you often miss shows as a column. */
const weekGrid = (p) => `<span class="grid7 num" aria-hidden="true"><span></span>${p.days.map((d) => `<span class="dow">${d.day[0]}</span>`).join('')}${p.rows.map(([l, c], i) => `<span class="wk ${i === p.rows.length - 1 ? 'on' : ''}">${l}</span>${c.map((x) => `<i class="${x}"></i>`).join('')}`).join('')}</span>`;
/** The numbers for the block. It is on Today in Charcoal and in Combined. */
export function overview() {
  const t = stats(); const p = pattern(); const top = Math.max(...t.days.map((d) => d[1]), 1); const up = Math.round((t.vol.at(-1) / t.vol[0] - 1) * 100);
  return `<h3 class="sec block5">This block so far</h3><div class="three">${[['clock', t.hours, 'hours'], ['progress', k(t.reps), 'reps'], ['library', t.heavy, 'kg, heaviest']].map(([i, v, l]) => `<div class="tile stat">${ic(i)}<b class="num">${v}</b><span class="sub">${l}</span></div>`).join('')}</div>
    <button class="tile" data-do="pattern"><span class="duo"><span class="sub">Last ${p.rows.length} weeks</span><span class="sub num">${p.done} done, ${p.missed} missed ${ic('chev')}</span></span>${weekGrid(p)}<span class="sub say">${p.note}</span></button>
    <div class="two"><button class="tile" data-do="volume"><span class="b">Weight lifted</span><span class="sub">${up > 0 ? `Up ${up}% this block` : `Week ${NOW - 1}`}</span><span class="fig5 num">${k(t.vol.at(-1))} <small>kg</small></span><span class="ends"><span>Week 1</span><span>Week ${NOW - 1}</span></span>${trend(t.vol)}</button>
    <button class="tile" data-do="week:${NOW - 1}"><span class="b">Last week</span><span class="sub">Reps each day</span><span class="fig5 num">${t.days.reduce((a, d) => a + d[1], 0)} <small>reps</small></span><span class="bars">${t.days.map(([d, v]) => `<span><span class="num">${v || ''}</span><i style="height:${v ? Math.max(6, Math.round((v / top) * 44)) : 2}px" class="${v ? '' : 'zero'}"></i><span>${d[0]}</span></span>`).join('')}</span></button></div>`;
}
on({ pattern: () => { const p = pattern(); sheet({ title: `Last ${p.rows.length} weeks`, body: () => `<ul class="list">${p.days.filter((d) => d.of).map((d) => `<li><div class="row"><span class="g">${d.day}<span class="sub">${esc(d.name)}</span></span><span class="v num">${d.done === d.of ? `All ${d.of} done` : `${d.done} of ${d.of} done`}</span></div></li>`).join('')}</ul><p class="gf">${p.note} Days still to come are not counted.</p>` }); } });
on({ volume: () => { const t = stats(); sheet({ title: 'Weight lifted', body: () => `<ul class="list">${t.vol.map((v, i) => `<li><div class="row"><span class="g">Week ${i + 1}${i === 3 ? '<span class="sub">Easier week</span>' : ''}</span><span class="v num">${v.toLocaleString('en-AU')} kg</span></div></li>`).join('')}</ul><p class="gf">Every rep times its weight, added up.</p>` }); } });
const tileHead = (s, h) => `<div class="tile lead5"><p class="sub">${brief(h, s)}</p>${sessionHead(nameOf(s), `dayMenu:${s.id}`)}${S.week.includes(s) ? `<p class="sub dim2">Balanced block, week ${NOW} of 12</p>` : ''}<div class="pills">${pill('clock', `${mins(s)} min`)}${s.id === S.today && h.home ? `<button class="pill" data-do="openDay:${s.id}">${ic('library')}<span class="num">${howMany(s)}</span>${ic('chev')}</button>` : pill('library', howMany(s))}</div>${startBtn(h.button(s), h.button(s)[2] ? play : '')}</div>`;
const charcoal = {
  head: (r) => (r.id === 'today' ? '<h1 class="lead small">Wed 30 Dec</h1>' : `<h1 class="lead">${esc(r.title)}</h1>`),
  day: (s, h) => (isRest(s) ? rest(s) : `${tileHead(s, h)}${sections(s.items, h.row)}`),
  today(_, h) {
    const at = S.week.findIndex((x) => x.id === S.today); const s = S.week[at]; const next = S.week[at + 1];
    return `${tileHead(s, { ...h, home: true })}${h.notes.replaceAll('pickDay:', 'openDay:')}${h.after}
    ${overview()}
    <ul class="list">${next ? link({ label: 'Tomorrow', sub: nameOf(next), act: `openDay:${next.id}` }) : ''}${link({ label: 'This week', sub: 'All seven days', act: `week:${NOW}` })}${link({ label: 'Dead hang', sub: 'Best 40 sec. Retest in week 8', act: 'tests' })}</ul>`;
  },
};

/* ---------- 5. combined: a calendar line and a scene you swipe, then your numbers. The session opens from its scene. ---------- */
const short = (t) => t.replace(', about', ',');
const state = (s, h) => (S.active === s.id ? 'In progress' : isRest(s) ? 'Nothing planned' : short(h.status(s)));
/** The same without the day, which is already in the heading. */
function tagOf(s, h) {
  if (S.active === s.id || isRest(s) || s.moved || s.status === 'skipped') return state(s, h);
  return `${{ today: 'Today, ', done: 'Done, ', missed: 'Missed, ', optional: 'Optional, ' }[s.status] || ''}${mins(s)} min${s.full ? ', shortened' : ''}`;
}
/** A day on Today. All of it opens the session, which is where you start. */
const dayCard = (s, h) => scene({ img: pic(s), word: typeOf(s), name: isRest(s) ? '' : focusOf(s), tag: tagOf(s, h), act: isRest(s) ? '' : `openDay:${s.id}`, go: !isRest(s), cls: 'home', label: `${nameOf(s)}. ${state(s, h)}. Open` });
const mix = {
  head: (r) => (r.id !== 'today' ? `<h1 class="lead">${esc(r.title)}</h1>` : S.paused ? '<h1 class="lead">Today</h1>' : `<div><h1 class="lead">${S.sel === S.today ? 'Today' : `${dayName(S.sel).slice(0, 3)}<span class="rest">${dayName(S.sel).slice(3)}</span>`}</h1><p class="foot num">${dateLine(S.sel)}</p></div>`),
  actions: () => `${S.sel === S.today || S.paused ? '' : `<button class="pill" data-do="pickDay:${S.today}">Today</button>`}${menuButton()}`,
  day: (s, h) => `<h2 class="sr">${esc(nameOf(s))}</h2>${scene({ img: pic(s), word: typeOf(s), name: focusOf(s), tag: state(s, h), more: `dayMenu:${s.id}`, cls: 'short' })}<div class="gap"></div>${h.notes}${cardList(s)}`,
  bar: (s, h) => { const [label, act, cls] = h.button(s); return `<button class="btn ${cls}" data-do="${act}">${label}</button>`; },
  today: (s, h) => `<button class="sr" data-do="hopWeek:-1">Week before</button><button class="sr" data-do="hopWeek:1">Week after</button>${weekPager()}${dayPager((x) => dayCard(x, h))}${h.notes ? `<div class="tuck ${s.id === S.today ? '' : 'shut'}" data-notes><div>${h.notes}</div></div>` : ''}<div data-also>${h.after}</div>${overview()}`,
};
/** This week as scenes, for Plan. Opens at today. */
export const reel = (status) => `<div class="reel" data-reel>${S.week.map((s) => `<div ${s.id === S.today ? 'data-now' : ''}>${scene({ img: pic(s), word: typeOf(s), name: isRest(s) ? s.day : focusOf(s), tag: isRest(s) ? 'Nothing planned' : short(status(s)), act: isRest(s) ? '' : `openDay:${s.id}`, label: `${nameOf(s)}, ${status(s)}` })}</div>`).join('')}</div>`;
export const LOOK = { mix, cards, landscapes, studio: blue, charcoal };
