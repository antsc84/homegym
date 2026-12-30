import { boot, showTab, loadArt, run, closeSheet, closeFull, popToRoot, refresh, on } from './ui.js';
import { S } from './state.js';
import './paths.js'; import './today.js'; import './progress.js'; import './plan.js'; import './workout.js'; import './library.js'; import './build.js'; import './gear.js'; import './block.js'; import './setup.js';

/** Opens one of the review screens directly. */
const TOUR = {
  today: () => run('pickDay:wed'), workout: () => run('start:wed'), swap: () => { run('pickDay:wed'); run('openItem:wed:5'); run('daySwap:wed:5'); }, build: () => run('bTemplate:full'), make: () => run('make'),
  equipment: () => run('gear'), library: () => run('library'), exercise: () => run('openEx:swing'), menu: () => run('mainMenu'),
  backup: () => { S.backup = 34; run('pickDay:wed'); }, finished: () => { run('mFocus:strength'); run('make'); run('mStart'); run('demoFinish'); run('mFocus:auto'); }, lift: () => { showTab('progress'); run('lift:goblet'); }, plan: () => showTab('plan'), progress: () => showTab('progress'), block: () => { showTab('plan'); run('newBlock'); }, setup: () => run('setup'),
};
function tour(name) { if (!TOUR[name]) return; closeSheet(true); closeFull(); popToRoot(); if (!['block', 'lift', 'plan', 'progress'].includes(name)) showTab('today'); TOUR[name](); }
on({ tour });
boot();
tour(location.hash.slice(1));
loadArt().then(refresh); // the screens work without the drawings, so do not wait for them
addEventListener('hashchange', () => tour(location.hash.slice(1)));
