// Equipment, locations, and the profile sheet.
import { CATALOG, EQ, EQ_NOTE, KB_SIZES, LOCATIONS } from './data.js';
import { S, have } from './state.js';
import { on, push, refresh, sheet, closeSheet, menu, ask, toast, esc, ic, link, pick, seg, itemName, plural } from './ui.js';
import { searchBox, onType } from './library.js';
import { relevel } from './progress.js';

const bellText = () => { const own = KB_SIZES.filter((k) => S.bells[k]); return own.length ? `${own.map((k) => (S.bells[k] === 2 ? `${k} (two)` : k)).join(', ')} kg` : 'No weights added'; };
export const sub = (id) => (id === 'kb' ? bellText() : EQ_NOTE[id] || '');
/** Sessions this week that would need a swap with this kit. */
const clashes = (kit) => S.week.filter((s) => ['today', 'upcoming', 'missed', 'optional'].includes(s.status)).map((s) => [s, s.items.filter((x) => x.ex && !have(x.ex, kit))]).filter(([, l]) => l.length);

export const gearScreen = { title: 'Equipment', group: true, large: true,
  actions: () => `<button class="ib" data-do="locMenu" aria-label="Locations">${ic('more')}</button>`,
  body() {
    const kit = S.kit[S.loc]; const c = clashes(kit);
    return `<div style="margin-top:14px">${seg('Location', Object.keys(S.kit), S.loc, 'loc')}</div>
    ${c.length ? `<ul class="list" style="margin-top:18px">${link({ label: `${plural(c.length, 'session')} this week ${c.length === 1 ? 'needs' : 'need'} swaps`, sub: `Not everything planned fits your ${S.loc} equipment`, act: 'clashes' })}</ul>` : `<p class="gf">Everything planned this week works here.</p>`}
    ${CATALOG.map(([g, l]) => [g, l.filter(([id]) => kit.includes(id))]).filter(([, l]) => l.length).map(([g, l]) => `<p class="gh">${g}</p><ul class="list">${l.map(([id, n]) => link({ label: n, sub: sub(id), act: id === 'kb' ? 'bells' : `gearItem:${id}` })).join('')}</ul>`).join('')}
    <ul class="list" style="margin-top:26px"><li><button class="row act" data-do="gearAdd"><span class="g">Add equipment</span></button></li></ul>`;
  } };

let q = ''; onType('gearq', (v) => { q = v; });
export const catalogue = (kit, act, note = sub, after = () => '') => { const l = CATALOG.map(([g, x]) => [g, x.filter(([, n]) => n.toLowerCase().includes(q.trim().toLowerCase()))]).filter(([, x]) => x.length); return `${searchBox('gearq', q, 'Search')}${l.map(([g, x], i) => `<p class="gh ${i ? '' : 'first'}">${g}</p><ul class="list">${x.map(([id, n]) => pick({ label: n, sub: kit.includes(id) ? note(id) : '', on: kit.includes(id), act: `${act}:${id}` })).join('')}</ul>${after(g)}`).join('') || '<p class="gh">No match</p>'}`; };
export const clearSearch = () => { q = ''; };

export const bellsScreen = { title: 'Kettlebells', group: true, large: true,
  body: () => `<p class="gf" style="margin-top:6px">Your plan only uses weights you own.</p><ul class="list" style="margin-top:14px">${KB_SIZES.map((k) => `<li><div class="row" style="padding:4px 0"><button class="row ${S.bells[k] ? 'on' : ''}" style="flex:1;width:auto;padding:8px 0" role="checkbox" aria-checked="${!!S.bells[k]}" data-do="bell:${k}"><span class="mark">${ic('check')}</span><span class="g num nw">${k} kg</span></button>${S.bells[k] ? `<button class="chip" aria-pressed="${S.bells[k] === 2}" data-do="two:${k}">I have two</button>` : ''}</div></li>`).join('')}</ul>` };

on({
  gear: () => { closeSheet(true); push(gearScreen); }, loc: (l) => { S.loc = l; refresh(); }, bells: () => push(bellsScreen),
  bell: (k) => { S.bells[k] = S.bells[k] ? 0 : 1; relevel(); refresh(); }, two: (k) => { S.bells[k] = S.bells[k] === 2 ? 1 : 2; refresh(); },
  gearAdd: () => { q = ''; sheet({ title: `Add to ${S.loc}`, tall: true, body: () => catalogue(S.kit[S.loc], 'gearT'), bar: () => '<button class="btn main" data-do="closeSheet">Done</button>', onClose: () => setTimeout(refresh) }); },
  gearT: (id) => { const k = S.kit[S.loc]; S.kit[S.loc] = k.includes(id) ? k.filter((x) => x !== id) : [...k, id]; refresh(); },
  gearItem: (id) => menu(EQ[id], [[`Remove from ${S.loc}`, `gearT:${id}`, 'del', 'Planned sessions are checked again']]),
  locMenu: () => menu('Locations', [['Add a location', 'locNew'], ...(S.loc === 'Home' ? [] : [[`Remove ${S.loc}`, `locDel:${S.loc}`, 'del']])]),
  locNew: () => { const n = Object.keys(S.kit).includes('Other') ? null : 'Other'; if (n) { S.kit[n] = []; S.loc = n; refresh(); toast('Added. Naming comes in the real app.'); } else toast('One extra location in the prototype'); },
  locDel: (l) => ask(`Remove ${l}?`, 'Its equipment list goes. Your workouts and history stay.', [['Remove', `locGone:${l}`, 'danger'], ['Cancel', null]]), locGone: (l) => { delete S.kit[l]; S.loc = 'Home'; refresh(); },
  clashes: () => sheet({ title: `Swaps for ${S.loc}`, body: () => { const c = clashes(S.kit[S.loc]); return c.length ? c.map(([s, l]) => `<p class="gh">${s.day}, ${esc(s.name)}</p><ul class="list">${l.map((x) => link({ label: itemName(x), sub: 'Choose what replaces it', act: `daySwap:${s.id}:${s.items.indexOf(x)}` })).join('')}</ul>`).join('') : '<p class="gh">All sorted. Everything planned works here.</p>'; }, onClose: () => setTimeout(refresh) }),

  profile: () => sheet({ title: 'Profile', tall: true, body: () => `<ul class="list">${link({ label: 'Equipment', sub: `${S.loc}, ${plural(S.kit[S.loc].length, 'item')}`, act: 'gear' })}${link({ label: 'Set up again', sub: 'Goals, level, days, adult or teen', act: 'setup' })}</ul>
    <p class="gh">Workout</p><ul class="list"><li><button class="row" role="switch" aria-checked="${S.sound}" data-do="soundSet"><span class="g"><span>Sounds</span><span class="sub">When a rest, hold or interval ends</span></span><span class="sw"></span></button></li></ul>
    <p class="gh">Your data</p><ul class="list">${link({ label: 'Back up now', sub: S.backup ? `Last backup ${S.backup} days ago` : 'Backed up today', act: 'backup' })}</ul><p class="gf">Everything is on this phone only. HomeGym reminds you every month to save a copy.</p>
    <p class="gh">Appearance</p>${seg('Appearance', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], S.look, 'look')}
    <p class="gh">For this review only: text size</p>${seg('Text size', [['auto', 'Phone'], ['17', 'Default'], ['23', 'Large'], ['36', 'Largest']], S.text, 'text')}
    <p class="gf">Phone follows your iPhone's text size.</p>
    <p class="gh">Screens to review</p><ul class="list">${[['Today and the week', 'tour:today'], ['Workout mode', 'tour:workout'], ['Swap an exercise', 'tour:swap'], ['Build your own', 'tour:build'], ['Make me a session', 'tour:make'], ['Equipment', 'tour:equipment'], ['Library', 'tour:library'], ['Exercise detail', 'tour:exercise'], ['Progress and forecast', 'tour:lift'], ['The plan ahead', 'tour:plan'], ['Start a new block', 'tour:block'], ['First-time setup', 'tour:setup']].map(([a, b]) => link({ label: a, act: b })).join('')}</ul>
    <p class="gf">Prototype with sample data. Nothing is saved, and reloading starts again.</p>` }),
  soundSet: () => { S.sound = !S.sound; refresh(); }, backup: () => { S.backup = 0; refresh(); toast('The real app saves a file here'); },
  look: (v) => { S.look = v; if (v === 'auto') delete document.documentElement.dataset.mode; else document.documentElement.dataset.mode = v; refresh(); },
  text: (v) => { S.text = v; document.documentElement.style.fontSize = v === 'auto' ? '' : `${v}px`; refresh(); },
});
