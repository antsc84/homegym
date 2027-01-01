// Five design concepts, drawn from the same sessions and actions as the current design.
import { EX, ROUTINES } from './data.js';
import { S } from './state.js';
import { on, refresh, esc, ic, link, mmss, menuButton, minutes, itemName, parts, plural, sections, sessionHead, target } from './ui.js';
import { poseOf, studio } from './poses.js';
import { stats, NOW } from './plan.js';

export const LOOKS = [['current', 'Current', 'Plain lists, as it has been'], ['cards', 'Soft cards', 'White cards on grey, floating tab bar'], ['bold', 'Bold days', 'Big weekday names that open in place'], ['landscapes', 'Landscapes', 'A scene for each day'], ['studio', 'Studio blue', 'Calm blue, silhouettes, swipe to start'], ['charcoal', 'Charcoal', 'Dark tiles with your numbers']];

on({ tick: (id, i) => { const k = `${id}:${i}`; S.ticks[k] = !S.ticks[k]; refresh(); } });
/** The day's status without its length, where the length has its own pill. */
const brief = (h, s) => h.status(s).replace(/, (about )?\d+ min/, '');
const count = (s) => s.items.filter((x) => x.ex).length;
const howMany = (s) => (count(s) ? plural(count(s), 'exercise') : plural(s.items.length, 'part'));
const mins = (s) => (s.status === 'done' ? s.took : minutes(s.items));
const isRest = (s) => s.status === 'rest';
const doneText = (s, it) => { const e = EX[it.ex]; return s.status === 'done' && Array.isArray(it.got) ? `${it.kg ? `${it.kg} kg, ` : ''}${e.race ? mmss(it.got[0]) : it.got.join(', ')}` : target(it); };
const pill = (icon, text) => `<span class="pill">${icon ? ic(icon) : ''}<span class="num">${esc(text)}</span></span>`;
const startBtn = ([label, act, cls], icon = '') => `<div class="actions"><button class="btn ${cls}" data-do="${act}">${icon}${label}</button></div>`;
const rest = (s) => `<h2 class="title">Rest day</h2><p class="lede">${s.day}. Nothing planned.</p>`;

/* ---------- 1. soft cards ---------- */
const card = (s) => (it, i) => `<li><button class="card" data-do="openItem:${s.id}:${i}"><span class="meta num">${esc(it.r ? `${ROUTINES[it.r].min} min` : doneText(s, it))}</span><span class="name">${esc(itemName(it))}</span><span class="where">${ic(it.r ? 'person' : 'library')}<span>${esc(it.r ? plural(ROUTINES[it.r].moves.length, 'guided move') : EX[it.ex].muscles)}</span></span>${s.status === 'done' && it.got ? `<span class="mark on">${ic('check')}</span><span class="sr">Done</span>` : ''}</button></li>`;
const cards = {
  head: (r) => `<h1 class="lead">${esc(r.title)}</h1>${r.id === 'today' ? '<span class="when">Dec 2026</span>' : ''}`, actions: menuButton,
  day: (s, h) => (isRest(s) ? rest(s) : `${sessionHead(s.name, `dayMenu:${s.id}`)}<p class="lede">${h.status(s)}</p>${startBtn(h.button(s))}${h.notes}${parts(s.items).map((p) => `${p.length > 1 ? `<p class="count">${plural(p.length, 'exercise')}</p>` : ''}<ul class="cards">${p.map(([x, i]) => card(s)(x, i)).join('')}</ul>`).join('<div class="gap"></div>')}`),
  today: (s, h) => `${h.strip}${cards.day(s, h)}${h.after}`,
};

/* ---------- 2. bold days ---------- */
const check = (s) => (it, i) => { const fin = s.status === 'done'; const key = `${s.id}:${i}`; const d = fin ? !!it.got : !!S.ticks[key]; return `<li class="${d ? 'did' : ''}">${fin || s.status === 'today' ? `<${fin ? 'span' : 'button'} class="box" ${fin ? '' : `data-do="tick:${key}" aria-pressed="${d}" aria-label="Done: ${esc(itemName(it))}"`}><i>${d ? ic('check') : ''}</i></${fin ? 'span' : 'button'}>` : ''}<button class="check" data-do="openItem:${key}"><span class="g">${esc(itemName(it))}</span><span class="v num">${esc(it.r ? `${ROUTINES[it.r].min} min` : doneText(s, it))}</span>${d && fin ? '<span class="sr">Done</span>' : ''}</button></li>`; };
const checklist = (s) => `<ul class="checks">${s.items.map(check(s)).join('')}</ul>`;
const state = (s) => ({ done: 'Done', missed: 'Missed', skipped: 'Skipped', rest: 'Rest', optional: 'Optional' }[s.status] || (s.moved ? 'Moved' : s.name));
const bold = {
  head: (r) => (r.id === 'today' ? '<h1 class="lead small">Week 6 of 12</h1>' : `<h1 class="lead">${esc(r.title)}</h1>`),
  day: (s, h) => (isRest(s) ? rest(s) : `${sessionHead(s.name, `dayMenu:${s.id}`)}<p class="lede">${h.status(s)}</p>${startBtn(h.button(s))}${checklist(s)}`),
  today(sel, h) {
    return `<div class="days">${S.week.map((s) => {
      const open = s.id === sel.id; const now = s.id === S.today;
      return `<section class="day ${open ? 'open' : ''} ${s.status}"><div class="dayhead"><h2><button data-do="pickDay:${s.id}" aria-expanded="${open}"><span class="dn">${s.day}</span>${open ? '' : `<span class="ds">${esc(state(s))}</span>`}</button></h2>${open && !isRest(s) ? `<button class="ib" data-do="dayMenu:${s.id}" aria-label="More for ${esc(s.name)}">${ic('more')}</button>` : ''}</div>
      ${open ? `<p class="lede">${s.date} ${s.month || 'December'}${isRest(s) ? '. Nothing planned.' : `, ${esc(s.name)}, ${s.status === 'done' ? `${s.took} min` : `about ${minutes(s.items)} min`}${s.full ? ', shortened' : ''}`}</p>${isRest(s) ? '' : startBtn(h.button(s)) + checklist(s)}${now ? `${h.other}${h.after}<button class="adder" data-do="addMenu">Add something extra</button>` : ''}` : ''}</section>`;
    }).join('')}</div>`;
  },
};

/* ---------- 3. landscapes ---------- */
const WORD = { Strength: 'Strength', 'VO2 max': 'Intervals', Endurance: 'Endurance', Mobility: 'Mobility', Rest: 'Rest' };
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const pic = (s) => { const d = s.id.slice(-3); return DAYS.includes(d) ? d : 'wed'; };
export const scene = ({ img, word, tag, act, more = '', cls = '', label }) => `<div class="scene ${cls}" style="background-image:url(scenes/${img}.jpg);--k:${Math.max(5, word.length)}"><span class="word" aria-hidden="true">${esc(word)}</span>${act ? `<button class="cover" data-do="${act}" aria-label="${esc(label)}"></button>` : ''}<span class="tag num">${esc(tag)}</span>${more ? `<button class="glass" data-do="${more}" aria-label="More for ${esc(word)}">${ic('more')}</button>` : ''}</div>`;
const dayScene = (s, cls) => scene({ img: pic(s), word: WORD[s.kind] || 'Session', cls, tag: `${s.id === S.today ? 'Today' : s.day}${isRest(s) ? '' : s.status === 'done' ? ', done' : s.status === 'missed' ? ', missed' : `, ${minutes(s.items)} min`}`, act: isRest(s) ? '' : `openDay:${s.id}`, more: isRest(s) ? '' : `dayMenu:${s.id}`, label: `${s.name}, ${s.day}. See the session` });
const landscapes = {
  head: (r) => (r.id === 'today' ? '<h1 class="lead"><button data-do="week:6">Week 6 <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.500 6 6 6-6"/></svg></button></h1>' : `<h1 class="lead">${esc(r.title)}</h1>`),
  day: (s, h) => (isRest(s) ? `${scene({ img: pic(s), word: 'Rest', tag: s.day, cls: 'hero' })}<div style="height:20px"></div>${rest(s)}` : `${scene({ img: pic(s), word: WORD[s.kind] || 'Session', tag: h.status(s), cls: 'hero' })}<div style="height:20px"></div>${sessionHead(s.name, `dayMenu:${s.id}`)}<p class="lede">${howMany(s)}</p>${startBtn(h.button(s))}${sections(s.items, h.row)}`),
  today(_, h) {
    const at = S.week.findIndex((x) => x.id === S.today); const s = S.week[at];
    return `${dayScene(s, 'hero')}<p class="under"><span class="b">${esc(s.name)}</span><span class="num">${howMany(s)}, ${mins(s)} min${s.full ? ', shortened' : ''}</span></p>${startBtn(h.button(s))}${h.notes.replaceAll('pickDay:', 'openDay:')}${h.after}
    <h3 class="sec">Coming up</h3><div class="scenes">${S.week.slice(at + 1).map((x) => dayScene(x)).join('')}</div>${at ? `<h3 class="sec">Earlier this week</h3><div class="scenes">${S.week.slice(0, at).reverse().map((x) => dayScene(x)).join('')}</div>` : ''}`;
  },
};

/* ---------- 4. studio blue ---------- */
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const swipe = (label, act) => `<button class="swipe" data-do="${act}"><span class="knob">${ic('chev')}</span><span class="say">Swipe to ${label.toLowerCase()}</span></button>`;
const tile = (s) => (it, i) => `<li><button class="shot" data-do="openItem:${s.id}:${i}">${studio(poseOf(it))}<span class="pill num">${esc(it.r ? `${ROUTINES[it.r].min} min` : doneText(s, it))}</span><span class="name">${esc(itemName(it))}</span></button></li>`;
const blue = {
  head: (r) => (r.id === 'today' ? `<div><h1 class="lead small">${hello()}</h1><p class="foot">Wednesday 30 December</p></div>` : `<h1 class="lead">${esc(r.title)}</h1>`),
  day(s, h) {
    if (isRest(s)) return rest(s); const b = h.button(s); const first = s.items.find((x) => x.ex) || s.items[0];
    return `<div class="hero4">${studio(poseOf(first), true)}<div class="over"><p class="sub">${brief(h, s)}</p>${sessionHead(s.name, `dayMenu:${s.id}`)}<div class="pills">${pill('clock', `${mins(s)} min`)}${pill('library', howMany(s))}</div>${b[2] ? swipe(b[0], b[1]) : startBtn(b)}</div></div>${h.notes}
    <div class="duo"><h3 class="sec">In this session</h3><span class="sub">${s.items.length} parts</span></div><ul class="shots">${s.items.map(tile(s)).join('')}</ul>`;
  },
  today: (s, h) => `<div class="duo first"><h3 class="sec">Training plan</h3><span class="sub">Week 6 of 12</span></div>${h.strip}${blue.day(s, h)}${h.after}`,
};

/* ---------- 5. charcoal ---------- */
const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
const play = '<svg class="i play" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 8.500v7l5.500-3.500z"/></svg>';
function trend(v) {
  const W = 160; const H = 58; const lo = Math.min(...v) * 0.75; const hi = Math.max(...v); const p = v.map((n, i) => [(i / (v.length - 1)) * W, 4 + (1 - (n - lo) / (hi - lo)) * (H - 14)]);
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="M${p.map((q) => q.map((n) => n.toFixed(1)).join()).join('L')}V${H}H0z"/><path class="line" vector-effect="non-scaling-stroke" d="M${p.map((q) => q.map((n) => n.toFixed(1)).join()).join('L')}"/></svg>`;
}
const tileHead = (s, h) => `<div class="tile lead5"><p class="sub">${brief(h, s)}</p>${sessionHead(s.name, `dayMenu:${s.id}`)}${S.week.includes(s) ? `<p class="sub dim2">Balanced block, week ${NOW} of 12</p>` : ''}<div class="pills">${pill('clock', `${mins(s)} min`)}${s.id === S.today && h.home ? `<button class="pill" data-do="openDay:${s.id}">${ic('library')}<span class="num">${howMany(s)}</span>${ic('chev')}</button>` : pill('library', howMany(s))}</div>${startBtn(h.button(s), h.button(s)[2] ? play : '')}</div>`;
const charcoal = {
  head: (r) => (r.id === 'today' ? '<h1 class="lead small">Wed 30 Dec</h1>' : `<h1 class="lead">${esc(r.title)}</h1>`),
  day: (s, h) => (isRest(s) ? rest(s) : `${tileHead(s, h)}${sections(s.items, h.row)}`),
  today(_, h) {
    const at = S.week.findIndex((x) => x.id === S.today); const s = S.week[at]; const next = S.week[at + 1]; const t = stats(); const top = Math.max(...t.days.map((d) => d[1]), 1);
    return `${tileHead(s, { ...h, home: true })}${h.notes.replaceAll('pickDay:', 'openDay:')}${h.after}
    <h3 class="sec" style="margin-bottom:12px">This block so far</h3><div class="three">${[['clock', t.hours, 'hours'], ['progress', k(t.reps), 'reps'], ['library', t.heavy, 'kg, heaviest']].map(([i, n, l]) => `<div class="tile stat">${ic(i)}<b class="num">${n}</b><span class="sub">${l}</span></div>`).join('')}</div>
    <button class="tile" data-do="weeks"><span class="duo"><span class="sub">Last 30 days</span><span class="sub num">${t.grid.filter((x) => x === 'done').length} done, ${t.grid.filter((x) => x === 'missed').length} missed ${ic('chev')}</span></span><span class="grid30" aria-hidden="true">${t.grid.map((x) => `<i class="${x}"></i>`).join('')}</span></button>
    <div class="two"><button class="tile" data-do="tab:progress"><span class="b">Weight lifted</span><span class="sub">Week ${NOW - 1}</span><span class="fig5 num">${k(t.vol.at(-1))} <small>kg</small></span><span class="sr">Weeks 1 to ${NOW - 1}: ${t.vol.map((n) => `${n} kg`).join(', ')}</span>${trend(t.vol)}</button>
    <button class="tile" data-do="week:${NOW - 1}"><span class="b">Last week</span><span class="sub">Reps each day</span><span class="fig5 num">${t.days.reduce((a, d) => a + d[1], 0)} <small>reps</small></span><span class="bars">${t.days.map(([d, n]) => `<span><span class="num">${n || ''}</span><i style="height:${n ? Math.max(6, Math.round((n / top) * 44)) : 2}px" class="${n ? '' : 'zero'}"></i><span>${d[0]}</span></span>`).join('')}</span></button></div>
    <ul class="list">${next ? link({ label: 'Tomorrow', sub: next.name, act: `openDay:${next.id}` }) : ''}${link({ label: 'This week', sub: 'All seven days', act: `week:${NOW}` })}${link({ label: 'Dead hang', sub: 'Best 40 sec. Retest in week 8', act: 'tests' })}</ul>`;
  },
};
export const LOOK = { cards, bold, landscapes, studio: blue, charcoal };

/* Swipe to start. A tap works too, so nobody has to swipe. */
let sw = null; let dragged = false;
document.addEventListener('pointerdown', (e) => { const el = e.target.closest?.('.swipe'); dragged = false; if (!el) return; const knob = el.querySelector('.knob'); sw = { el, knob, x: e.clientX, max: el.clientWidth - knob.offsetWidth - 10, d: 0 }; });
document.addEventListener('pointermove', (e) => { if (!sw) return; sw.d = Math.max(0, Math.min(sw.max, e.clientX - sw.x)); if (sw.d > 8) dragged = true; sw.knob.style.transition = 'none'; sw.knob.style.transform = `translateX(${sw.d}px)`; });
const drop = (e) => { if (!sw) return; const { el, knob, d, max } = sw; sw = null; knob.style.transition = ''; knob.style.transform = ''; if (e.type === 'pointerup' && d > max * 0.6) { dragged = false; el.click(); dragged = true; } };
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
document.addEventListener('click', (e) => { if (dragged && e.isTrusted && e.target.closest?.('.swipe')) { e.stopPropagation(); e.preventDefault(); } dragged = false; }, true);
