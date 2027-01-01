// Silhouettes for the design concepts. Placeholders, not the instruction drawings.
import { EX } from './data.js';

const r1 = (n) => Math.round(n * 10) / 10;
/** A limb that narrows from one joint to the next. */
function limb([x1, y1, a], [x2, y2, b]) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1; const t = Math.atan2(y2 - y1, x2 - x1); const k = Math.acos(Math.max(-1, Math.min(1, (a - b) / d)));
  const p = (x, y, r, s) => `${r1(x + r * Math.cos(t + s * k))},${r1(y + r * Math.sin(t + s * k))}`;
  return `<path d="M${p(x1, y1, a, 1)}L${p(x2, y2, b, 1)}L${p(x2, y2, b, -1)}L${p(x1, y1, a, -1)}z"/><circle cx="${x1}" cy="${y1}" r="${a}"/><circle cx="${x2}" cy="${y2}" r="${b}"/>`;
}
const arm = (s, e, h) => limb([...s, 3.3], [...e, 2.5]) + limb([...e, 2.5], [...h, 1.8]);
const leg = (h, k, a, toe) => limb([...h, 5.2], [...k, 3.7]) + limb([...k, 3.7], [...a, 2.1]) + limb([...a, 2.1], [...toe, 1.5]);
const head = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.5" ry="5.4"/>`;
const neck = (a, b) => limb([...a, 2.3], [...b, 2.6]);
const side = (s, h) => limb([...s, 5.6], [...h, 5.3]);
const front = (w, y, hy, x = 50) => limb([x - w, y, 4.2], [x - 3.6, hy, 4.9]) + limb([x + w, y, 4.2], [x + 3.6, hy, 4.9]) + `<path d="M${x - w},${y - 3}h${2 * w}l${3.6 - w},${hy - y + 6}h-7.200z"/>`;
const bell = (x, y) => `<path d="M${x - 3.6},${y}c-.8,-8 8,-8 7.200,0" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="${x}" cy="${y + 3.5}" r="5"/>`;
const bar = (y) => `<path d="M4,${y}H96M12,${y}V104M88,${y}V104" stroke="currentColor" stroke-width="2.200"/>`;
const far = (s) => `<g opacity=".62">${s}</g>`;
const P = {
  hang: bar(8) + arm([43, 36], [40, 22], [40, 9]) + arm([57, 36], [60, 22], [60, 9]) + head(50, 28) + front(7, 37, 58) + leg([46, 60], [46.500, 78], [47, 94], [45, 99]) + leg([54, 60], [53.500, 78], [53, 94], [55, 99]),
  pull: bar(16) + arm([42, 28], [33, 34], [35, 17]) + arm([58, 28], [67, 34], [65, 17]) + neck([50, 24], [50, 14]) + head(50, 11) + front(8, 28, 50) + leg([46, 52], [45, 70], [48, 86], [46, 91]) + leg([54, 52], [55, 70], [52, 87], [54, 92]),
  band: bar(12) + `<path d="M50,12C44,40 44,60 48,76M50,12C56,40 56,60 52,76" fill="none" stroke="currentColor" stroke-width="1.600" opacity=".7"/>` + arm([42, 34], [34, 27], [37, 13]) + arm([58, 34], [66, 27], [63, 13]) + neck([50, 30], [50, 22]) + head(50, 21) + front(8, 35, 56) + leg([46, 58], [44, 74], [49, 78], [53, 82]) + leg([54, 58], [55, 76], [54, 92], [56, 97]),
  row: `<path d="M50,72H92M57,72V101M85,72V101" stroke="currentColor" stroke-width="3.600"/>` + far(leg([30, 55], [41, 76], [38, 98], [45, 99.500])) + leg([29, 55], [30, 77], [21, 98], [28, 99.500]) + side([56, 45], [30, 54]) + neck([58, 44], [66, 40]) + head(68, 38) + far(arm([58, 46], [63, 58], [66, 70])) + arm([54, 46], [41, 41], [46, 57]) + bell(46, 62),
  swing: far(leg([44, 60], [48, 79], [46, 98], [53, 99.500])) + leg([43, 60], [43, 79], [40, 98], [47, 99.500]) + side([45, 37], [43, 58]) + neck([45, 34], [46, 26]) + head(47, 23) + arm([47, 38], [59, 41], [71, 41]) + bell(75, 40),
  carry: arm([41.500, 37], [37, 50], [38, 63]) + arm([58.500, 37], [63, 50], [63, 64]) + neck([50, 34], [50, 26]) + head(50, 22) + front(8, 37, 59) + leg([46, 61], [45, 80], [44, 97], [41, 100]) + leg([54, 61], [56, 79], [55, 95], [58, 99]) + bell(63, 70),
  squat: far(leg([36, 72], [58, 69], [49, 97], [57, 99.500])) + leg([35, 73], [55, 71], [45, 97], [53, 99.500]) + side([45, 50], [35, 70]) + neck([46, 47], [49, 39]) + head(50, 36) + arm([47, 52], [55, 62], [59, 53]) + bell(60, 49),
  press: arm([41.500, 37], [36, 49], [39, 60]) + arm([58.500, 36], [64, 24], [62, 11]) + bell(62, 3) + neck([50, 34], [50, 26]) + head(50, 22) + front(8, 37, 59) + leg([46, 61], [44, 80], [43, 97], [39, 100]) + leg([54, 61], [56, 80], [57, 97], [61, 100]),
  hinge: far(leg([32, 57], [43, 76], [39, 98], [46, 99.500])) + leg([31, 57], [39, 77], [34, 98], [41, 99.500]) + side([54, 42], [32, 56]) + neck([56, 41], [63, 36]) + head(65, 34) + arm([54, 44], [55, 57], [56, 69]) + bell(56, 76),
  rower: `<path d="M8,90H92M18,90V100M82,90V100" stroke="currentColor" stroke-width="2.600"/><circle cx="84" cy="74" r="12" opacity=".85"/><path d="M55,62L82,66" stroke="currentColor" stroke-width="1"/>` + far(leg([36, 82], [56, 69], [70, 84], [73, 78])) + leg([35, 82], [54, 71], [68, 85], [72, 79]) + side([30, 58], [35, 80]) + neck([30, 55], [31, 47]) + head(31.500, 44) + arm([32, 60], [43, 67], [55, 62]) + `<path d="M29,88H43" stroke="currentColor" stroke-width="3.600"/>`,
  stretch: far(arm([46, 43], [52, 30], [53, 17])) + leg([48, 68], [36, 97], [18, 97], [12, 99]) + leg([48, 68], [68, 71], [67, 97], [75, 99.500]) + side([46, 44], [48, 66]) + neck([46, 41], [47, 33]) + head(47.500, 30) + arm([46, 43], [47, 29], [49, 15]),
  walk: far(arm([50, 37], [41, 47], [39, 59])) + far(leg([48, 60], [45, 80], [32, 93], [33, 99])) + leg([49, 60], [58, 78], [60, 97], [67, 99])  + side([50, 38], [48, 58]) + neck([50, 35], [52, 27]) + head(53, 24) + arm([50, 38], [58, 49], [67, 52]),
};
const BY = { hang: 'hang', scap: 'hang', negs: 'pull', bandpu: 'band', row: 'row', swing: 'swing', emom: 'swing', carry: 'carry', goblet: 'squat', press: 'press', deadlift: 'hinge', rowint: 'rower', easyrow: 'rower', complex: 'press', cossack: 'squat', walk: 'walk' };
const PAT = { Squat: 'squat', Hinge: 'hinge', Push: 'press', Pull: 'row', Carry: 'carry', Cardio: 'walk', Core: 'stretch', Mobility: 'stretch' };
export const poseOf = (it) => (it.r ? 'stretch' : BY[it.ex] || PAT[EX[it.ex].pattern] || 'carry');

/** A studio with a figure against the light. wide puts the figure to the right, clear of the words. */
export function studio(pose, wide) {
  const W = wide ? 200 : 100; const H = wide ? 130 : 112; const n = wide ? 5 : 3; const g = `st${wide ? 'w' : 'n'}`;
  return `<svg class="studio" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--st1)"/><stop offset=".78" stop-color="var(--st2)"/><stop offset=".79" stop-color="var(--st3)"/><stop offset="1" stop-color="var(--st4)"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#${g})"/>${Array.from({ length: n }, (_, i) => `<rect x="${(W / n) * i + 3}" y="-4" width="${W / n - 6}" height="${H * 0.7}" fill="var(--pane)"/>`).join('')}
  <g transform="${wide ? 'translate(98 22) scale(1.020)' : `translate(11 ${H - 90}) scale(.78)`}" fill="currentColor" color="var(--figure)"><ellipse cx="50" cy="101" rx="40" ry="2.600" opacity=".35"/>${P[pose]}</g></svg>`;
}
