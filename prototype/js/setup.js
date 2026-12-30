// First-time setup: one question per screen.
import { APP, KB_SIZES, EQ_NOTE } from './data.js';
import { S } from './state.js';
import { $, on, more, openFull, closeFull, closeSheet, sheet, refresh, toast, showTab, esc, ic, radio, seg, plural } from './ui.js';
import { K, FOCI, proposed, weekList } from './block.js';
import { catalogue, clearSearch } from './gear.js';

const Q = { step: 0, who: null, level: null, kit: [], bells: [] };
const steps = () => ['welcome', 'who', 'goal', 'level', 'time', 'kit', 'week'];
const V = {
  welcome: () => ({ mid: true, body: `<h1 class="large">${APP}</h1><p class="lede" style="font-size:var(--t-2);line-height:1.3;margin-top:10px">Plans your home training around the equipment you own.</p>`, bar: '<button class="btn main" data-do="sNext">Set up</button><button class="btn text" data-do="sImport">Bring my data from Workout Tracker</button>' }),
  who: () => ({ h: 'Who is this for?', p: 'We only ask this, never a date of birth.', body: `<ul class="list" role="radiogroup">${radio({ label: 'Adult', on: Q.who === 'adult', act: 'sWho:adult' })}${radio({ label: 'Teen', on: Q.who === 'teen', act: 'sWho:teen' })}</ul>${Q.who === 'teen' ? '<h3 class="sec">What changes for a teen</h3><ul class="list">' + ['Technique comes first', 'Lighter weights', 'No all-out tests', 'No body weight or waist tracking'].map((t) => `<li><div class="row">${t}</div></li>`).join('') + '</ul>' : ''}`, ok: Q.who }),
  goal: () => ({ h: 'What comes first?', p: 'You can change this with each new block.', body: `<ul class="list" role="radiogroup">${Object.entries(FOCI).map(([k, [a, b]]) => radio({ label: a, sub: b, on: K.focus === k, act: `sFocus:${k}` })).join('')}</ul>`, ok: 1 }),
  level: () => ({ h: 'How much have you trained?', p: 'Your first sessions fine-tune the weights.', body: `<ul class="list" role="radiogroup">${[['new', 'New to this', 'We start with the basic version of each exercise'], ['some', 'On and off', 'You know the main lifts'], ['reg', 'Regularly', 'Most weeks for the last six months']].map(([k, a, b]) => radio({ label: a, sub: b, on: Q.level === k, act: `sLevel:${k}` })).join('')}</ul>`, ok: Q.level }),
  time: () => ({ h: 'How much time do you have?', p: 'You can change this later.', body: `<p class="gh" style="margin-inline:0">Days a week</p>${seg('Days a week', [3, 4, 5, 6], K.days, 'sDays')}<p class="gh" style="margin-inline:0">Minutes a session</p>${seg('Minutes a session', [20, 30, 45, 60], K.min, 'sMin')}`, ok: 1 }),
  kit: () => ({ group: true, h: 'What do you have at home?', p: 'We only plan what you can do with it.', body: catalogue(Q.kit, 'sKit', (id) => EQ_NOTE[id] || '', (g) => (g === 'Free weights' && Q.kit.includes('kb') ? `<p class="gh">Your kettlebells, in kg</p><div class="chips wrap" style="margin-top:0;padding-inline:16px">${KB_SIZES.map((k) => `<button class="chip num" aria-pressed="${Q.bells.includes(k)}" aria-label="${k} kg" data-do="sBell:${k}">${k}</button>`).join('')}</div>` : '')), ok: 1, label: Q.kit.length ? `Continue with ${plural(Q.kit.length, 'item')}` : 'Continue without equipment' }),
  week: () => ({ h: 'Your first week', p: `${FOCI[K.focus][0]}, ${K.days} days, about ${K.min} min each${Q.who === 'teen' ? '. Teen setup: lighter weights, technique first' : ''}.`, body: `${weekList(false)}<p class="foot" style="margin-top:14px">General fitness guidance, not medical advice. If something hurts, stop.</p>`, ok: 1, label: 'Start training' }),
};
function render(el) {
  const name = steps()[Q.step]; const v = V[name](); const keep = el.dataset.step === name ? $('.body', el)?.scrollTop || 0 : 0; const changed = el.dataset.step && el.dataset.step !== name; el.dataset.step = name;
  el.style.background = v.group ? 'var(--bg-group)' : ''; el.classList.toggle('group', !!v.group);
  el.innerHTML = `<header class="nav">${Q.step ? `<button class="ib" data-do="sBack" aria-label="Back">${ic('back')}</button>` : `<button class="ib" data-do="sClose" aria-label="Close setup">${ic('x')}</button>`}<div class="t always dim" style="font-weight:400;font-size:var(--t-sub)">${Q.step ? `${Q.step} of ${steps().length - 1}` : ''}</div><div style="width:44px"></div></header>
  <div class="body" ${v.mid ? 'style="display:flex;flex-direction:column;justify-content:center"' : ''}>${v.h ? `<h1 class="large" tabindex="-1">${v.h}</h1><p class="lede" style="margin:8px 0 18px">${esc(v.p)}</p>` : ''}${v.body}</div>
  <div class="bar">${v.bar || `<button class="btn main" data-do="sNext" ${v.ok ? '' : 'disabled'}>${v.label || 'Continue'}</button>`}</div>`;
  $('.body', el).scrollTop = keep; more(el); $('.body', el).addEventListener('scroll', () => more(el), { passive: true }); if (changed) $('h1', el)?.focus({ preventScroll: true });
}
on({
  setup: () => { closeSheet(true); Object.assign(Q, { step: 0, who: null, level: null, kit: [], bells: [] }); clearSearch(); openFull({ label: 'Set up', render }); },
  sNext: () => { if (Q.step === steps().length - 1) { S.teen = Q.who === 'teen'; closeFull(); showTab('today'); toast('Set up. This prototype keeps showing the sample week.'); return; } Q.step += 1; clearSearch(); if (steps()[Q.step] === 'week') K.week = proposed(Q.kit, Q.who === 'teen' || Q.level === 'new'); refresh(); },
  sBack: () => { Q.step -= 1; refresh(); }, sClose: () => closeFull(),
  sWho: (v) => { Q.who = v; refresh(); }, sLevel: (v) => { Q.level = v; refresh(); }, sFocus: (v) => { K.focus = v; refresh(); }, sDays: (v) => { K.days = +v; refresh(); }, sMin: (v) => { K.min = +v; refresh(); },
  sBell: (k) => { k = +k; Q.bells = Q.bells.includes(k) ? Q.bells.filter((x) => x !== k) : [...Q.bells, k]; refresh(); },
  sKit: (id) => { Q.kit = Q.kit.includes(id) ? Q.kit.filter((x) => x !== id) : [...Q.kit, id]; refresh(); },
  sImport: () => sheet({ title: 'Bring your data over', body: () => '<ol class="list">' + ['In Workout Tracker, open Settings and export your data. It saves a CSV file.', 'Come back here and choose that file.', 'Your history, weights, levels and retests come across, and the 12-week program picks up at the current week.'].map((t, i) => `<li><div class="row"><span class="dim num">${i + 1}</span><span class="g">${t}</span></div></li>`).join('') + '</ol><p class="gf">Workout Tracker is not changed.</p>', bar: () => '<button class="btn main" data-do="sFile">Choose file</button>' }),
  sFile: () => { closeSheet(); toast('Import is not part of the prototype'); },
});
