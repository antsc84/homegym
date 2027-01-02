import { boot, showTab, loadArt, run, closeSheet, closeFull, popToRoot, onToday, refresh, on, setSkin, sheet, radio, seg, ic, esc, $ } from './ui.js';
import { LOOKS, LOOK } from './looks.js';
import { S } from './state.js';
import './paths.js'; import './today.js'; import './progress.js'; import './plan.js'; import './workout.js'; import './library.js'; import './build.js'; import './gear.js'; import './block.js'; import './setup.js'; import './plans.js'; import './catchup.js';
import { EXAMPLES, example, setExample } from './example.js';

/** Opens one of the review screens directly. */
const TOUR = {
  today: () => run('pickDay:wed'), workout: () => run('start:wed'), swap: () => { run('pickDay:wed'); run('openItem:wed:5'); run('daySwap:wed:5'); }, build: () => run('bTemplate:full'), make: () => run('make'),
  equipment: () => run('gear'), library: () => run('library'), exercise: () => run('openEx:swing'), menu: () => run('mainMenu'),
  backup: () => { S.backup = 34; run('pickDay:wed'); }, finished: () => { run('mFocus:strength'); run('make'); run('mStart'); run('demoFinish'); run('mFocus:auto'); }, lift: () => { showTab('progress'); run('lift:goblet'); }, catchup: () => run('example:many'), lightweek: () => run('example:light'), plan: () => showTab('plan'), progress: () => showTab('progress'), block: () => { showTab('plan'); run('newBlock'); }, setup: () => run('setup'),
};
function tour(name) { if (!TOUR[name]) return; closeSheet(true); closeFull(); popToRoot(); if (!['block', 'lift', 'plan', 'progress'].includes(name)) showTab('today'); TOUR[name](); }
on({ tour });
boot();

/* ---------- the strip above the app, for comparing designs. Not part of the app. ---------- */
const KEY = 'homegym-prototype-design-2'; const at = () => LOOKS.findIndex(([id]) => id === S.design);
function wear(id) {
  if (!LOOKS.some((x) => x[0] === id)) id = 'mix';
  S.design = id; setSkin(id, LOOK[id]); try { localStorage.setItem(KEY, id); } catch { /* it just forgets */ }
  $('#review').innerHTML = `<button data-do="design:-1" aria-label="Previous design">${ic('back')}</button><button class="which" data-do="designs"><span>Design ${at() + 1} of ${LOOKS.length}: <b>${esc(LOOKS[at()][1])}</b></span>${ic('down')}</button><button data-do="design:1" aria-label="Next design">${ic('chev')}</button>`;
  refresh();
}
on({
  design: (d) => { closeSheet(true); wear(LOOKS[(at() + +d + LOOKS.length) % LOOKS.length][0]); const b = $('.tab.on .screen:last-child .body'); if (b) b.scrollTop = 0; },
  designs: () => { closeSheet(true); sheet({ title: 'Preview', tall: true, body: () => `<p class="gh first">Example week</p><ul class="list" role="radiogroup">${EXAMPLES.map(([id, a, b]) => radio({ label: a, sub: b, on: example === id, act: `example:${id}` })).join('')}</ul><p class="gf">Starts again from the sample data.</p><p class="gh">Design</p><ul class="list" role="radiogroup">${LOOKS.map(([id, a, b]) => radio({ label: a, sub: b, on: S.design === id, act: `wear:${id}` })).join('')}</ul><p class="gh">Appearance</p>${seg('Appearance', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], S.look, 'look')}<p class="gf">This strip is only for comparing. It is not part of the app.</p>` }); },
  wear: (id) => { wear(id); },
  example: (id) => { closeSheet(true); closeFull(); popToRoot(); $('.toast')?.remove(); setExample(id); showTab('today'); refresh(); const b = $('.tab.on .screen:last-child .body'); if (b) b.scrollTop = 0; },
});
let saved = null; try { saved = localStorage.getItem(KEY); } catch { /* start with the first one */ }
const named = location.hash.slice(1); wear(LOOKS.some((x) => x[0] === named) ? named : saved);
tour(location.hash.slice(1));
loadArt().then(() => { if (!onToday() || !$('#tab-today .swiper') || $('.full, .sheet')) refresh(); }); // the screens work without the drawings, so do not wait for them. Today has none, and a redraw would interrupt a swipe
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (LOOKS.some((x) => x[0] === h)) { tour('today'); wear(h); } else tour(h); });
