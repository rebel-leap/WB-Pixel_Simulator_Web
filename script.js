/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

import { L, t } from './WB-Pixel_I18n.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SPECTRUM_STOPS, GRID_STEPS, sToRgbFloat, sToRgb255, rgbToS } from './WB-Pixel_Converter.js';
import { createWBModel, layerZ } from './WB-Pixel_Model.js';
import * as M from './WB-Pixel_Metrology.js';
import { Plot } from './WB-Pixel_Charts.js';
import { Audit, SCHEMA, SITE_VERSION, esc, toCSV, download, downloadDataUrl, bibtex, runValidation, runSpectralValidation, reportHTML } from './WB-Pixel_Lab.js';

const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat('en-US');
const nf = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '—');
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE_KEY = 'wbp-console-v3';
const FILE_PREFIX = 'wb-pixel';

const HUES = { blue: '#1B5CFF', cyan: '#0093AE', green: '#0E9F6E', amber: '#C77700', red: '#D92D20', violet: '#6D3AD6', magenta: '#C81E78', ink: '#0D1526' };
const MODES = ['model', 'analysis', 'setup', 'studio', 'image', 'protocol', 'validation'];
const MODE_INDEX = { model: 0, analysis: 1, setup: 2, studio: 2, image: 3, protocol: 4, validation: 5 };

const S = {
  mode: 'model',
  s: 0.42,
  brushS: 0.3,
  brushSize: 1,
  eraser: false,
  gridLines: true,
  white: 'D65',
  eotf: 'srgb',
  opt: { peak: 400, black: 0.05, ambient: 50, flare: 0.005 },
  cal: { gr: 1, gg: 1, gb: 1, or: 0, og: 0, ob: 0 },
  emitter: { ...M.DEFAULT_EMITTER },
  source: null,
  material: null,
  loss: M.defaultLoss(),
  view: { gap: 0, speed: 1.2, light: 2, rotate: !reduced, guides: true, base: false, wire: false, result: true },
  analysis: { de: '2000', tol: 2, n: 41, spd: 81, seed: 20260 },
  session: { operator: '', institution: '' },
  array: null,
  image: null,
  imageMode: 'reproduced',
  imageJob: 0,
  proto: { kind: 'sweep', n: 41, seed: 20260, rows: [], filter: 'all', search: '', sort: 'i', asc: true, sel: new Set(), running: false },
  validation: []
};

const audit = new Audit();
const plots = {};
let chartsDirty = true;
let renderer = null, controls = null, previewRenderer = null, previewControls = null;
let demoModel = null, keyLight = null, guidesGroup = null, markerBead = null;
let boardCell = 0, hoverCell = null, stroke = null, lastCell = null, drawerRow = null;

const timer = new THREE.Timer();
timer.connect(document);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);
scene.fog = new THREE.Fog(0xffffff, 10, 24);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
camera.position.set(2.9, 2.1, 5);
const previewCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 60);
previewCamera.position.set(3.1, 2.3, 5.4);

const board = document.createElement('canvas');
const boardCtx = board.getContext('2d');
const ctx2d = $('canvas-2d').getContext('2d');
const imageCtx = $('image-canvas-2d').getContext('2d');
const thumbCtx = $('image-thumb').getContext('2d');
thumbCtx.setTransform(2, 0, 0, 2, 0, 0);

const css = (c) => 'rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')';
const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

function toast(msg, type) {
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'ok');
  el.textContent = msg;
  $('toast-root').appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(function () {
    el.classList.remove('show');
    setTimeout(function () { el.remove(); }, 300);
  }, 3400);
  while ($('toast-root').children.length > 3) $('toast-root').firstChild.remove();
}

function log(kind, event, value) {
  audit.log(kind, event, value);
  if (S.mode === 'validation') renderAudit();
}

function ctx() {
  return { white: S.white, eotf: S.eotf, opt: S.opt, cal: S.cal, emitter: S.emitter, de: S.analysis.de, spdSamples: S.analysis.spd, source: S.source, material: S.material, loss: S.loss };
}

function measureAt(s) {
  const m = M.measure(s, sToRgbFloat(s), ctx());
  m.rgb = { r: m.display.r, g: m.display.g, b: m.display.b };
  m.measuredRgb = m.rgb;
  m.targetRgb = sToRgb255(s);
  return m;
}

function physTable() {
  return M.physicsTable(ctx());
}

function physRgb(s) {
  return physTable().rgb[M.levelIndex(s)];
}

function quantError(s) {
  return M.deltaE2000(measureAt(s).lab, measureAt(M.levelIndex(s) / GRID_STEPS).lab);
}

function updateMeasuredUI() {
  const src = $('src-state');
  const mat = $('mat-state');
  src.textContent = S.source ? 'طيف مقاس: ' + S.source.name : 'نموذج غاوسي معاير على D65';
  src.classList.toggle('on', !!S.source);
  mat.textContent = S.material
    ? 'طيف مقاس: ' + S.material.name + ' · ' + S.material.levels.length + ' منحنى · ' + S.material.nm.length + ' طول موجي'
    : 'نطاقات غاوسية محلولة لكل S';
  mat.classList.toggle('on', !!S.material);
  $('btn-src-clear').disabled = !S.source;
  $('btn-mat-clear').disabled = !S.material;
  $('btn-em-optimize').disabled = !!S.material;
}

const LOSS_KEYS = ['open', 'closed', 'aperture', 'surface', 'electrode', 'glass', 'scatter', 'mirror', 'outcoupling'];
const LOSS_NAMES = {
  aperture: ['فتحة البكسل', 'Pixel aperture'],
  surface: ['انعكاس سطحي الزجاج', 'Reflection at the two glass surfaces'],
  electrode: ['الأقطاب الشفافة', 'Transparent electrodes'],
  glass: ['امتصاص الزجاج', 'Glass absorption'],
  scatter: ['تشتت إضافي', 'Extra scattering'],
  mirror: ['المرآة الخلفية', 'Rear mirror'],
  outcoupling: ['ضوء محتبس لا يخرج', 'Light trapped inside'],
  open: ['الطبقة السوداء وهي مفتوحة', 'Black layer while open']
};
const LOSS_REFS = {
  transmissive: {
    aperture: ['den Boer، كتاب AMLCD: 40–70%. الوسط افتراض', 'den Boer, AMLCD book: 40–70%. Midpoint is an assumption'],
    open: ['Talukder 2019 (65.6%)، Strand 2021 (76%)', 'Talukder 2019 (65.6%), Strand 2021 (76%)'],
    surface: ['فرينل n=1.5 (4%)، Corning AR (0.65%)', 'Fresnel n=1.5 (4%), Corning AR (0.65%)'],
    electrode: ['محسوب من n,k: König 2014، Minenkov 2024', 'Computed from n,k: König 2014, Minenkov 2024'],
    glass: ['محسوب من k: SCHOTT N-BK7، Rubin 1985. السماكة 1.4 مم افتراض', 'Computed from k: SCHOTT N-BK7, Rubin 1985. 1.4 mm thickness is an assumption'],
    scatter: ['صفر: تشتت الخلية داخل قياسها. أي زيادة افتراض', 'Zero: cell scattering is inside its measurement. Any extra is an assumption']
  },
  reflective: {
    aperture: ['افتراض (85–95%)', 'Assumption (85–95%)'],
    mirror: ['محسوب من n,k: ألمنيوم Rakić 1995، فضة Johnson 1972', 'Computed from n,k: aluminium Rakić 1995, silver Johnson 1972'],
    outcoupling: ['Yang, Hagedon, Heikenfeld 2011: 5–20%', 'Yang, Hagedon, Heikenfeld 2011: 5–20%']
  }
};
const STOP_NAMES = [['أبيض', 'White'], ['أصفر', 'Yellow'], ['برتقالي', 'Orange'], ['أحمر', 'Red'], ['بنفسجي', 'Violet'], ['أزرق', 'Blue'], ['أخضر', 'Green'], ['سماوي', 'Cyan'], ['سماوي أعمق', 'Deeper cyan'], ['قريب من الأسود', 'Near black'], ['أسود', 'Black']];

function lossPresetName() {
  const set = M.LOSS_PRESETS[S.loss.mode];
  return Object.keys(set).find((k) => LOSS_KEYS.every((q) => Math.abs(set[k][q] - S.loss[q]) < 1e-9)) || null;
}

function lossText() {
  if (!S.loss.on) return L('بلا فقد بصري (نموذج مثالي)', 'No optical loss (ideal model)');
  const mode = S.loss.mode === 'reflective' ? L('عاكس', 'reflective') : L('مضاء من الخلف', 'backlit');
  const o = S.loss;
  return L('محسوب', 'Included') + ' · ' + mode + ' · ' + L('خلية', 'cell') + ' ' + o.open + '% / ' + o.closed + '% · ' + L('فتحة', 'aperture') + ' ' + o.aperture + '% · ' +
    L('سطح', 'surface') + ' ' + o.surface + '% · ' + L('قطب', 'electrode') + ' ' + o.electrode + '% · ' + L('زجاج', 'glass') + ' ' + o.glass + '% · ' + L('تشتت', 'scatter') + ' ' + o.scatter + '%' +
    (o.mode === 'reflective' ? ' · ' + L('مرآة', 'mirror') + ' ' + o.mirror + '% · ' + L('احتباس', 'trapped') + ' ' + o.outcoupling + '%' : '');
}

function syncLoss() {
  $('loss-on').checked = S.loss.on;
  for (const b of $('loss-mode').children) b.classList.toggle('on', b.dataset.mode === S.loss.mode);
  const preset = lossPresetName();
  for (const b of $('loss-preset').children) b.classList.toggle('on', b.dataset.preset === preset);
  for (const k of LOSS_KEYS) {
    $('loss-' + k).value = S.loss[k];
    $('loss-' + k + '-v').textContent = Number(S.loss[k]).toFixed(k === 'closed' && S.loss[k] < 1 ? 3 : k === 'glass' || k === 'surface' ? 2 : 1) + '%';
  }
  $('loss-ar').checked = S.loss.surface <= M.SURFACE_COATED;
  $('loss-reflective').classList.toggle('hidden', S.loss.mode !== 'reflective');
  $('loss-open').disabled = !!S.material;
  $('loss-closed').disabled = !!S.material;
  $('loss-material-note').textContent = S.material
    ? 'توجد مادة مقاسة: يُؤخذ امتصاصها من ملفك، فلا تُستعمل نفاذية الخلية هنا. إن كان قياسك يشمل انعكاس الزجاج فاجعل انعكاس السطح صفراً.'
    : 'نفاذية الخلية مأخوذة من قياس يشمل انعكاس وجهي زجاجها، فيُستبعد هذا الانعكاس حتى لا يُحسب مرتين.';
  const chip = $('chip-loss');
  chip.textContent = !S.loss.on ? 'بلا فقد (مثالي)' : S.loss.mode === 'reflective' ? 'مع الفقد · عاكس' : 'مع الفقد · خلفي';
  chip.className = 'pill' + (S.loss.on ? ' warn' : '');
}

function setLoss(patch) {
  Object.assign(S.loss, patch);
  if (S.loss.closed > S.loss.open) {
    if (patch.open !== undefined) S.loss.closed = Math.min(S.loss.open, M.LOSS_LIMITS.closed[1]);
    else S.loss.open = S.loss.closed;
  }
  syncLoss();
}

function lossRef(id) {
  if (!Object.values(M.LOSS_PRESETS[S.loss.mode]).some((q) => q[id] === S.loss[id])) return L('قيمة أدخلها المستخدم', 'User value');
  const r = (S.loss.mode === 'reflective' && LOSS_REFS.reflective[id]) || LOSS_REFS.transmissive[id];
  return L(r[0], r[1]);
}

function lossVerdict(q) {
  const out = [];
  const cr = q.contrast;
  if (S.loss.mode === 'reflective') {
    out.push(q.white < 0.44
      ? L('الأبيض أغمق من الحبر الإلكتروني (44%).', 'White is darker than electronic ink (44%).')
      : L('الأبيض أسطع من الحبر الإلكتروني (44%)، بشرط وجود المادة.', 'White is brighter than electronic ink (44%), if the material exists.'));
    out.push(q.contrastRoom < 23
      ? L('التباين مع انعكاس السطح أقل من الحبر الإلكتروني (23:1).', 'Contrast including the surface reflection is lower than electronic ink (23:1).')
      : L('التباين مع انعكاس السطح أعلى من الحبر الإلكتروني (23:1)، بشرط وجود المادة.', 'Contrast including the surface reflection is higher than electronic ink (23:1), if the material exists.'));
  } else {
    out.push(cr < 5000
      ? L('التباين أقل بكثير من شاشة LCD جيدة (5000:1).', 'Contrast is far below a good LCD (5000:1).')
      : L('التباين يبلغ مستوى شاشة LCD جيدة (5000:1)، إن وُجدت المادة.', 'Contrast reaches the level of a good LCD (5000:1), if the material exists.'));
    out.push(q.white > 0.10
      ? L('الأبيض يمرّر ضوءاً أكثر من لوحة LCD ملونة (5–10%)، لأن التصميم بلا مستقطبات ولا مرشحات.', 'White passes more light than a colour LCD panel (5–10%), because the design has no polarisers or filters.')
      : L('الأبيض لا يمرّر ضوءاً أكثر من لوحة LCD ملونة (5–10%).', 'White passes no more light than a colour LCD panel (5–10%).'));
  }
  return out.join(' ');
}

const NEED = { contrast: 20, de: 3, white: 44 };
let needKey = '';
let needTimer = 0;

function syncNeed() {
  for (const k of Object.keys(NEED)) NEED[k] = Number($('need-' + k).value);
  $('need-contrast-v').textContent = NEED.contrast + ':1';
  $('need-de-v').textContent = NEED.de.toFixed(1);
  $('need-white-v').textContent = NEED.white + '%';
}

function cellPercent(v, atLeast) {
  const digits = v < 0.1 ? 3 : v < 10 ? 2 : 1;
  const k = Math.pow(10, digits);
  return ((atLeast ? Math.ceil(v * k - 1e-9) : Math.floor(v * k + 1e-9)) / k).toFixed(digits) + '%';
}

function renderNeed() {
  syncNeed();
  const host = $('need-report');
  const reflective = S.loss.mode === 'reflective';
  $('need-mode').textContent = S.loss.on && !S.material ? (reflective ? L('عاكس', 'Reflective') : L('مضاء من الخلف', 'Backlit')) : '—';
  if (!S.loss.on || S.material) {
    clearTimeout(needTimer);
    needKey = '';
    host.innerHTML = '<p>' + (S.material
      ? L('لديك مادة مقاسة، فامتصاصها معروف. أزلها لتحسب مواصفة مادة مطلوبة.', 'A measured material is loaded, so its absorption is known. Remove it to calculate a required specification.')
      : L('فعّل «احسب الفقد البصري» في اللوحة الجانبية أولاً.', 'Turn on “Include optical loss” in the side panel first.')) + '</p>';
    return;
  }
  const key = M.physicsKey(ctx()) + JSON.stringify(NEED);
  if (key === needKey) return;
  needKey = key;
  host.innerHTML = '<p>' + L('جارٍ الحساب…', 'Calculating…') + '</p>';
  clearTimeout(needTimer);
  needTimer = setTimeout(function () {
    const r = M.materialTargets(ctx(), NEED);
    const no = (text) => '<b>' + L('غير ممكن بهذه القيم. ', 'Not possible with these values. ') + '</b>' + text;
    const rows = [
      [L('التباين ', 'Contrast ') + NEED.contrast + ':1' + (reflective ? L(' مع انعكاس السطح', ' with the surface reflection') : ''),
        r.contrast.possible ? L('نفاذية الخلية مغلقة لا تزيد على ', 'Closed cell transmittance ≤ ') + cellPercent(r.contrast.closed)
          : no(L('انعكاس السطح وحده يمنع تجاوز ', 'The surface reflection alone prevents going above ') + r.contrast.best.toFixed(1) + ':1' + L(' حتى مع طبقة تُغلق تماماً.', ' even with a layer that closes completely.'))],
      [L('متوسط ΔE₀₀ لا يزيد على ', 'Mean ΔE₀₀ ≤ ') + NEED.de.toFixed(1),
        r.de.possible ? L('نفاذية الخلية مغلقة لا تزيد على ', 'Closed cell transmittance ≤ ') + cellPercent(r.de.closed)
          : no(L('نطاقات الامتصاص نفسها لا تنزل تحت ', 'The absorption bands themselves cannot go below ') + r.de.best.toFixed(2) + '.')],
      [L('الأبيض ', 'White ') + NEED.white + '%',
        r.white.possible ? L('نفاذية الخلية مفتوحة لا تقل عن ', 'Open cell transmittance ≥ ') + cellPercent(r.white.open, true)
          : no(L('الفتحة والزجاج والأقطاب لا تترك أكثر من ', 'Aperture, glass and electrodes leave no more than ') + r.white.best.toFixed(1) + '%.')]
    ];
    const summary = r.closed === null
      ? L('أحد هدفي التباين واللون غير ممكن بهذه القيم. خفّضه، أو قلّل فقداً آخر.', 'The contrast or the colour target cannot be met with these values. Lower it, or reduce another loss.')
      : L('يجب ألا تمرّر الخلية وهي مغلقة أكثر من ', 'When closed, the cell must pass no more than ') + cellPercent(r.closed) + L(' من الضوء.', ' of the light.');
    const table = rows.map((q) => '<tr><td>' + q[0] + '</td><td>' + q[1] + '</td></tr>').join('');
    const html = '<p class="verdict">' + summary + '</p><table><thead><tr><th>' + L('الهدف', 'Target') + '</th><th>' + L('المطلوب من الخلية (مع زجاجها)', 'Required from the cell (with its glass)') + '</th></tr></thead><tbody>' + table + '</tbody></table><p>' +
      L('للمقارنة: خلية بصبغة سوداء تمرّر 17.4% وهي مغلقة (Talukder 2019). ونوافذ بترسيب معدني تنزل تحت 0.001% (Strand 2021)، لكنها تحتاج حتى نحو 3 دقائق لتُعتم ولونها محايد. ', 'For comparison: a cell with black dye passes 17.4% when closed (Talukder 2019). Windows that deposit metal go below 0.001% (Strand 2021), but need up to about 3 minutes to darken and are colour-neutral. ') +
      L('هذه المواصفة تخص كمية الضوء فقط. وتبقى الحاجة إلى مادة يتغير لون امتصاصها مع S، ولا نعرف مادة كهذه.', 'This specification covers the amount of light only. A material whose absorption colour changes with S is still needed, and we know of none.') +
      (S.cal.gr === 1 && S.cal.gg === 1 && S.cal.gb === 1 && !S.cal.or && !S.cal.og && !S.cal.ob ? '' : L(' ولا تشمل «انحراف المادة» الذي ضبطته.', ' It does not include the material deviation you have set.')) + '</p>';
    host.innerHTML = html.replace(/\d[\d.]*%?–\d[\d.]*%?/g, '<bdi dir="ltr">$&</bdi>');
  }, 200);
}

function coatingTable() {
  const c = ctx();
  const reflective = S.loss.mode === 'reflective';
  const f = (v) => (v > 9999 ? '>9999' : v.toFixed(1)) + ':1';
  const line = function (name, surface) {
    const now = M.lossFigures(c, { surface });
    const best = M.lossFigures(c, { surface, closed: 0 });
    return '<tr' + (Math.abs(S.loss.surface - surface) < 1e-9 ? ' class="now"' : '') + '><td>' + name + '</td><td class="n">' + (now.white * 100).toFixed(1) + '%</td><td class="n">' + f(now.contrastRoom) + '</td><td class="n">' + f(best.contrastRoom) + '</td></tr>';
  };
  const a = M.lossFigures(c, { surface: M.SURFACE_PLAIN }).contrastRoom;
  const b = M.lossFigures(c, { surface: M.SURFACE_COATED }).contrastRoom;
  const gain = b / a;
  return '<div class="scroll"><h4>' + L('أثر طلاء منع الانعكاس', 'Effect of an anti-reflection coating') + '</h4><table><thead><tr><th>' + L('السطح', 'Surface') + '</th><th>' + L('الأبيض', 'White') + '</th><th>' + L('التباين في ضوء الغرفة', 'Contrast in room light') + '</th><th>' + L('أقصى تباين لو أُغلقت الطبقة تماماً', 'Highest contrast if the layer closed completely') + '</th></tr></thead><tbody>' +
    line(L('زجاج عادي (4%)', 'Plain glass (4%)'), M.SURFACE_PLAIN) + line(L('مع طلاء (0.65%)', 'With coating (0.65%)'), M.SURFACE_COATED) + '</tbody></table><p>' +
    (gain > 1.2 ? L('الطلاء يضاعف التباين ', 'The coating multiplies contrast by ') + gain.toFixed(1) + L(' مرة هنا.', ' here.') : L('الطلاء لا يغيّر التباين كثيراً هنا، لأن الطبقة نفسها هي ما يحدّه.', 'The coating changes contrast little here, because the layer itself is what limits it.')) + ' ' +
    (reflective ? L('يفترض الحساب أسوأ حالة: أن انعكاس السطح يصل إلى عينك كله. إمالة الشاشة تقلله.', 'The calculation assumes the worst case, that all of the surface reflection reaches your eye. Tilting the screen reduces it.') : L('محسوب عند الإضاءة المحيطة وذروة الإضاءة المختارتين.', 'Calculated at the chosen ambient illuminance and peak luminance.')) + '</p></div>';
}

function renderLoss() {
  const host = $('loss-report');
  const q = M.lossSummary(ctx());
  const ideal = q ? q.ideal : M.physicsTable({ ...ctx(), loss: null });
  $('loss-mode-label').textContent = q ? (S.loss.mode === 'reflective' ? L('عاكس', 'Reflective') : L('مضاء من الخلف', 'Backlit')) : '—';
  const curve = (t, f) => { const pts = []; for (let i = 0; i < t.N; i += 4) { const v = f(t.Y[i], t); if (Number.isFinite(v)) pts.push([i / GRID_STEPS, v]); } return pts; };
  const cap = 60;
  const idealC = curve(ideal, (y, t) => (y > t.Y[0] / cap ? t.Y[0] / y : NaN));
  const seriesY = [{ name: 'مثالي بلا فقد', color: HUES.ink, dash: [5, 4], width: 1.3, pts: curve(ideal, (y) => y * 100) }];
  const seriesC = [{ name: 'مثالي بلا فقد', color: HUES.ink, dash: [5, 4], width: 1.3, pts: idealC }];
  if (q) {
    seriesY.push({ name: 'مع الفقد', color: HUES.red, width: 2.1, pts: curve(q.table, (y) => y * 100) });
    seriesC.push({ name: 'مع الفقد', color: HUES.red, width: 2.1, pts: curve(q.table, (y, t) => Math.min(cap, t.Y[0] / y)) });
  }
  plots.lossY.setSpec({ title: 'Light output', x: { min: 0, max: 1 }, y: { min: 0, max: 105 }, xLabel: 'شدّة الطرح S', yLabel: 'الضوء الخارج %', xDigits: 1, yDigits: 0, series: seriesY, vlines: [{ x: S.s, color: HUES.magenta, label: 'S', dash: [3, 3] }] });
  plots.lossC.setSpec({ title: 'Contrast', x: { min: 0, max: 1 }, y: { min: 0, max: cap }, xLabel: 'شدّة الطرح S', yLabel: 'التباين', xDigits: 1, yDigits: 0, series: seriesC, vlines: [{ x: S.s, color: HUES.magenta, label: 'S', dash: [3, 3] }] });
  renderNeed();
  if (!q) {
    host.innerHTML = '<p class="wide">' + L('الفقد البصري غير مفعّل، فالنتائج المعروضة كلها لجهاز مثالي لا يمكن صنعه. فعّل «احسب الفقد البصري» في اللوحة الجانبية لترى تقديراً أقرب إلى الواقع.', 'Optical loss is off, so every result shown is for an ideal device that cannot be built. Turn on “Include optical loss” in the side panel for a more realistic estimate.') + '</p>';
    return;
  }
  const pc = (v) => (v * 100).toFixed(1) + '%';
  const steps = q.steps.map((st) => '<tr><td>' + L(LOSS_NAMES[st.id][0], LOSS_NAMES[st.id][1]) + '</td><td class="n">' + pc(st.t) + '</td><td class="n">' + pc(st.left) + '</td><td>' + (st.id === 'open' && S.material ? L('طيف مقاس', 'Measured spectrum') : lossRef(st.id)) + '</td></tr>').join('');
  const colours = STOP_NAMES.map(function (name, k) {
    const i = Math.round((k / 10) * GRID_STEPS);
    const c = q.table.rgb[i];
    return '<tr' + (Math.abs(S.s - k / 10) < 0.0006 ? ' class="now"' : '') + '><td class="n">' + (k / 10).toFixed(1) + '</td><td><i class="lsw" style="background:' + css(c) + '"></i>' + L(name[0], name[1]) + '</td><td class="n">' + pc(q.ideal.Y[i]) + '</td><td class="n">' + pc(q.table.Y[i]) + '</td><td class="n">' + (q.table.Y[i] > 1e-6 ? (q.white / q.table.Y[i]).toFixed(1) + ':1' : '∞') + '</td><td class="n">' + q.ideal.de[i].toFixed(1) + ' → ' + q.table.de[i].toFixed(1) + '</td></tr>';
  }).join('');
  const wb = '<tr class="now"><td>' + L('WB-Pixel بهذه القيم (حساب، لا قياس)', 'WB-Pixel with these values (calculated, not measured)') + '</td>';
  const compare = S.loss.mode === 'reflective'
    ? '<thead><tr><th>' + L('تقنية عاكسة', 'Reflective technology') + '</th><th>' + L('انعكاس الأبيض', 'White reflectance') + '</th><th>' + L('التباين', 'Contrast') + '</th></tr></thead><tbody>' + wb +
      '<td class="n">' + pc(q.white) + '</td><td class="n">' + q.contrastRoom.toFixed(1) + ' (' + L('بلا انعكاس السطح', 'without surface reflection') + ' ' + q.contrast.toFixed(1) + ')</td></tr>' +
      [[L('حبر إلكتروني (كبسولات)', 'Electronic ink (microcapsule)'), '44%', '23'], [L('شاشة LCD عاكسة', 'Reflective LCD'), '30%', '25'], [L('بلورات سائلة كوليستيرية', 'Cholesteric liquid crystal'), '35%', '10'], [L('كهروكرومية', 'Electrochromic'), '40–47%', L('حتى 12', 'up to 12')]]
        .map((r) => '<tr><td>' + r[0] + '</td><td class="n">' + r[1] + '</td><td class="n">' + r[2] + '</td></tr>').join('') + '</tbody>'
    : '<thead><tr><th>' + L('شاشة مضيئة', 'Light-emitting display') + '</th><th>' + L('الضوء الذي يعبر للأبيض', 'Light passed for white') + '</th><th>' + L('التباين في الظلام', 'Contrast in the dark') + '</th></tr></thead><tbody>' + wb +
      '<td class="n">' + pc(q.white) + '</td><td class="n">' + (Number.isFinite(q.contrast) ? q.contrast.toFixed(1) : '∞') + ':1</td></tr>' +
      '<tr><td>' + L('لوحة LCD ملونة', 'Colour LCD panel') + '</td><td class="n">5–10%</td><td class="n">5000:1</td></tr><tr><td>OLED</td><td>' + L('لا ينطبق: البكسل نفسه يضيء', 'Not applicable: the pixel itself emits') + '</td><td class="n">∞</td></tr></tbody>';
  const source = S.loss.mode === 'reflective'
    ? L('المصدر: Herle وآخرون 2024، مراجعة الشاشات العاكسة، doi 10.1117/1.JOM.4.2.020901.', 'Source: Herle et al. 2024, review of reflective displays, doi 10.1117/1.JOM.4.2.020901.')
    : L('المصدر: den Boer، كتاب AMLCD (نفاذية اللوحة)، وChen وآخرون 2018، doi 10.1038/lsa.2017.168 (التباين).', 'Source: den Boer, AMLCD book (panel transmission), and Chen et al. 2018, doi 10.1038/lsa.2017.168 (contrast).');
  const html =
    '<p class="wide verdict">' + lossVerdict(q) + '</p>' +
    '<div class="wide scroll"><h4>' + L('أين يضيع الضوء', 'Where the light is lost') + '</h4><table><thead><tr><th>' + L('المرحلة', 'Stage') + '</th><th>' + L('ما يعبرها', 'Passes') + '</th><th>' + L('الباقي', 'Remaining') + '</th><th>' + L('مصدر القيمة', 'Source of the value') + '</th></tr></thead><tbody>' + steps + '</tbody></table></div>' +
    '<div class="scroll"><h4>' + L('ألوان جدول الورقة', 'Colours of the paper table') + '</h4><table><thead><tr><th>S</th><th>' + L('اللون', 'Colour') + '</th><th>' + L('مثالي', 'Ideal') + '</th><th>' + L('مع الفقد', 'With loss') + '</th><th>' + L('الأبيض ÷ اللون', 'White ÷ colour') + '</th><th>ΔE₀₀</th></tr></thead><tbody>' + colours + '</tbody></table></div>' +
    '<div class="scroll"><h4>' + L('مقارنة بتقنيات موجودة', 'Compared with existing technologies') + '</h4><table>' + compare + '</table><p>' + source + '</p><p>' +
    L('متوسط ΔE₀₀ لكل المستويات: ', 'Mean ΔE₀₀ over all levels: ') + q.meanDeIdeal.toFixed(2) + ' → ' + q.meanDe.toFixed(2) + '.</p><p>' +
    L('الألوان المعروضة منسوبة إلى أبيض الجهاز نفسه، كما تتكيف العين. ويفترض الحساب مادة يتغير لون امتصاصها مع S كما يلزم، ولا نعرف مادة كهذه. فالجهاز الحقيقي قد يكون أضعف.', 'Colours shown are relative to the device’s own white, as the eye adapts. The calculation assumes a material whose absorption colour changes with S as required, and we know of no such material. A real device may be weaker.') + '</p></div>' + (S.material ? '' : coatingTable());
  host.innerHTML = html.replace(/\d[\d.]*%?(?: → |–)\d[\d.]*%?/g, '<bdi dir="ltr">$&</bdi>');
}

let paletteKey = '';

function refreshPalette() {
  const key = M.physicsKey(ctx());
  if (key === paletteKey) return;
  paletteKey = key;
  const stops = [];
  for (let i = 0; i <= 40; i++) {
    const c = physRgb(i / 40);
    stops.push('rgb(' + c.r + ', ' + c.g + ', ' + c.b + ') ' + (i * 2.5).toFixed(1) + '%');
  }
  document.documentElement.style.setProperty('--spectrum', 'linear-gradient(to right, ' + stops.join(', ') + ')');
  for (const b of $('s-presets').children) b.style.setProperty('--c', css(physRgb(parseFloat(b.dataset.s))));
  $('toolbar-s-slider').style.setProperty('--thumb', css(physRgb(S.brushS)));
  if (guidesGroup) {
    const ring = guidesGroup.getObjectByName('ring');
    if (ring) {
      const pos = ring.geometry.attributes.position;
      const col = ring.geometry.attributes.color;
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        let a = Math.atan2(pos.getY(i), pos.getX(i));
        if (a < 0) a += Math.PI * 2;
        const c = physRgb(a / (Math.PI * 2));
        tmp.setRGB(c.rf, c.gf, c.bf, THREE.SRGBColorSpace);
        col.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      col.needsUpdate = true;
    }
  }
  if (S.array) {
    rebuildBoard();
    for (let i = 0; i < S.array.data.length; i++) applyResult(S.array.model.resultMeshes[i], S.array.data[i]);
    redrawBoard();
  }
}

function initScene() {
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  keyLight = new THREE.DirectionalLight(0xfff6e8, S.view.light);
  keyLight.position.set(4, 7, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  const sc = keyLight.shadow.camera;
  sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 1; sc.far = 18;
  sc.updateProjectionMatrix();
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 3;
  keyLight.shadow.intensity = 0.5;
  scene.add(keyLight, keyLight.target);
  const fill = new THREE.DirectionalLight(0xdce8ff, 0.55);
  fill.position.set(-5, 3, -2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe3c0, 0.85);
  rim.position.set(0, 2, -6);
  scene.add(rim);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 96), new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.42;
  floor.receiveShadow = true;
  scene.add(floor);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.62, 0.14, 96), new THREE.MeshStandardMaterial({ color: 0xedf1f7, roughness: 0.95 }));
  plinth.position.y = -1.34;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  scene.add(plinth);

  guidesGroup = new THREE.Group();
  scene.add(guidesGroup);
  const ringGeo = new THREE.TorusGeometry(2.28, 0.05, 16, 240);
  const pos = ringGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let a = Math.atan2(pos.getY(i), pos.getX(i));
    if (a < 0) a += Math.PI * 2;
    const c = physRgb(a / (Math.PI * 2));
    tmp.setRGB(c.rf, c.gf, c.bf, THREE.SRGBColorSpace);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  ringGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
  ring.name = 'ring';
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -1.215;
  guidesGroup.add(ring);

  const tp = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const inner = i % 10 === 0 ? 2.34 : 2.4;
    tp.push(Math.cos(a) * inner, 0, Math.sin(a) * inner, Math.cos(a) * 2.46, 0, Math.sin(a) * 2.46);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
  const ticks = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0x7c8aa3, transparent: true, opacity: 0.75 }));
  ticks.position.y = -1.266;
  guidesGroup.add(ticks);

  markerBead = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 10, 40), new THREE.MeshBasicMaterial({ color: 0x0d1526 }));
  halo.rotation.x = Math.PI / 2;
  const marker = new THREE.Group();
  marker.add(markerBead, halo);
  marker.name = 'marker';
  marker.position.set(2.28, -1.12, 0);
  guidesGroup.add(marker);

  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('canvas-3d'), antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    controls = new OrbitControls(camera, $('canvas-3d'));
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = S.view.rotate;
    controls.autoRotateSpeed = S.view.speed;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 10;
    controls.minPolarAngle = 0.15;
    controls.maxPolarAngle = 1.52;
    controls.target.set(0, 0.15, 0);
    controls.addEventListener('start', () => $('hint-3d').classList.add('dim'));
  } catch (e) { renderer = null; controls = null; }

  if (renderer) {
    try {
      previewRenderer = new THREE.WebGLRenderer({ canvas: $('studio-3d-canvas'), antialias: true });
      previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      previewRenderer.outputColorSpace = THREE.SRGBColorSpace;
      previewRenderer.shadowMap.enabled = true;
      previewRenderer.shadowMap.type = THREE.PCFShadowMap;
      previewRenderer.shadowMap.autoUpdate = false;
      previewControls = new OrbitControls(previewCamera, $('studio-3d-canvas'));
      previewControls.enableDamping = true;
      previewControls.autoRotate = !reduced;
      previewControls.autoRotateSpeed = 1;
      previewControls.enablePan = false;
      previewControls.minDistance = 2;
      previewControls.maxDistance = 10;
      previewControls.target.set(0, 0.15, 0);
    } catch (e) { previewRenderer = null; previewControls = null; }
  }
  if (!renderer) { $('canvas-3d').classList.add('hidden'); $('gl-fallback').classList.remove('hidden'); }
  if (!previewRenderer) $('preview-canvas-wrap').classList.add('hidden');
}

function bake() {
  if (renderer) renderer.shadowMap.needsUpdate = true;
  if (previewRenderer) previewRenderer.shadowMap.needsUpdate = true;
}

function applyBlack(mesh, s) {
  const mat = mesh.material;
  mat.opacity = clamp(s, 0, 1);
  mat.wireframe = S.view.wire;
  mesh.visible = !S.view.base && s > 0.0005;
}

function applyResult(mesh, s) {
  const c = physRgb(s);
  mesh.material.color.setRGB(c.rf, c.gf, c.bf, THREE.SRGBColorSpace);
  mesh.material.wireframe = S.view.wire;
  mesh.visible = S.view.result && !S.view.base;
}

function applyLayers(model, gap) {
  if (!model) return;
  for (let i = 0; i < model.whiteMeshes.length; i++) {
    const w = model.whiteMeshes[i];
    const b = model.blackMeshes[i];
    const r = model.resultMeshes[i];
    const z = layerZ(w.userData, gap);
    w.position.set(w.userData.x, w.userData.y, z.white);
    b.position.set(b.userData.x, b.userData.y, z.black);
    r.position.set(r.userData.x, r.userData.y, z.result);
    w.updateMatrix();
    b.updateMatrix();
    r.updateMatrix();
  }
}

function modelGap(model) {
  if (!model) return 0;
  return model.GRID_WIDTH * model.GRID_HEIGHT > 1 ? S.view.gap * (model.cell / 2.2) : S.view.gap;
}

function setMarker(s) {
  if (!guidesGroup) return;
  const marker = guidesGroup.getObjectByName('marker');
  const t = s * Math.PI * 2;
  marker.position.set(Math.cos(t) * 2.28, -1.12, Math.sin(t) * 2.28);
  const c = physRgb(s);
  markerBead.material.color.setRGB(c.rf, c.gf, c.bf, THREE.SRGBColorSpace);
}

function buildDemo() {
  if (demoModel) { scene.remove(demoModel.group); demoModel.dispose(); }
  demoModel = createWBModel(1, 1, false);
  demoModel.group.position.y = 0.2;
  demoModel.whiteMeshes[0].material.wireframe = S.view.wire;
  applyBlack(demoModel.blackMeshes[0], S.s);
  applyResult(demoModel.resultMeshes[0], S.s);
  applyLayers(demoModel, S.view.gap);
  scene.add(demoModel.group);
  bake();
}

function updateReadouts() {
  refreshPalette();
  const m = measureAt(S.s);
  const q = quantError(S.s);
  const pass = m.de <= S.analysis.tol;
  $('s-value').textContent = S.s.toFixed(6);
  $('s-marker').style.left = (S.s * 100) + '%';
  $('s-slider').style.setProperty('--thumb', css(m.rgb));
  $('spec-swatch').style.background = css(m.measuredRgb);
  $('spec-rgb').textContent = 'RGB(' + m.measuredRgb.r + ', ' + m.measuredRgb.g + ', ' + m.measuredRgb.b + ')';
  $('spec-hex').textContent = hex(m.measuredRgb) + (m.display.outOfGamut ? ' · خارج sRGB' : '');
  $('spec-target').style.background = css(m.targetRgb);
  $('spec-target').title = 'هدف الورقة: RGB(' + m.targetRgb.r + ', ' + m.targetRgb.g + ', ' + m.targetRgb.b + ')';
  $('layer-black-swatch').style.opacity = String(Math.max(0.04, S.s));
  $('layer-result-swatch').style.background = css(m.rgb);
  const gate = $('spec-gate');
  gate.textContent = pass ? 'مقبول' : 'مرفوض';
  gate.className = 'gate ' + (pass ? 'ok' : 'bad');
  for (const b of $('s-presets').children) {
    b.classList.toggle('on', Math.abs(parseFloat(b.dataset.s) - S.s) < 5e-7);
  }
  $('hud-s').textContent = 'S ' + S.s.toFixed(6);
  $('hud-rgb').textContent = 'RGB(' + m.measuredRgb.r + ', ' + m.measuredRgb.g + ', ' + m.measuredRgb.b + ')';
  $('hud-lab').textContent = 'L* ' + nf(m.lab.L, 1) + ' · a* ' + nf(m.lab.a, 1) + ' · b* ' + nf(m.lab.b, 1);
  $('hud-dot').style.background = css(m.measuredRgb);

  $('m-lab').textContent = nf(m.lab.L, 2) + ' / ' + nf(m.lab.a, 2) + ' / ' + nf(m.lab.b, 2);
  $('m-de').textContent = nf(m.de, 4);
  $('m-de-sub').textContent = S.analysis.de === '76' ? 'ΔE*ab' : 'ΔE₀₀';
  $('m-de').parentElement.className = 'metric ' + (pass ? 'ok' : 'bad');
  $('m-nits').textContent = nf(m.nits, 2);
  $('m-y').textContent = nf(m.Y, 5);
  $('m-contrast').textContent = nf(m.contrast, 2) + ':1';
  $('m-trans').textContent = nf(m.transmittance, 4);
  $('m-mtrans').textContent = nf(m.meanTransmittance, 4);
  $('m-od').textContent = nf(m.od, 4);
  $('m-inks').textContent = m.absorb
    ? nf(m.absorb.red, 2) + ' / ' + nf(m.absorb.green, 2) + ' / ' + nf(m.absorb.blue, 2) + ' / ' + nf(m.absorb.neutral, 2)
    : 'طيف مقاس: ' + S.material.name;
  $('m-cct').textContent = Number.isFinite(m.cct) ? Math.round(m.cct) + ' K' : 'غير معرّفة';
  $('m-cct').title = Number.isFinite(m.cct) ? '' : 'درجة اللون المرتبطة تُعرَّف فقط للألوان القريبة من الأبيض (Duv ≤ 0.05)';
  $('m-dom').textContent = Number.isFinite(m.domNm) ? (m.domComplementary ? 'c ' : '') + nf(m.domNm, 1) + ' nm' : '—';
  $('m-dom').title = m.domComplementary ? 'لون أرجواني: لا يوجد طول موجي سائد، والقيمة هي الطول الموجي المتمّم' : '';
  $('m-purity').textContent = nf(m.purity, 4);
  $('m-xy').textContent = nf(m.xy.x, 4) + ', ' + nf(m.xy.y, 4);
  $('m-quant').textContent = nf(q, 5);

  const chip = $('chip-de');
  chip.textContent = (S.analysis.de === '76' ? 'ΔE*ab ' : 'ΔE₀₀ ') + nf(m.de, 3);
  chip.className = 'pill ' + (pass ? 'ok' : 'bad');
  $('chip-levels').textContent = (GRID_STEPS + 1) + ' مستوى';

  if (demoModel) {
    applyBlack(demoModel.blackMeshes[0], S.s);
    applyResult(demoModel.resultMeshes[0], S.s);
  }
  if (S.mode === 'model') setMarker(S.s);
  chartsDirty = true;
  return m;
}

function setS(s, source) {
  S.s = clamp(s, 0, 1);
  const raw = Math.round(S.s * 1e6);
  $('s-slider').value = raw;
  if (document.activeElement !== $('s-number')) $('s-number').value = raw;
  updateReadouts();
  if (source) log('عيّنة', 'تغيير S', S.s.toFixed(6));
  persist();
}

function buildCharts() {
  plots.spark = new Plot($('chart-spark'));
  plots.spd = new Plot($('chart-spd'));
  plots.transfer = new Plot($('chart-transfer'));
  plots.cie = new Plot($('chart-cie'));
  plots.steps = new Plot($('chart-steps'));
  plots.hist = new Plot($('chart-image-hist'));
  plots.drawer = new Plot($('chart-drawer'));
  plots.lossY = new Plot($('chart-lossY'));
  plots.lossC = new Plot($('chart-lossC'));
}

function spdSpec(m, compact) {
  const white = M.spdFromWhiteBase(M.NO_ABSORPTION, S.emitter, S.analysis.spd, S.source);
  return {
    title: 'SPD',
    x: { min: 380, max: 780 }, y: { min: 0, max: 1.05 },
    xLabel: compact ? '' : 'الطول الموجي (nm)', yLabel: compact ? '' : 'القدرة النسبية',
    xDigits: 0, yDigits: 1,
    pad: compact ? { l: 34, r: 10, t: 8, b: 22 } : undefined,
    legend: !compact,
    series: [
      { name: 'الأبيض الداخل I_in', color: HUES.ink, dash: [4, 3], width: 1.2, pts: white.map((p) => [p.nm, p.w]) },
      { name: 'الضوء الخارج I_out', color: HUES.blue, width: 2, area: 'rgba(27,92,255,.10)', pts: m.spd.map((p) => [p.nm, p.v]) },
      { name: 'A(λ,S)', color: HUES.magenta, width: 1.4, pts: m.spd.map((p) => [p.nm, p.A]) }
    ],
    vlines: S.material ? [] : [
      { x: S.emitter.bPeak, color: HUES.blue, label: 'B', dash: [2, 3] },
      { x: S.emitter.gPeak, color: HUES.green, label: 'G', dash: [2, 3] },
      { x: S.emitter.rPeak, color: HUES.red, label: 'R', dash: [2, 3] }
    ]
  };
}

function refreshCharts() {
  const m = measureAt(S.s);
  if (S.mode === 'model' && plots.spark) plots.spark.setSpec(spdSpec(m, true));
  if (S.mode === 'analysis') {
    plots.spd.setSpec(spdSpec(m, false));
    const pts = [];
    const ref = [];
    const N = 161;
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1);
      const q = measureAt(s);
      pts.push([s, q.nits]);
      ref.push([s, M.outputNits(q.target.Y, ctx())]);
    }
    plots.transfer.setSpec({
      title: 'Transfer',
      x: { min: 0, max: 1 }, y: { min: 0, max: Math.max(M.outputNits(1, ctx()) * 1.05, 0.1) },
      xLabel: 'شدّة الطرح S', yLabel: 'cd/m²', xDigits: 2, yDigits: 0,
      series: [{ name: 'هدف الورقة', color: HUES.ink, dash: [5, 4], width: 1.3, pts: ref }, { name: 'الناتج الفيزيائي', color: HUES.cyan, width: 2.1, pts }],
      vlines: [{ x: S.s, color: HUES.magenta, label: 'S', dash: [3, 3] }]
    });
    const locus = M.spectralLocus();
    const wp = M.WHITE_POINTS[S.white] || M.WHITE_POINTS.D65;
    const gamut = ['r', 'g', 'b'].map(function (k) {
      const c = { r: 0, g: 0, b: 0 };
      c[k] = 1;
      return M.chromaticity(M.linearRgbToXyz(c));
    });
    const path = [];
    for (let i = 0; i <= 80; i++) {
      const q = measureAt(i / 80);
      if (q.Y > 1e-4 && q.target.Y > 1e-4) path.push(q);
    }
    plots.cie.setSpec({
      title: 'CIE 1931',
      x: { min: 0, max: 0.8 }, y: { min: 0, max: 0.9 },
      xLabel: 'x', yLabel: 'y', xDigits: 1, yDigits: 1, xCount: 8, yCount: 9,
      series: [
        { name: 'الموضع الطيفي', color: HUES.violet, width: 1.6, pts: locus.map((p) => [p.x, p.y]), closed: true, fill: 'rgba(109,58,214,.07)' },
        { name: 'مقام sRGB', color: HUES.ink, width: 1.2, dash: [5, 4], pts: gamut.map((g) => [g.x, g.y]), closed: true },
        { name: 'هدف الورقة', color: HUES.amber, width: 1.4, dash: [2, 3], pts: path.map((q) => [q.target.xy.x, q.target.xy.y]) },
        { name: 'الناتج الفيزيائي I_out', color: HUES.cyan, width: 1.6, pts: path.map((q) => [q.xy.x, q.xy.y]) }
      ],
      points: [
        { x: wp.x, y: wp.y, color: HUES.ink, fill: '#fff', r: 4, label: S.white, cross: true },
        { x: m.target.xy.x, y: m.target.xy.y, color: HUES.amber, fill: css(m.targetRgb), r: 4, label: 'الهدف', below: true },
        { x: m.xy.x, y: m.xy.y, color: HUES.magenta, fill: css(m.measuredRgb), r: 5.5, label: 'الناتج' }
      ],
      annotations: locus.filter((p) => [460, 480, 500, 520, 540, 560, 580, 600, 620].includes(p.nm)).map(function (p) {
        const dx = p.x - 0.3127;
        const dy = p.y - 0.329;
        const k = 0.045 / Math.max(Math.hypot(dx, dy), 1e-6);
        return { x: p.x + dx * k, y: p.y + dy * k, text: String(p.nm), color: '#5F6C84' };
      })
    });
    const N2 = Math.min(201, S.analysis.n * 2);
    const stepPts = [];
    let prev = measureAt(0);
    for (let i = 1; i < N2; i++) {
      const s = i / (N2 - 1);
      const cur = measureAt(s);
      stepPts.push([s, M.deltaE2000(prev.lab, cur.lab)]);
      prev = cur;
    }
    plots.steps.setSpec({
      title: 'Perceptual step',
      x: { min: 0, max: 1 }, y: { min: 0, max: Math.max(2.5, ...stepPts.map((p) => p[1])) * 1.1 },
      xLabel: 'شدّة الطرح S', yLabel: 'ΔE₀₀ بين مستويين', xDigits: 2, yDigits: 1,
      bands: [{ y0: 0.5, y1: 2, fill: 'rgba(14,159,110,.09)' }],
      hlines: [{ y: S.analysis.tol, color: HUES.red, label: 'حدّ القبول' }],
      series: [{ name: 'ΔE₀₀ للخطوة', color: HUES.magenta, width: 1.8, pts: stepPts, markers: 12 }],
      vlines: [{ x: S.s, color: HUES.blue, dash: [3, 3] }]
    });
    renderAnalysisSummary();
    renderLoss();
  }
  if (S.mode === 'image' && S.image) renderImageHistogram();
  chartsDirty = false;
}

function renderAnalysisSummary() {
  const n = S.analysis.n;
  const des = [];
  const nits = [];
  const ods = [];
  for (let i = 0; i < n; i++) {
    const m = measureAt(i / (n - 1));
    des.push(m.de); nits.push(m.nits); ods.push(m.od);
  }
  const st = M.statistics(des);
  const sn = M.statistics(nits);
  const within = des.filter((d) => d <= S.analysis.tol).length;
  $('analysis-n').textContent = n + ' عيّنة';
  const kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';
  $('analysis-summary').innerHTML =
    kv('متوسط ΔE', nf(st.mean, 4)) + kv('الانحراف المعياري', nf(st.sd, 4)) +
    kv('أعلى ΔE', nf(st.max, 4)) + kv('المئين 95', nf(st.p95, 4)) +
    kv('ضمن حدّ القبول', within + '/' + n + ' · ' + ((within / n) * 100).toFixed(1) + '%') +
    kv('مدى الإضاءة', nf(sn.min, 1) + ' – ' + nf(sn.max, 1)) +
    kv('أعلى كثافة بصرية', nf(Math.max(...ods), 3)) + kv('نقطة البيضاء', esc(S.white));
}

function setMode(mode) {
  S.mode = mode;
  $('view-3d').classList.toggle('hidden', mode !== 'model');
  $('view-analysis').classList.toggle('hidden', mode !== 'analysis');
  $('studio-setup').classList.toggle('hidden', mode !== 'setup');
  $('studio-view').classList.toggle('hidden', mode !== 'studio');
  $('image-view').classList.toggle('hidden', mode !== 'image');
  $('view-protocol').classList.toggle('hidden', mode !== 'protocol');
  $('view-validation').classList.toggle('hidden', mode !== 'validation');
  $('modes').dataset.active = String(MODE_INDEX[mode]);
  ['btn-mode-3d', 'btn-mode-analysis', 'btn-mode-studio', 'btn-mode-image', 'btn-mode-protocol', 'btn-mode-validation']
    .forEach(function (id, i) { $(id).classList.toggle('active', i === MODE_INDEX[mode]); });
  $('btn-change-dims').classList.toggle('hidden', !S.array);
  if (demoModel) scene.remove(demoModel.group);
  if (S.array) scene.remove(S.array.model.group);
  if (mode === 'model' && demoModel) { scene.add(demoModel.group); setMarker(S.s); bake(); }
  if (mode === 'studio' && S.array) { scene.add(S.array.model.group); bake(); }
  if (mode === 'validation') { renderAudit(); renderValidation(); renderMethods(); }
  if (mode === 'protocol') renderProtocol();
  requestAnimationFrame(function () {
    resizeAll();
    chartsDirty = true;
    if (mode === 'studio') { resizeBoard(); redrawBoard(); }
    if (mode === 'image') fitImageCanvas();
  });
  log('تنقّل', 'تغيير الوضع', mode);
}

function resize3D() {
  if (!renderer) return;
  const el = $('stage-3d');
  const w = el.clientWidth;
  const h = el.clientHeight;
  if (w < 4 || h < 4) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

function resizePreview() {
  if (!previewRenderer) return;
  const el = $('preview-canvas-wrap');
  const w = el.clientWidth;
  const h = el.clientHeight;
  if (w < 4 || h < 4) return;
  previewRenderer.setSize(w, h, false);
  previewCamera.aspect = w / h;
  previewCamera.updateProjectionMatrix();
}

function fitImageCanvas() {
  const im = S.image;
  const c = $('image-canvas-2d');
  if (!im || c.classList.contains('hidden')) return;
  const stage = $('image-stage');
  const aw = stage.clientWidth - 44;
  const ah = stage.clientHeight - 44;
  if (aw < 20 || ah < 20) return;
  const k = Math.min(aw / im.w, ah / im.h);
  c.style.width = Math.max(1, Math.floor(im.w * k)) + 'px';
  c.style.height = Math.max(1, Math.floor(im.h * k)) + 'px';
}

function resizeAll() {
  resize3D();
  resizePreview();
  fitImageCanvas();
  for (const k in plots) plots[k].render();
}

function rebuildBoard() {
  const a = S.array;
  if (!a) return;
  board.width = a.w;
  board.height = a.h;
  for (let y = 0; y < a.h; y++) {
    for (let x = 0; x < a.w; x++) {
      boardCtx.fillStyle = css(physRgb(a.data[y * a.w + x]));
      boardCtx.fillRect(x, y, 1, 1);
    }
  }
}

function resizeBoard() {
  const a = S.array;
  if (!a) return;
  const wrap = $('canvas-2d-wrap');
  const cw = wrap.clientWidth - 34;
  const ch = wrap.clientHeight - 34;
  if (cw < 10 || ch < 10) return;
  const cell = Math.max(2, Math.floor(Math.min(cw / a.w, ch / a.h)));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  boardCell = cell;
  const c = $('canvas-2d');
  c.style.width = cell * a.w + 'px';
  c.style.height = cell * a.h + 'px';
  c.width = Math.round(cell * a.w * dpr);
  c.height = Math.round(cell * a.h * dpr);
  ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx2d.imageSmoothingEnabled = false;
  redrawBoard();
}

function redrawBoard() {
  const a = S.array;
  if (!a || boardCell <= 0) return;
  const W = boardCell * a.w;
  const H = boardCell * a.h;
  ctx2d.clearRect(0, 0, W, H);
  ctx2d.drawImage(board, 0, 0, W, H);
  if (S.gridLines && boardCell >= 5) {
    ctx2d.strokeStyle = 'rgba(13,21,38,.13)';
    ctx2d.lineWidth = 1;
    ctx2d.beginPath();
    for (let x = 0; x <= a.w; x++) { ctx2d.moveTo(x * boardCell, 0); ctx2d.lineTo(x * boardCell, H); }
    for (let y = 0; y <= a.h; y++) { ctx2d.moveTo(0, y * boardCell); ctx2d.lineTo(W, y * boardCell); }
    ctx2d.stroke();
  }
  if (hoverCell) {
    const off = Math.floor((S.brushSize - 1) / 2);
    const hx = Math.max(0, hoverCell.x - off);
    const hy = Math.max(0, hoverCell.y - off);
    const hw = Math.min(a.w, hx + S.brushSize) - hx;
    const hh = Math.min(a.h, hy + S.brushSize) - hy;
    ctx2d.save();
    ctx2d.lineWidth = 2;
    ctx2d.strokeStyle = S.eraser ? HUES.red : HUES.ink;
    if (S.eraser) ctx2d.setLineDash([5, 4]);
    ctx2d.strokeRect(hx * boardCell + 1, hy * boardCell + 1, hw * boardCell - 2, hh * boardCell - 2);
    ctx2d.restore();
  }
  updateArrayStats();
}

function setCell(i, s) {
  const a = S.array;
  a.data[i] = s;
  boardCtx.fillStyle = css(physRgb(s));
  boardCtx.fillRect(i % a.w, Math.floor(i / a.w), 1, 1);
  applyBlack(a.model.blackMeshes[i], s);
  applyResult(a.model.resultMeshes[i], s);
}

function paintCell(x, y) {
  const a = S.array;
  if (!a) return;
  const s = S.eraser ? 0 : S.brushS;
  const off = Math.floor((S.brushSize - 1) / 2);
  for (let dy = 0; dy < S.brushSize; dy++) {
    for (let dx = 0; dx < S.brushSize; dx++) {
      const cx = x + dx - off;
      const cy = y + dy - off;
      if (cx < 0 || cy < 0 || cx >= a.w || cy >= a.h) continue;
      const i = cy * a.w + cx;
      if (a.data[i] === s) continue;
      if (stroke && !stroke.has(i)) stroke.set(i, a.data[i]);
      setCell(i, s);
    }
  }
}

function paintLine(a, b) {
  let x0 = a.x;
  let y0 = a.y;
  const dx = Math.abs(b.x - x0);
  const dy = -Math.abs(b.y - y0);
  const sx = x0 < b.x ? 1 : -1;
  const sy = y0 < b.y ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    paintCell(x0, y0);
    if (x0 === b.x && y0 === b.y) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

function pushUndo(map) {
  const a = S.array;
  if (!a || !map.size) return;
  a.undo.push(map);
  if (a.undo.length > 120) a.undo.shift();
  a.redo.length = 0;
  undoUI();
}

function undoUI() {
  const a = S.array;
  $('btn-undo').disabled = !a || !a.undo.length;
  $('btn-redo').disabled = !a || !a.redo.length;
}

function doUndo() {
  const a = S.array;
  if (!a || !a.undo.length) return;
  const map = a.undo.pop();
  const rev = new Map();
  for (const [i, prev] of map) { rev.set(i, a.data[i]); setCell(i, prev); }
  a.redo.push(rev);
  redrawBoard();
  undoUI();
  log('مصفوفة', 'تراجع', map.size + ' خلية');
}

function doRedo() {
  const a = S.array;
  if (!a || !a.redo.length) return;
  const map = a.redo.pop();
  const rev = new Map();
  for (const [i, next] of map) { rev.set(i, a.data[i]); setCell(i, next); }
  a.undo.push(rev);
  redrawBoard();
  undoUI();
}

function updateArrayStats() {
  const a = S.array;
  if (!a) { $('array-stats').innerHTML = ''; return; }
  let painted = 0;
  const vals = [];
  for (let i = 0; i < a.data.length; i++) {
    if (a.data[i] > 0) painted++;
    vals.push(a.data[i]);
  }
  const st = M.statistics(vals);
  const kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';
  $('array-stats').innerHTML =
    kv('الأبعاد', a.w + '×' + a.h) + kv('عيّنات فعّالة', fmt.format(painted)) +
    kv('التغطية', ((painted / a.data.length) * 100).toFixed(1) + '%') +
    kv('متوسط S', nf(st.mean, 4)) + kv('الانحراف σ', nf(st.sd, 4)) +
    kv('الأداة', S.eraser ? 'ممحاة' : 'فرشاة');
}

function startArray() {
  const w = parseInt($('input-width').value, 10);
  const h = parseInt($('input-height').value, 10);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 2 || w > 64 || h < 2 || h > 64) {
    $('setup-error').classList.remove('hidden');
    return;
  }
  $('setup-error').classList.add('hidden');
  const old = S.array;
  const data = new Float32Array(w * h);
  if (old) {
    const cw = Math.min(old.w, w);
    const ch = Math.min(old.h, h);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) data[y * w + x] = old.data[y * old.w + x];
    scene.remove(old.model.group);
    old.model.dispose();
  }
  const model = createWBModel(w, h, true);
  model.group.position.y = 0.2;
  S.array = { w: w, h: h, data: data, model: model, undo: [], redo: [] };
  model.whiteMeshes[0].material.wireframe = S.view.wire;
  for (let i = 0; i < w * h; i++) {
    applyBlack(model.blackMeshes[i], data[i]);
    applyResult(model.resultMeshes[i], data[i]);
  }
  applyLayers(model, modelGap(model));
  rebuildBoard();
  $('preview-dims').textContent = w + '×' + h;
  undoUI();
  setMode('studio');
  log('مصفوفة', 'إنشاء', w + '×' + h);
  toast('تم إنشاء مصفوفة ' + w + '×' + h);
  persist();
}

function exportArrayCSV() {
  const a = S.array;
  if (!a) return;
  const rows = [];
  for (let y = 0; y < a.h; y++) {
    for (let x = 0; x < a.w; x++) {
      const s = a.data[y * a.w + x];
      const m = measureAt(s);
      rows.push([x, y, s.toFixed(6), m.rgb.r, m.rgb.g, m.rgb.b, m.lab.L.toFixed(3), m.lab.a.toFixed(3), m.lab.b.toFixed(3), m.nits.toFixed(3), m.de.toFixed(4)]);
    }
  }
  download(FILE_PREFIX + '_array.csv', toCSV(['x', 'y', 'S', 'R', 'G', 'B', 'L', 'a', 'b', 'nits', 'dE'], rows), 'text/csv;charset=utf-8');
  log('تصدير', 'مصفوفة CSV', rows.length + ' صف');
  toast('تم تصدير بيانات المصفوفة');
}

function beginImage(img, name) {
  const maxDim = 800;
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) { toast('تعذر قراءة أبعاد الصورة', 'err'); return; }
  const k = Math.min(1, maxDim / Math.max(nw, nh));
  const w = Math.max(1, Math.round(nw * k));
  const h = Math.max(1, Math.round(nh * k));
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const oc = off.getContext('2d', { willReadFrequently: true });
  oc.fillStyle = '#fff';
  oc.fillRect(0, 0, w, h);
  oc.drawImage(img, 0, 0, w, h);
  let src;
  try { src = oc.getImageData(0, 0, w, h); } catch (e) { toast('تعذر الوصول لبيانات الصورة', 'err'); return; }
  const rep = new ImageData(w, h);
  const dmap = new ImageData(w, h);
  const des = new Float32Array(w * h);
  const job = ++S.imageJob;
  $('image-empty').classList.add('hidden');
  $('image-progress').classList.remove('hidden');
  $('progress-fill').style.width = '0%';
  $('progress-text').textContent = '0%';
  const wp = M.WHITE_POINTS.D65;
  const table = physTable();
  const cache = new Map();
  const hist = new Float64Array(40);
  const levels = new Set();
  let row = 0;
  const t0 = performance.now();
  const step = function () {
    if (job !== S.imageJob) return;
    const deadline = performance.now() + 13;
    while (row < h && performance.now() < deadline) {
      for (let x = 0; x < w; x++) {
        const p = (row * w + x) * 4;
        const r = src.data[p];
        const g = src.data[p + 1];
        const b = src.data[p + 2];
        const key = (r << 16) | (g << 8) | b;
        let rec = cache.get(key);
        if (!rec) {
          const lab = M.rgbFloatToLab({ r: r / 255, g: g / 255, b: b / 255 }, wp);
          const idx = M.nearestLevel(table, lab);
          const c = table.rgb[idx];
          const d = M.deltaE2000(lab, table.labs[idx]);
          rec = { s: idx / GRID_STEPS, r: c.r, g: c.g, b: c.b, d: d, heat: M.heatColor(d, 10) };
          if (cache.size > 300000) cache.clear();
          cache.set(key, rec);
        }
        rep.data[p] = rec.r; rep.data[p + 1] = rec.g; rep.data[p + 2] = rec.b; rep.data[p + 3] = 255;
        dmap.data[p] = rec.heat.r; dmap.data[p + 1] = rec.heat.g; dmap.data[p + 2] = rec.heat.b; dmap.data[p + 3] = 255;
        des[row * w + x] = rec.d;
        levels.add(rec.s);
        hist[Math.min(39, Math.floor((rec.d / 10) * 40))]++;
      }
      row++;
    }
    const pct = Math.round((row / h) * 100);
    $('progress-fill').style.width = pct + '%';
    $('progress-text').textContent = pct + '%';
    if (row < h) { setTimeout(step, 0); return; }
    const ms = performance.now() - t0;
    S.image = { name: name, w: w, h: h, src: src, rep: rep, dmap: dmap, des: des, hist: hist, levels: levels.size, ms: ms, stats: M.statistics(des) };
    $('image-progress').classList.add('hidden');
    const c = $('image-canvas-2d');
    c.width = w;
    c.height = h;
    c.classList.remove('hidden');
    $('img-dims').textContent = w + ' × ' + h;
    $('btn-image-csv').disabled = false;
    $('btn-image-png').disabled = false;
    paintImage();
    fitImageCanvas();
    renderImageStats();
    renderImageHistogram();
    log('صورة', 'تحليل', name + ' · ' + w + '×' + h);
    toast('تم قياس ' + fmt.format(w * h) + ' بكسل في ' + (ms / 1000).toFixed(1) + ' ث');
  };
  setTimeout(step, 0);
}

function paintImage() {
  const im = S.image;
  if (!im) return;
  imageCtx.putImageData(S.imageMode === 'reference' ? im.src : S.imageMode === 'delta' ? im.dmap : im.rep, 0, 0);
  thumbCtx.clearRect(0, 0, 264, 150);
  $('thumb-empty').classList.add('hidden');
  const k = Math.min(264 / im.w, 150 / im.h);
  thumbCtx.imageSmoothingEnabled = true;
  thumbCtx.drawImage($('image-canvas-2d'), (264 - im.w * k) / 2, (150 - im.h * k) / 2, im.w * k, im.h * k);
  fitImageCanvas();
}

function renderImageStats() {
  const im = S.image;
  const kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';
  if (!im) { $('image-stats').innerHTML = '<p class="empty sm">لا توجد عيّنة</p>'; return; }
  const st = im.stats;
  let within = 0;
  for (let i = 0; i < im.des.length; i++) if (im.des[i] <= S.analysis.tol) within++;
  $('image-stats').innerHTML =
    kv('عدد البكسلات', fmt.format(im.w * im.h)) + kv('متوسط ΔE₀₀', nf(st.mean, 4)) +
    kv('الانحراف σ', nf(st.sd, 4)) + kv('المئين 95', nf(st.p95, 4)) +
    kv('أعلى ΔE₀₀', nf(st.max, 4)) + kv('ضمن الحد', ((within / im.des.length) * 100).toFixed(2) + '%') +
    kv('مستويات مستخدمة', im.levels + ' / 801') + kv('زمن القياس', (im.ms / 1000).toFixed(2) + ' ث');
}

function renderImageHistogram() {
  const im = S.image;
  if (!im || !plots.hist) return;
  const bars = [];
  for (let i = 0; i < 40; i++) {
    bars.push({ x0: i * 0.25, x1: (i + 1) * 0.25, y: im.hist[i], fill: css(M.heatColor((i + 0.5) / 4, 10)) });
  }
  plots.hist.setSpec({
    title: 'dE histogram',
    x: { min: 0, max: 10 }, y: { min: 0, max: Math.max(1, ...im.hist) * 1.08 },
    xLabel: 'ΔE₀₀', yLabel: 'عدد البكسلات', xDigits: 0, yDigits: 0,
    pad: { l: 52, r: 12, t: 10, b: 32 }, legend: false, bars: bars,
    vlines: [{ x: S.analysis.tol, color: HUES.red, label: 'الحد', dash: [4, 3] }]
  });
}

function protoSamples(kind, n, seed) {
  const out = [];
  let rng = seed >>> 0;
  const rand = function () {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  if (kind === 'random') {
    for (let i = 0; i < n; i++) out.push(rand());
  } else if (kind === 'critical') {
    const stops = SPECTRUM_STOPS.map((p) => p.s);
    for (let i = 0; i < n; i++) out.push(clamp(stops[i % stops.length] + (Math.floor(i / stops.length) - 1) * 0.004, 0, 1));
  } else if (kind === 'primaries') {
    for (let i = 0; i < n; i++) out.push(Math.round((i / (n - 1)) * GRID_STEPS) / GRID_STEPS);
  } else {
    for (let i = 0; i < n; i++) out.push(i / (n - 1));
  }
  return out;
}

function runProtocol() {
  if (S.proto.running) return;
  const n = clamp(parseInt($('protocol-n').value, 10) || 41, 5, 801);
  const seed = clamp(parseInt($('protocol-seed').value, 10) || 20260, 1, 999999);
  S.proto.n = n;
  S.proto.seed = seed;
  S.proto.kind = $('protocol-kind').value;
  S.proto.rows = [];
  S.proto.sel.clear();
  S.proto.running = true;
  $('protocol-progress').classList.remove('hidden');
  $('btn-protocol-run').disabled = true;
  const samples = protoSamples(S.proto.kind, n, seed);
  let i = 0;
  const t0 = performance.now();
  const step = function () {
    const deadline = performance.now() + 13;
    while (i < samples.length && performance.now() < deadline) {
      const s = samples[i];
      const m = measureAt(s);
      S.proto.rows.push({
        i: i, s: s, rgb: m.rgb, targetRgb: m.targetRgb, absorb: m.absorb, L: m.lab.L, a: m.lab.a, b: m.lab.b,
        nits: m.nits, od: m.od, de: m.de, xy: m.xy,
        pass: m.de <= S.analysis.tol, excluded: false
      });
      i++;
    }
    const pct = Math.round((i / samples.length) * 100);
    $('protocol-fill').style.width = pct + '%';
    $('protocol-pct').textContent = pct + '%';
    if (i < samples.length) { setTimeout(step, 0); return; }
    S.proto.running = false;
    $('protocol-progress').classList.add('hidden');
    $('btn-protocol-run').disabled = false;
    renderProtocol();
    log('بروتوكول', 'تشغيل', S.proto.kind + ' · n=' + n + ' · seed=' + seed + ' · ' + ((performance.now() - t0) / 1000).toFixed(2) + 's');
    toast('اكتمل البروتوكول: ' + n + ' عيّنة');
    persist();
  };
  setTimeout(step, 0);
}

function visibleRows() {
  const p = S.proto;
  let rows = p.rows.slice();
  if (p.filter === 'pass') rows = rows.filter((r) => r.pass && !r.excluded);
  if (p.filter === 'fail') rows = rows.filter((r) => !r.pass && !r.excluded);
  if (p.search) {
    const q = p.search.toLowerCase();
    rows = rows.filter(function (r) {
      return r.s.toFixed(4).indexOf(q) !== -1 ||
        (r.rgb.r + ',' + r.rgb.g + ',' + r.rgb.b).indexOf(q) !== -1 ||
        String(r.i) === q;
    });
  }
  const key = p.sort;
  rows.sort(function (x, y) {
    const a = key === 'pass' ? (x.pass ? 1 : 0) : x[key];
    const b = key === 'pass' ? (y.pass ? 1 : 0) : y[key];
    return (a < b ? -1 : a > b ? 1 : 0) * (p.asc ? 1 : -1);
  });
  return rows;
}

function renderProtocol() {
  const p = S.proto;
  const rows = visibleRows();
  const html = rows.map(function (r) {
    return '<tr data-i="' + r.i + '" class="' + (r.excluded ? 'excluded' : '') + '">' +
      '<td class="sel-col"><input type="checkbox" data-sel="' + r.i + '" ' + (p.sel.has(r.i) ? 'checked' : '') + ' aria-label="تحديد"></td>' +
      '<td>' + r.i + '</td><td>' + r.s.toFixed(6) + '</td>' +
      '<td><span class="cell-sw" style="background:' + css(r.rgb) + '"></span> <span style="font-size:10px">' + r.rgb.r + ',' + r.rgb.g + ',' + r.rgb.b + '</span></td>' +
      '<td>' + r.L.toFixed(2) + '</td><td>' + r.a.toFixed(2) + '</td><td>' + r.b.toFixed(2) + '</td>' +
      '<td>' + r.nits.toFixed(2) + '</td><td>' + r.od.toFixed(3) + '</td><td>' + r.de.toFixed(4) + '</td>' +
      '<td><span class="' + (r.pass ? 'tag-pass' : 'tag-fail') + '">' + (r.pass ? 'مقبول' : 'مرفوض') + '</span></td>' +
      '<td><button class="row-btn" data-open="' + r.i + '">تفاصيل</button></td></tr>';
  });
  $('protocol-body').innerHTML = html.join('');
  $('f-protocol').value = protocolLabel(L('ar', 'en') === 'en');
  $('protocol-empty').classList.toggle('hidden', p.rows.length > 0);
  for (const th of $('protocol-table').querySelectorAll('th[data-sort]')) {
    th.classList.toggle('sorted', th.dataset.sort === p.sort);
    th.classList.toggle('asc', th.dataset.sort === p.sort && p.asc);
  }
  const active = p.rows.filter((r) => !r.excluded);
  const st = M.statistics(active.map((r) => r.de));
  const within = active.filter((r) => r.pass).length;
  const kv = (k, v) => '<div class="val-card"><span>' + k + '</span><b>' + v + '</b></div>';
  $('protocol-stats').innerHTML = p.rows.length
    ? kv('عيّنات فعّالة', active.length) + kv('متوسط ΔE', nf(st.mean, 4)) + kv('σ', nf(st.sd, 4)) +
      kv('p95', nf(st.p95, 4)) + kv('أعلى ΔE', nf(st.max, 4)) +
      kv('ضمن الحد', active.length ? ((within / active.length) * 100).toFixed(1) + '%' : '—')
    : '';
  $('protocol-bulk').classList.toggle('hidden', p.sel.size === 0);
  $('bulk-count').textContent = p.sel.size + ' محدّدة';
  $('proto-select-all').checked = rows.length > 0 && rows.every((r) => p.sel.has(r.i));
}

function openDrawer(i) {
  const r = S.proto.rows.find((q) => q.i === i);
  if (!r) return;
  drawerRow = r;
  const m = measureAt(r.s);
  $('drawer-title').textContent = 'عيّنة #' + r.i + ' · S = ' + r.s.toFixed(6);
  const kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';
  $('drawer-body').innerHTML =
    kv('الناتج RGB', r.rgb.r + ', ' + r.rgb.g + ', ' + r.rgb.b) + kv('HEX', hex(r.rgb)) +
    kv('هدف الورقة RGB', m.targetRgb.r + ', ' + m.targetRgb.g + ', ' + m.targetRgb.b) +
    kv('ما تمتصه الطبقة', m.absorb ? nf(m.absorb.red, 3) + ' / ' + nf(m.absorb.green, 3) + ' / ' + nf(m.absorb.blue, 3) + ' / ' + nf(m.absorb.neutral, 3) : 'طيف مقاس: ' + esc(S.material.name)) +
    kv('L*', nf(r.L, 3)) + kv('a*', nf(r.a, 3)) + kv('b*', nf(r.b, 3)) +
    kv('CIE x', nf(r.xy.x, 5)) + kv('CIE y', nf(r.xy.y, 5)) +
    kv('cd/m²', nf(r.nits, 3)) + kv('النفاذية الاسمية T = 1 − S', nf(1 - r.s, 4)) +
    kv('OD', nf(r.od, 4)) + kv('ΔE', nf(r.de, 5)) +
    kv('الحالة', r.pass ? 'مقبول' : 'مرفوض');
  $('drawer').classList.remove('hidden');
  requestAnimationFrame(function () { plots.drawer.setSpec(spdSpec(m, true)); });
  log('بروتوكول', 'فتح تفاصيل', '#' + i);
}

function renderValidation() {
  const v = S.validation;
  const list = $('validation-list');
  if (!v.length) {
    list.innerHTML = '<p class="empty sm">اضغط «تشغيل حزمة التحقق» لبدء الفحص.</p>';
    $('validation-summary').innerHTML = '';
    $('validation-count').textContent = '—';
    $('chip-validation').textContent = 'التحقق: لم يُشغَّل';
    $('chip-validation').className = 'pill';
    return;
  }
  const pass = v.filter((t) => t.pass).length;
  const groups = {};
  for (const t of v) {
    groups[t.group] = groups[t.group] || { p: 0, n: 0 };
    groups[t.group].n++;
    if (t.pass) groups[t.group].p++;
  }
  const kv = (k, val, cls) => '<div class="val-card ' + (cls || '') + '"><span>' + k + '</span><b>' + val + '</b></div>';
  $('validation-summary').innerHTML =
    kv('اختبارات ناجحة', pass + '/' + v.length, pass === v.length ? 'ok' : 'bad') +
    kv('نسبة النجاح', ((pass / v.length) * 100).toFixed(1) + '%', pass === v.length ? 'ok' : 'bad') +
    Object.keys(groups).map((g) => kv(esc(g), groups[g].p + '/' + groups[g].n, groups[g].p === groups[g].n ? 'ok' : 'bad')).join('');
  $('validation-count').textContent = v.length + ' اختبار';
  list.innerHTML = v.map(function (t) {
    return '<div class="vtest ' + (t.pass ? 'pass' : 'fail') + '"><span class="badge">' +
      (t.pass ? 'PASS' : 'FAIL') + '</span><div><b>' + esc(t.id) + ' · ' + esc(t.name) +
      '</b><small>' + esc(t.detail) + '</small></div></div>';
  }).join('');
  const chip = $('chip-validation');
  chip.textContent = 'التحقق: ' + pass + '/' + v.length;
  chip.className = 'pill ' + (pass === v.length ? 'ok' : 'bad');
}

function renderAudit() {
  const rows = audit.filter($('audit-filter').value.trim()).slice(0, 250);
  $('audit-body').innerHTML = rows.map(function (e) {
    return '<tr><td>' + esc(new Date(e.t).toLocaleTimeString('en-GB')) + '</td><td>' + esc(e.kind) +
      '</td><td style="font-family:var(--ui)">' + esc(e.event) + '</td><td>' + esc(e.value) + '</td></tr>';
  }).join('') || '<tr><td colspan="4" style="text-align:center;color:#5F6C84;padding:18px">لا توجد أحداث مطابقة</td></tr>';
}

function renderMethods() {
  if (L('ar', 'en') === 'en') {
    renderMethodsEn();
    return;
  }
  const H = [];
  H.push('<p class="mono">Model ' + M.MODEL_VERSION + ' · fingerprint ' + M.fingerprint(ctx()) + '</p>');
  H.push('<h4>نموذج الجهاز</h4>');
  H.push('<p>يُنمذَج البكسل كما في الورقة البيضاء بطبقتين ملتصقتين: البياض الشامل مصدرَ ضوء أبيض كامل الطيف، وفوقه طبقة التحكم السوداء بامتصاصية <code>S</code>. النفاذية الاسمية <code>T = 1 - S</code> كما تعرّفها الورقة، أما النفاذية الضوئية الفعلية فهي <code>Y</code> المحسوبة من الطيف الخارج، والكثافة البصرية <code>OD = -log10(Y)</code>. الصفيحة الثالثة في المجسّم معاينة بصرية للناتج فقط وليست طبقة فيزيائية. تُكمَّم S في المحاكاة إلى <code>801</code> مستوى بخطوة <code>1/800</code>، بينما S في الورقة متصلة. التباعد الافتراضي صفر مع فاصل هندسي ثابت <code>0.001</code> يمنع تعارض العمق.</p>');
  H.push('<h4>سلسلة القياس</h4>');
  H.push('<ol><li>هدف الورقة: لون جدول الورقة عند S يُحوَّل بدالة النقل المختارة إلى ضوء خطي ثم إلى XYZ و L*a*b*.</li><li>الحل الفيزيائي: يُبحث عن امتصاص النطاقات الأربعة (أحمر، أخضر، أزرق، عام) ضمن 0 إلى 1 بطريقة Levenberg–Marquardt ليصبح لون <code>I_out</code> أقرب ما يمكن للهدف.</li><li>انحراف المادة: <code>a = clamp(a × gain + offset)</code> لكل نطاق.</li><li>اللون المعروض: <code>I_out(λ)</code> يُكامَل مع دوال CIE 1931 إلى XYZ ثم إلى sRGB للشاشة.</li><li>الإضاءة: <code>L = Lblack + (Lpeak − Lblack) × Y + R × E / π</code>.</li><li>البعد عن الورقة: ΔE بين الهدف والناتج بـ CIEDE2000 أو CIE76.</li></ol>');
  H.push('<h4>إعادة بناء الطيف</h4>');
  H.push('<p>معادلة الورقة <code>I_out(λ) = I_in(λ) × [1 − A(λ,S)]</code>. الأبيض الداخل <code>I_in</code> مجموع ثلاثة منحنيات غاوسية ناعمة تُحسب أوزانها رياضياً لتقع لونيته على D65 تماماً (LED أبيض 6500K في الورقة). منحنى امتصاص الطبقة السوداء <code>A(λ,S)</code> ثلاثة نطاقات غاوسية قابلة للضبط مع تعتيم عام، ولا يتجاوز 1 عند أي طول موجي. زر «إيجاد أفضل نطاقات» يبحث بطريقة Nelder–Mead عن مواضع وعروض النطاقات التي تقلّل ΔE لكل ألوان الورقة، وهي معلومة مباشرة لمن يطوّر المادة. تُحسب إحداثيات xy بقيم CIE 1931 2° بخطوة 10 nm واستيفاء خطي. تُحسب درجة اللون المرتبطة بمعادلة McCamy فقط حين يكون Duv ≤ 0.05، وللألوان الأرجوانية يُعرض الطول الموجي المتمّم بالبادئة c.</p>');
  H.push('<h4>الفقد البصري</h4>');
  H.push('<p>عند تفعيله: <code>I_out(λ) = I_in(λ) × K × [T_closed + (T_open − T_closed) × (1 − A(λ,S))]^p</code>. قيمة <code>p</code> هي 1 للمضاء من الخلف و2 للعاكس لأن الضوء يعبر الطبقة مرتين. و<code>K</code> حاصل ضرب الفتحة وسطحي الزجاج والأقطاب والزجاج والتشتت، ومعها المرآة والاحتباس في العاكس. وT_open وT_closed بعد استبعاد انعكاس زجاج الخلية المقيسة. ويُعاد حل الامتصاص مع هذه الحدود، ويُحسب ΔE نسبةً إلى أبيض الجهاز نفسه. الحالة الآن: ' + esc(lossText()) + '.</p>');
  H.push('<h4>البيانات المقاسة</h4>');
  H.push('<p>عند استيراد طيف مصدر أبيض مقاس يحل محل الأبيض النظري ويُطبَّع إلى <code>Y = 1</code>، وتُقاس الألوان نسبةً إلى أبيضه (قياس لوني نسبي). عند استيراد طيف امتصاص مادة مقاس عند عدة مستويات S، يُستوفى <code>A(λ,S)</code> خطياً بين المنحنيات ولا يُستخدم الحل الغاوسي، فيصبح الناتج توقعاً مباشراً لأداء تلك المادة.</p>');
  H.push('<h4>المراجع</h4>');
  H.push('<ul><li>CIE 15:2018 Colorimetry, 4th Edition.</li><li>ISO/CIE 11664-1:2019 Colorimetry — Part 1: CIE standard colorimetric observers (CIE 1931 2°).</li><li>Sharma, Wu, Dalal (2005) The CIEDE2000 color-difference formula.</li><li>IEC 61966-2-1:1999 sRGB colour space.</li><li>ITU-R BT.1886 Reference EOTF.</li><li>McCamy (1992) Correlated color temperature.</li><li>Kim et al. (2002) Planckian locus cubic spline approximation.</li></ul>');
  H.push('<h4>حدود الصلاحية</h4>');
  H.push('<p>النتائج توصيف لنموذج جهاز افتراضي قابل للمعايرة، وليست شهادة مطابقة لأي معيار عرض طبي أو صناعي. لا تُرسَل أي بيانات خارج هذا المتصفح.</p>');
  H.push('<h4>استخدام الذكاء الاصطناعي</h4>');
  H.push('<p>يستعين هذا المشروع بأداة الذكاء الاصطناعي DeepSeek وأداة الذكاء الاصطناعي Claude، وربما أدوات ذكاء اصطناعي أخرى.</p>');
  $('methods').innerHTML = H.join('');
}

function renderMethodsEn() {
  const H = [];
  H.push('<p class="mono">Model ' + M.MODEL_VERSION + ' · fingerprint ' + M.fingerprint(ctx()) + '</p>');
  H.push('<h4>Device model</h4>');
  H.push('<p>As in the white paper, the pixel is two bonded layers: the universal white layer, a full-spectrum white source, and above it the black control layer with absorption <code>S</code>. The nominal transmittance <code>T = 1 - S</code> follows the paper’s definition; the actual luminous transmittance is <code>Y</code>, computed from the output spectrum, and the optical density is <code>OD = -log10(Y)</code>. The third sheet in the 3D view is only an output preview, not a physical layer. The simulation quantises S to <code>801</code> levels with a step of <code>1/800</code>, whereas S in the paper is continuous. Default layer separation is zero, with a fixed geometric gap of <code>0.001</code> to avoid depth fighting.</p>');
  H.push('<h4>Measurement chain</h4>');
  H.push('<ol><li>Paper target: the colour of the paper table at S is decoded with the chosen transfer function into linear light, then XYZ and L*a*b*.</li><li>Physical solution: the absorption of the four components (red, green, blue, neutral), each in 0–1, is solved with Levenberg–Marquardt so that the colour of <code>I_out</code> is as close as possible to the target.</li><li>Material deviation: <code>a = clamp(a × gain + offset)</code> per band.</li><li>Displayed colour: <code>I_out(λ)</code> is integrated with the CIE 1931 functions to XYZ, then converted to sRGB for the screen.</li><li>Luminance: <code>L = Lblack + (Lpeak − Lblack) × Y + R × E / π</code>.</li><li>Distance from the paper: ΔE between target and output, CIEDE2000 or CIE76.</li></ol>');
  H.push('<h4>Spectral reconstruction</h4>');
  H.push('<p>The paper’s equation is <code>I_out(λ) = I_in(λ) × [1 − A(λ,S)]</code>. The input white <code>I_in</code> is a sum of three smooth Gaussian lobes whose weights are solved so that its chromaticity is exactly D65 (a 6500 K white LED in the paper). The black-layer absorption <code>A(λ,S)</code> is three adjustable Gaussian bands plus a neutral attenuation and never exceeds 1 at any wavelength. “Find best bands” runs a Nelder–Mead search over band positions and widths that minimises ΔE across all paper colours — direct guidance for anyone developing the material. Chromaticity uses the CIE 1931 2° values at 10 nm with linear interpolation. CCT uses McCamy’s formula only when Duv ≤ 0.05; purple colours show the complementary wavelength with the prefix c.</p>');
  H.push('<h4>Optical loss</h4>');
  H.push('<p>When enabled: <code>I_out(λ) = I_in(λ) × K × [T_closed + (T_open − T_closed) × (1 − A(λ,S))]^p</code>. <code>p</code> is 1 for the backlit variant and 2 for the reflective one, where light crosses the layer twice. <code>K</code> is the product of aperture, two glass surfaces, electrodes, glass and scattering, plus mirror and trapped light in the reflective variant. T_open and T_closed have the glass reflection of the measured cell removed. Absorption is solved again within these limits, and ΔE is taken relative to the device’s own white. Current state: ' + esc(lossText()) + '.</p>');
  H.push('<h4>Measured data</h4>');
  H.push('<p>An imported measured white-source spectrum replaces the theoretical white, is normalised to <code>Y = 1</code>, and colours are evaluated relative to its white (relative colorimetry). An imported measured absorption spectrum at several S levels is interpolated linearly to give <code>A(λ,S)</code>; the Gaussian solver is then not used, so the output becomes a direct prediction of that material’s performance.</p>');
  H.push('<h4>References</h4>');
  H.push('<ul><li>CIE 15:2018 Colorimetry, 4th Edition.</li><li>ISO/CIE 11664-1:2019 Colorimetry — Part 1: CIE standard colorimetric observers (CIE 1931 2°).</li><li>Sharma, Wu, Dalal (2005) The CIEDE2000 color-difference formula.</li><li>IEC 61966-2-1:1999 sRGB colour space.</li><li>ITU-R BT.1886 Reference EOTF.</li><li>McCamy (1992) Correlated color temperature.</li><li>Kim et al. (2002) Planckian locus cubic spline approximation.</li></ul>');
  H.push('<h4>Scope of validity</h4>');
  H.push('<p>Results characterise a virtual, calibratable device model. They are not a certificate of conformity with any medical or industrial display standard. No data leaves this browser.</p>');
  H.push('<h4>Use of AI</h4>');
  H.push('<p>This project makes use of the AI tool DeepSeek and the AI tool Claude, and possibly other AI tools.</p>');
  $('methods').innerHTML = H.join('');
}

function exportFigure(key, format) {
  const p = plots[key];
  if (!p || !p.spec) { toast('لا يوجد رسم قابل للتصدير في هذا الوضع', 'warn'); return; }
  if (format === 'png') downloadDataUrl(FILE_PREFIX + '_' + key + '.png', p.png());
  else download(FILE_PREFIX + '_' + key + '.svg', p.svg(), 'image/svg+xml;charset=utf-8');
  log('تصدير', 'رسم ' + format.toUpperCase(), key);
  toast('تم تصدير ' + key + '.' + format);
}

function collectState() {
  return {
    schema: SCHEMA,
    saved: new Date().toISOString(),
    session: S.session,
    s: S.s,
    instrument: { white: S.white, eotf: S.eotf, peak: S.opt.peak, black: S.opt.black, ambient: S.opt.ambient, flare: S.opt.flare },
    calibration: S.cal,
    emitter: S.emitter,
    loss: S.loss,
    measured: {
      source: S.source ? { name: S.source.name, nm: S.source.nm, v: S.source.v } : null,
      material: S.material ? { name: S.material.name, nm: S.material.nm, levels: S.material.levels, A: S.material.A } : null
    },
    model: { site: SITE_VERSION, version: M.MODEL_VERSION, fingerprint: M.fingerprint(ctx()) },
    analysis: S.analysis,
    view: S.view,
    array: S.array ? { w: S.array.w, h: S.array.h, data: Array.from(S.array.data) } : null,
    protocol: { kind: S.proto.kind, n: S.proto.n, seed: S.proto.seed, rows: S.proto.rows },
    validation: S.validation,
    audit: audit.entries.slice(0, 300)
  };
}

const EOTFS = ['srgb', 'gamma22', 'gamma24', 'bt1886', 'linear'];
const PROTO_KINDS = ['sweep', 'primaries', 'random', 'critical'];
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v, lo, hi, def) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? clamp(n, lo, hi) : def;
};
const int = (v, lo, hi, def) => Math.round(num(v, lo, hi, def));
const str = (v, max) => (v === null || v === undefined || typeof v === 'object' ? '' : String(v)).slice(0, max);
const bool = (v, def) => (typeof v === 'boolean' ? v : def);

function cleanSession(o) {
  const s = isObj(o) ? o : {};
  return {
    operator: str(s.operator, 60),
    institution: str(s.institution, 80)
  };
}

const PROTO_NAMES = {
  sweep: ['مسح منتظم لـ S', 'Uniform S sweep'],
  primaries: ['مسح القنوات الأساسية', 'Primary-channel sweep'],
  random: ['عيّنات عشوائية ببذرة', 'Seeded random samples'],
  critical: ['نقاط الانتقال الحرجة', 'Critical transition points']
};

function protocolLabel(en) {
  const p = S.proto;
  if (!p.rows.length) return en ? 'no measurement protocol run' : 'لم يُشغَّل بروتوكول قياس';
  const names = PROTO_NAMES[p.kind] || PROTO_NAMES.sweep;
  const seed = p.kind === 'random' ? (en ? ', seed ' : '، بذرة ') + p.seed : '';
  return en
    ? names[1] + ', ' + p.rows.length + ' samples' + seed
    : names[0] + '، ' + p.rows.length + ' عيّنة' + seed;
}

function cleanAudit(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const e of list.slice(0, 600)) {
    if (!isObj(e)) continue;
    out.push({ t: num(e.t, 0, 8.64e15, Date.now()), kind: str(e.kind, 60), event: str(e.event, 120), value: str(e.value, 200) });
  }
  return out;
}

function cleanArray(a) {
  if (!isObj(a)) return null;
  const w = int(a.w, 2, 64, 0);
  const h = int(a.h, 2, 64, 0);
  if (w !== Number(a.w) || h !== Number(a.h) || !Array.isArray(a.data) || a.data.length !== w * h) return null;
  return { w, h, data: a.data.map((v) => num(v, 0, 1, 0)) };
}

function rebuildRows(rows) {
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const r of rows.slice(0, 801)) {
    if (!isObj(r)) continue;
    const s = num(r.s, 0, 1, NaN);
    if (!Number.isFinite(s)) continue;
    const m = measureAt(s);
    out.push({
      i: out.length, s: s, rgb: m.rgb, targetRgb: m.targetRgb, absorb: m.absorb, L: m.lab.L, a: m.lab.a, b: m.lab.b,
      nits: m.nits, od: m.od, de: m.de, xy: m.xy,
      pass: m.de <= S.analysis.tol, excluded: r.excluded === true
    });
  }
  return out;
}

function applyInstrument(o) {
  const ins = isObj(o.instrument) ? o.instrument : {};
  S.white = Object.prototype.hasOwnProperty.call(M.WHITE_POINTS, ins.white) ? ins.white : 'D65';
  S.eotf = EOTFS.includes(ins.eotf) ? ins.eotf : 'srgb';
  S.opt = {
    peak: num(ins.peak, 80, 1600, 400),
    black: num(ins.black, 0, 2, 0.05),
    ambient: num(ins.ambient, 0, 1000, 50),
    flare: num(ins.flare, 0, 0.05, 0.005)
  };
  const cal = isObj(o.calibration) ? o.calibration : {};
  S.cal = {
    gr: num(cal.gr, 0.5, 1.5, 1), gg: num(cal.gg, 0.5, 1.5, 1), gb: num(cal.gb, 0.5, 1.5, 1),
    or: num(cal.or, -0.2, 0.2, 0), og: num(cal.og, -0.2, 0.2, 0), ob: num(cal.ob, -0.2, 0.2, 0)
  };
  const em = isObj(o.emitter) ? o.emitter : {};
  S.emitter = {};
  for (const k of Object.keys(M.DEFAULT_EMITTER)) {
    const lim = M.BAND_LIMITS[k];
    S.emitter[k] = int(em[k], lim[0], lim[1], M.DEFAULT_EMITTER[k]);
  }
  const lo = isObj(o.loss) ? o.loss : {};
  const lossBase = M.LOSS_PRESETS[lo.mode === 'reflective' ? 'reflective' : 'transmissive'].typical;
  S.loss = { on: lo.on === true, mode: lo.mode === 'reflective' ? 'reflective' : 'transmissive' };
  for (const k of LOSS_KEYS) S.loss[k] = num(lo[k], M.LOSS_LIMITS[k][0], M.LOSS_LIMITS[k][1], lossBase[k]);
  S.loss.closed = Math.min(S.loss.closed, S.loss.open);
  S.source = null;
  S.material = null;
  const ms = isObj(o.measured) ? o.measured : {};
  try {
    if (isObj(ms.source)) S.source = M.makeSource(ms.source.nm, ms.source.v, str(ms.source.name, 120));
  } catch (e) { S.source = null; }
  try {
    if (isObj(ms.material)) S.material = M.makeMaterial(ms.material.nm, ms.material.levels, ms.material.A, str(ms.material.name, 120));
  } catch (e) { S.material = null; }
  const an = isObj(o.analysis) ? o.analysis : {};
  S.analysis.de = an.de === '76' ? '76' : '2000';
  S.analysis.tol = num(an.tol, 0.2, 6, 2);
  S.analysis.n = int(an.n, 9, 201, 41);
  S.analysis.spd = int(an.spd, 41, 201, 81);
  S.analysis.seed = int(an.seed, 1, 999999, 20260);
  const v = isObj(o.view) ? o.view : {};
  S.view.gap = num(v.gap, 0, 0.8, 0);
  S.view.speed = num(v.speed, 0, 4, 1.2);
  S.view.light = num(v.light, 0.4, 3.2, 2);
  S.view.rotate = bool(v.rotate, !reduced);
  S.view.guides = bool(v.guides, true);
  S.view.base = bool(v.base, false);
  S.view.wire = bool(v.wire, false);
  S.view.result = bool(v.result, true);
}

function applyProtocol(o) {
  const p = isObj(o.protocol) ? o.protocol : {};
  S.proto.kind = PROTO_KINDS.includes(p.kind) ? p.kind : 'sweep';
  S.proto.n = int(p.n, 5, 801, 41);
  S.proto.seed = int(p.seed, 1, 999999, 20260);
  S.proto.rows = rebuildRows(p.rows);
  S.proto.sel.clear();
}

function applyState(o) {
  if (!isObj(o) || o.schema !== SCHEMA) { toast('ملف غير متوافق مع مخطط wb-pixel/1.0', 'err'); return; }
  S.session = cleanSession(o.session);
  applyInstrument(o);
  S.validation = [];
  applyProtocol(o);
  audit.entries = cleanAudit(o.audit);
  syncInputs();
  const arr = cleanArray(o.array);
  if (arr) {
    $('input-width').value = arr.w;
    $('input-height').value = arr.h;
    startArray();
    S.array.data.set(arr.data);
    for (let i = 0; i < S.array.data.length; i++) {
      applyBlack(S.array.model.blackMeshes[i], S.array.data[i]);
      applyResult(S.array.model.resultMeshes[i], S.array.data[i]);
    }
    rebuildBoard();
  }
  buildDemo();
  setS(num(o.s, 0, 1, 0.42));
  renderProtocol();
  setMode('model');
  log('جلسة', 'استيراد حالة', 'JSON');
  doValidate(true);
  toast('تم استيراد حالة الجلسة — أُعيد حساب النتائج والتحقق محلياً');
}

function persist() {
  try {
    const o = collectState();
    o.audit = audit.entries.slice(0, 120);
    localStorage.setItem(STORE_KEY, JSON.stringify(o));
  } catch (e) { void e; }
}

function restore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return false;
    const o = JSON.parse(raw);
    if (!isObj(o) || o.schema !== SCHEMA) return false;
    S.session = cleanSession(o.session);
      applyInstrument(o);
    S.s = num(o.s, 0, 1, 0.42);
    S.validation = [];
    revalidate = Array.isArray(o.validation) && o.validation.length > 0;
    applyProtocol(o);
    audit.entries = cleanAudit(o.audit);
    return true;
  } catch (e) { return false; }
}

let revalidate = false;

function syncInputs() {
  updateMeasuredUI();
  syncLoss();
  $('sel-white').value = S.white;
  $('sel-eotf').value = S.eotf;
  $('opt-peak').value = S.opt.peak;
  $('opt-peak-v').textContent = S.opt.peak + ' cd/m²';
  $('opt-black').value = S.opt.black;
  $('opt-black-v').textContent = S.opt.black.toFixed(3) + ' cd/m²';
  $('opt-ambient').value = S.opt.ambient;
  $('opt-ambient-v').textContent = S.opt.ambient + ' lx';
  $('opt-flare').value = S.opt.flare;
  $('opt-flare-v').textContent = S.opt.flare.toFixed(3);
  $('cal-gr').value = S.cal.gr;
  $('cal-gg').value = S.cal.gg;
  $('cal-gb').value = S.cal.gb;
  $('cal-or').value = S.cal.or;
  $('cal-og').value = S.cal.og;
  $('cal-ob').value = S.cal.ob;
  const em = [['rp', 'rPeak'], ['rw', 'rFwhm'], ['gp', 'gPeak'], ['gw', 'gFwhm'], ['bp', 'bPeak'], ['bw', 'bFwhm']];
  for (const pair of em) {
    $('em-' + pair[0]).value = S.emitter[pair[1]];
    $('em-' + pair[0] + '-v').textContent = S.emitter[pair[1]] + ' nm';
  }
  $('v-explode').value = S.view.gap;
  $('v-explode-v').textContent = S.view.gap.toFixed(3);
  $('v-speed').value = S.view.speed;
  $('v-speed-v').textContent = S.view.speed.toFixed(1);
  $('v-light').value = S.view.light;
  $('v-light-v').textContent = S.view.light.toFixed(1);
  $('v-rotate').checked = S.view.rotate;
  $('v-guides').checked = S.view.guides;
  $('v-base').checked = S.view.base;
  $('v-wire').checked = S.view.wire;
  $('v-result').checked = S.view.result;
  $('sel-de').value = S.analysis.de;
  $('an-tol').value = S.analysis.tol;
  $('an-tol-v').textContent = S.analysis.tol.toFixed(2);
  $('an-n').value = S.analysis.n;
  $('an-n-v').textContent = String(S.analysis.n);
  $('an-spd').value = S.analysis.spd;
  $('an-spd-v').textContent = S.analysis.spd + ' عيّنة';
  $('an-seed').value = S.analysis.seed;
  $('f-operator').value = S.session.operator;
  $('f-institution').value = S.session.institution;
  $('f-protocol').value = protocolLabel(L('ar', 'en') === 'en');
  $('protocol-kind').value = S.proto.kind;
  $('protocol-n').value = S.proto.n;
  $('protocol-seed').value = S.proto.seed;
  if (guidesGroup) guidesGroup.visible = S.view.guides;
  if (keyLight) keyLight.intensity = S.view.light;
  if (controls) { controls.autoRotate = S.view.rotate; controls.autoRotateSpeed = S.view.speed; }
}

function refreshWireframe() {
  const apply = function (model) {
    if (!model) return;
    model.whiteMeshes[0].material.wireframe = S.view.wire;
    for (const m of model.blackMeshes) m.material.wireframe = S.view.wire;
    for (const m of model.resultMeshes) m.material.wireframe = S.view.wire;
  };
  apply(demoModel);
  if (S.array) apply(S.array.model);
}

function buildReport() {
  const m = measureAt(S.s);
  const active = S.proto.rows.filter((r) => !r.excluded);
  const st = active.length ? M.statistics(active.map((r) => r.de)) : null;
  const figures = [];
  const specs = [
    ['spd', 'التوزيع الطيفي', spdSpec(m, false)],
    ['transfer', 'دالة النقل', plots.transfer ? plots.transfer.spec : null],
    ['cie', 'مخطط CIE 1931', plots.cie ? plots.cie.spec : null],
    ['steps', 'الخطوة الإدراكية', plots.steps ? plots.steps.spec : null]
  ];
  for (const item of specs) {
    if (!item[2]) continue;
    const p = plots[item[0]] || new Plot(document.createElement('canvas'));
    const prev = p.spec;
    p.spec = item[2];
    figures.push({ title: item[1], svg: p.svgAt(420, 250) });
    p.spec = prev;
  }
  let ps = null;
  if (st) {
    ps = {
      n: st.n, mean: st.mean, sd: st.sd, p95: st.p95, max: st.max,
      within: ((active.filter((r) => r.pass).length / active.length) * 100).toFixed(1)
    };
  }
  $('report-body').innerHTML = reportHTML({
    session: { ...S.session, protocol: protocolLabel(L('ar', 'en') === 'en') },
    instrument: { white: S.white, eotf: S.eotf, peak: S.opt.peak, black: S.opt.black, ambient: S.opt.ambient, flare: S.opt.flare },
    emitter: S.emitter,
    calibration: S.cal,
    analysis: S.analysis,
    measurement: m,
    protocolStats: ps,
    validation: S.validation,
    figures: figures,
    model: {
      fingerprint: M.fingerprint(ctx()),
      source: S.source ? 'طيف مقاس: ' + S.source.name : null,
      material: S.material ? 'طيف مقاس: ' + S.material.name : null,
      loss: lossText()
    },
    versionText: L('إصدار الموقع ', 'Site version ') + SITE_VERSION,
    lossNote: S.loss.on ? L('الفقد البصري مفعّل: العبور الكامل والإغلاق التام أعلاه يخصّان الطبقة المثالية. أما أرقام الضوء والألوان في هذا التقرير فتشمل الفقد.', 'Optical loss is on: the full transmission and full closure above apply to the ideal layer. The light and colour figures in this report include the loss.') : '',
    date: new Date().toLocaleString('en-GB')
  });
  $('report').classList.remove('hidden');
  log('توثيق', 'توليد تقرير', 'HTML');
}

function cellFrom(e) {
  const a = S.array;
  const r = $('canvas-2d').getBoundingClientRect();
  return {
    x: clamp(Math.floor(((e.clientX - r.left) / r.width) * a.w), 0, a.w - 1),
    y: clamp(Math.floor(((e.clientY - r.top) / r.height) * a.h), 0, a.h - 1)
  };
}

function setEraser(on) {
  S.eraser = on;
  $('btn-eraser').classList.toggle('on', on);
  $('btn-brush').classList.toggle('on', !on);
  redrawBoard();
}

function setBrushSize(n) {
  S.brushSize = clamp(n, 1, 4);
  $('brush-size-value').textContent = S.brushSize;
  redrawBoard();
}

function updateSetupCount() {
  const w = parseInt($('input-width').value, 10);
  const h = parseInt($('input-height').value, 10);
  const ok = Number.isFinite(w) && Number.isFinite(h) && w >= 2 && w <= 64 && h >= 2 && h <= 64;
  $('setup-count').textContent = ok ? fmt.format(w * h) + ' عيّنة · ' + fmt.format(w * h * 2) + ' طبقة' : 'أبعاد غير صالحة';
  for (const b of $('setup-presets').children) {
    b.classList.toggle('on', ok && Number(b.dataset.size) === w && Number(b.dataset.size) === h);
  }
}

function handleFile(f) {
  if (!f) return;
  if (!f.type || f.type.indexOf('image/') !== 0) { toast('الملف ليس صورة', 'err'); return; }
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = function () {
    URL.revokeObjectURL(url);
    setMode('image');
    beginImage(img, f.name);
  };
  img.onerror = function () {
    URL.revokeObjectURL(url);
    toast('تعذر فك ترميز الصورة', 'err');
  };
  img.src = url;
}

function exportRows(rows, tag) {
  if (!rows.length) { toast('لا توجد صفوف للتصدير', 'warn'); return; }
  const data = rows.map(function (r) {
    const ab = r.absorb || { red: NaN, green: NaN, blue: NaN, neutral: NaN };
    const tg = r.targetRgb || { r: '', g: '', b: '' };
    return [r.i, r.s.toFixed(6), r.rgb.r, r.rgb.g, r.rgb.b, tg.r, tg.g, tg.b,
      nf(ab.red, 5), nf(ab.green, 5), nf(ab.blue, 5), nf(ab.neutral, 5),
      r.L.toFixed(4), r.a.toFixed(4), r.b.toFixed(4),
      r.xy.x.toFixed(5), r.xy.y.toFixed(5), r.nits.toFixed(4), r.od.toFixed(5), r.de.toFixed(5),
      r.pass ? 'PASS' : 'FAIL', r.excluded ? 'EXCLUDED' : 'INCLUDED'];
  });
  download(FILE_PREFIX + '_' + tag + '.csv',
    toCSV(['index', 'S', 'out_R', 'out_G', 'out_B', 'paper_R', 'paper_G', 'paper_B',
      'absorb_red_band', 'absorb_green_band', 'absorb_blue_band', 'absorb_neutral',
      'L', 'a', 'b', 'x', 'y', 'cd_m2', 'OD', 'dE_vs_paper', 'verdict', 'state'], data),
    'text/csv;charset=utf-8');
  log('تصدير', 'بروتوكول CSV', rows.length + ' صف');
  toast('تم تصدير ' + rows.length + ' صف');
}

function doValidate(quiet) {
  const t0 = performance.now();
  S.validation = runValidation({
    sToRgbFloat: sToRgbFloat,
    sToRgb255: sToRgb255,
    rgbToS: rgbToS,
    SPECTRUM_STOPS: SPECTRUM_STOPS,
    GRID_STEPS: GRID_STEPS,
    createWBModel: createWBModel
  });
  const pass = S.validation.filter((t) => t.pass).length;
  renderValidation();
  log('تحقق', 'تشغيل الحزمة', pass + '/' + S.validation.length + ' · ' + (performance.now() - t0).toFixed(1) + 'ms');
  if (quiet === true) { persist(); return; }
  toast(pass === S.validation.length
    ? 'نجحت كل الاختبارات (' + pass + '/' + S.validation.length + ')'
    : 'فشل ' + (S.validation.length - pass) + ' اختبار',
    pass === S.validation.length ? 'ok' : 'err');
  persist();
}

function doSpectralValidate() {
  const res = runSpectralValidation(ctx());
  const pass = res.filter((t) => t.pass).length;
  $('spectral-count').textContent = pass + '/' + res.length;
  $('spectral-list').innerHTML = res.map(function (t) {
    return '<div class="vtest ' + (t.pass ? 'pass' : 'fail') + '"><span class="badge">' +
      (t.pass ? 'PASS' : 'FAIL') + '</span><div><b>' + esc(t.id) + ' · ' + esc(t.name) +
      '</b><small>' + esc(t.detail) + '</small></div></div>';
  }).join('');
  log('تحقق', 'فحص النموذج الطيفي', pass + '/' + res.length);
  toast(pass === res.length ? 'النموذج الطيفي سليم (' + pass + '/' + res.length + ')' : 'فشل ' + (res.length - pass) + ' فحص طيفي',
    pass === res.length ? 'ok' : 'err');
}

function doExport(kind) {
  if (kind === 'state') {
    const st = collectState();
    st.validation = (st.validation || []).map((r) => ({ ...r, group: t(r.group), name: t(r.name) }));
    st.audit = (st.audit || []).map((e) => ({ ...e, kind: t(e.kind), event: t(e.event), value: t(e.value) }));
    download(FILE_PREFIX + '_state.json', JSON.stringify(st, null, 2), 'application/json');
    toast('تم تصدير حالة الجلسة');
  } else if (kind === 'protocol') {
    if (!S.proto.rows.length) { toast('لا توجد نتائج بروتوكول', 'warn'); return; }
    exportRows(S.proto.rows, 'protocol');
  } else if (kind === 'spectrum') {
    const m = measureAt(S.s);
    download(FILE_PREFIX + '_spectrum.csv',
      toCSV(['wavelength_nm', 'sample_power', 'white_base'], m.spd.map((p) => [p.nm.toFixed(2), p.v.toFixed(6), p.w.toFixed(6)])),
      'text/csv;charset=utf-8');
    toast('تم تصدير منحنى الطيف');
  } else if (kind === 'audit') $('btn-audit-csv').click();
  else if (kind === 'validation') $('btn-export-validation').click();
  else if (kind === 'scene') $('btn-scene-png').click();
  else if (kind === 'figures') { setMode('analysis'); setTimeout(function () { $('btn-all-svg').click(); }, 160); }
  else if (kind === 'bibtex') $('btn-bibtex').click();
  else if (kind === 'import') $('import-input').click();
  if (kind !== 'import') log('تصدير', kind, 'file');
}

function bind() {
  $('btn-mode-3d').addEventListener('click', function () { if (!demoModel) buildDemo(); setMode('model'); });
  $('btn-mode-analysis').addEventListener('click', function () { setMode('analysis'); });
  $('btn-mode-studio').addEventListener('click', function () { setMode(S.array ? 'studio' : 'setup'); });
  $('btn-mode-image').addEventListener('click', function () { setMode('image'); });
  $('btn-mode-protocol').addEventListener('click', function () { setMode('protocol'); });
  $('btn-mode-validation').addEventListener('click', function () { setMode('validation'); });
  $('btn-goto-analysis').addEventListener('click', function () { setMode('analysis'); });
  $('modes').addEventListener('click', function (e) {
    if (!e.target.closest('.mode') || !window.matchMedia('(max-width: 1080px)').matches) return;
    const vp = $('viewport');
    const offset = getComputedStyle($('topbar')).position === 'sticky' ? $('topbar').getBoundingClientRect().height : 0;
    if (vp.getBoundingClientRect().top < offset) {
      window.scrollTo({ top: window.scrollY + vp.getBoundingClientRect().top - offset, behavior: 'smooth' });
    }
  });

  $('s-slider').addEventListener('input', function () { setS(Number($('s-slider').value) / 1e6); });
  $('s-slider').addEventListener('change', function () { log('عيّنة', 'تغيير S', S.s.toFixed(6)); });
  $('s-number').addEventListener('change', function () {
    let v = parseInt($('s-number').value, 10);
    if (!Number.isFinite(v)) v = Math.round(S.s * 1e6);
    setS(clamp(v, 0, 1000000) / 1e6, true);
  });
  $('s-presets').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-s]');
    if (b) setS(parseFloat(b.dataset.s), true);
  });

  $('sel-white').addEventListener('change', function () { S.white = M.WHITE_POINTS[$('sel-white').value] ? $('sel-white').value : 'D65'; updateReadouts(); log('معايرة', 'نقطة البيضاء', S.white); persist(); });
  $('sel-eotf').addEventListener('change', function () { S.eotf = $('sel-eotf').value; updateReadouts(); log('معايرة', 'EOTF', S.eotf); persist(); });
  const optics = [['opt-peak', 'peak', 0, ' cd/m²'], ['opt-black', 'black', 3, ' cd/m²'], ['opt-ambient', 'ambient', 0, ' lx'], ['opt-flare', 'flare', 3, '']];
  for (const o of optics) {
    $(o[0]).addEventListener('input', function () {
      S.opt[o[1]] = Number($(o[0]).value);
      $(o[0] + '-v').textContent = S.opt[o[1]].toFixed(o[2]) + o[3];
      updateReadouts();
    });
    $(o[0]).addEventListener('change', function () { log('ضوئيات', o[0], S.opt[o[1]]); persist(); });
  }
  const cals = [['cal-gr', 'gr'], ['cal-gg', 'gg'], ['cal-gb', 'gb'], ['cal-or', 'or'], ['cal-og', 'og'], ['cal-ob', 'ob']];
  for (const c of cals) {
    $(c[0]).addEventListener('change', function () {
      const v = Number($(c[0]).value);
      const gain = c[1].charAt(0) === 'g';
      S.cal[c[1]] = Number.isFinite(v) ? clamp(v, gain ? 0.5 : -0.2, gain ? 1.5 : 0.2) : (gain ? 1 : 0);
      $(c[0]).value = S.cal[c[1]];
      updateReadouts();
      log('معايرة', c[1], S.cal[c[1]]);
      persist();
    });
  }
  $('btn-cal-reset').addEventListener('click', function () {
    S.cal = { gr: 1, gg: 1, gb: 1, or: 0, og: 0, ob: 0 };
    syncInputs(); updateReadouts(); log('مادة', 'تصفير الانحراف', 'ideal'); persist();
    toast('عادت المادة إلى الامتصاص المطلوب تماماً');
  });

  let bandTimer = 0;
  const ems = [['em-rp', 'rPeak'], ['em-rw', 'rFwhm'], ['em-gp', 'gPeak'], ['em-gw', 'gFwhm'], ['em-bp', 'bPeak'], ['em-bw', 'bFwhm']];
  for (const e of ems) {
    $(e[0]).addEventListener('input', function () {
      S.emitter[e[1]] = Number($(e[0]).value);
      $(e[0] + '-v').textContent = S.emitter[e[1]] + ' nm';
      clearTimeout(bandTimer);
      bandTimer = setTimeout(updateReadouts, 120);
    });
    $(e[0]).addEventListener('change', function () { updateReadouts(); log('نطاقات', e[1], S.emitter[e[1]]); persist(); });
  }
  $('btn-em-reset').addEventListener('click', function () {
    S.emitter = { ...M.DEFAULT_EMITTER };
    syncInputs(); updateReadouts(); log('نطاقات', 'استعادة مرجعية', 'default'); persist();
    toast('تمت استعادة نطاقات الامتصاص المرجعية');
  });
  $('btn-em-optimize').addEventListener('click', function () {
    const btn = $('btn-em-optimize');
    if (btn.disabled) return;
    if (S.material) { toast('غير متاح مع طيف مادة مقاس: النطاقات لا تُستخدم', 'warn'); return; }
    btn.disabled = true;
    const label = btn.textContent;
    const before = M.designError(S.emitter, ctx(), 33);
    const gen = M.optimizeBandsSteps(S.emitter, ctx(), 420);
    const tick = function () {
      const deadline = performance.now() + 40;
      let r = null;
      while (performance.now() < deadline) {
        r = gen.next();
        if (r.done) break;
      }
      const v = r && r.value;
      if (r && !r.done) {
        btn.textContent = 'جارٍ البحث… ' + Math.round((v.evals / v.limit) * 100) + '%';
        setTimeout(tick, 0);
        return;
      }
      btn.disabled = false;
      btn.textContent = label;
      if (!v || v.score >= before.score) { toast('النطاقات الحالية هي الأفضل تقريباً'); return; }
      S.emitter = { ...v.best };
      syncInputs();
      updateReadouts();
      const after = M.designError(S.emitter, ctx(), 33);
      log('نطاقات', 'تصميم أمثل', 'mean ΔE ' + before.mean.toFixed(2) + ' → ' + after.mean.toFixed(2));
      toast('متوسط ΔE لألوان الورقة: ' + before.mean.toFixed(2) + ' ← ' + after.mean.toFixed(2));
      persist();
    };
    setTimeout(tick, 0);
  });

  let lossTimer = 0;
  const lossChanged = function (what, value) {
    updateReadouts();
    log('فقد', what, value);
    persist();
  };
  $('loss-on').addEventListener('change', function () {
    setLoss({ on: $('loss-on').checked });
    lossChanged('احسب الفقد البصري', S.loss.on ? 'on' : 'off');
  });
  $('loss-mode').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-mode]');
    if (!b || b.dataset.mode === S.loss.mode) return;
    const preset = lossPresetName() || 'typical';
    setLoss({ mode: b.dataset.mode, ...M.LOSS_PRESETS[b.dataset.mode][preset] });
    lossChanged('مصدر الضوء', S.loss.mode);
  });
  $('loss-preset').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-preset]');
    if (!b) return;
    setLoss({ ...M.LOSS_PRESETS[S.loss.mode][b.dataset.preset] });
    lossChanged('مجموعة قيم جاهزة', b.dataset.preset);
  });
  $('loss-ar').addEventListener('change', function () {
    setLoss({ surface: $('loss-ar').checked ? M.SURFACE_COATED : M.SURFACE_PLAIN });
    lossChanged('طلاء مانع للانعكاس', S.loss.surface);
  });
  for (const k of ['contrast', 'de', 'white']) {
    $('need-' + k).addEventListener('input', function () { syncNeed(); renderNeed(); });
    $('need-' + k).addEventListener('change', function () { log('فقد', 'ماذا يجب أن تحقق المادة؟', k + ' = ' + NEED[k]); });
  }
  for (const k of LOSS_KEYS) {
    $('loss-' + k).addEventListener('input', function () {
      setLoss({ [k]: Number($('loss-' + k).value) });
      clearTimeout(lossTimer);
      if (S.loss.on) lossTimer = setTimeout(updateReadouts, 120);
    });
    $('loss-' + k).addEventListener('change', function () { clearTimeout(lossTimer); lossChanged(k, S.loss[k]); });
  }

  const importError = function (e) {
    const code = e && e.message;
    const map = {
      SOURCE_ROWS: 'الملف يحتاج 5 صفوف على الأقل: الطول الموجي ثم القيمة',
      SOURCE_RANGE: 'يجب أن يغطي الطيف من 420 إلى 700 nm على الأقل',
      SOURCE_EMPTY: 'كل قيم الطيف صفر',
      MATERIAL_LEVELS: 'يلزم عمودان على الأقل لمستويات S',
      MATERIAL_S_RANGE: 'قيم S في العنوان يجب أن تكون بين 0 و 1 أو بين 0 و 100',
      MATERIAL_ROWS: 'الملف يحتاج 5 صفوف بيانات على الأقل',
      MATERIAL_HEADER: 'الصف الأول يجب أن يكون: nm ثم قيم S',
      MATERIAL_RANGE: 'يجب أن يغطي الطيف من 420 إلى 700 nm على الأقل',
      MATERIAL_DUPLICATE: 'قيم S في الصف الأول مكررة — إن كانت الفاصلة العشرية «,» فافصل الأعمدة بـ «;»',
      CSV_COLUMNS: 'عدد الأعمدة في بعض الصفوف لا يطابق العنوان — إن كانت الفاصلة العشرية «,» فافصل الأعمدة بـ «;»',
      CSV_NUMBER: 'في الملف خلية فارغة أو قيمة ليست رقماً'
    };
    return map[code] || 'تعذرت قراءة الملف';
  };
  const measuredChanged = function (kind, name) {
    updateMeasuredUI();
    syncLoss();
    updateReadouts();
    chartsDirty = true;
    log('بيانات', kind, name);
    persist();
  };
  $('btn-src-import').addEventListener('click', function () { $('src-input').click(); });
  $('btn-mat-import').addEventListener('click', function () { $('mat-input').click(); });
  $('src-input').addEventListener('change', function () {
    const f = $('src-input').files && $('src-input').files[0];
    $('src-input').value = '';
    if (!f) return;
    f.text().then(function (text) {
      try {
        S.source = M.parseSourceCsv(text, f.name);
      } catch (e) { toast(importError(e), 'err'); return; }
      measuredChanged('استيراد طيف', f.name);
      toast('تم استيراد طيف المصدر الأبيض');
    });
  });
  $('mat-input').addEventListener('change', function () {
    const f = $('mat-input').files && $('mat-input').files[0];
    $('mat-input').value = '';
    if (!f) return;
    f.text().then(function (text) {
      try {
        S.material = M.parseMaterialCsv(text, f.name);
      } catch (e) { toast(importError(e), 'err'); return; }
      measuredChanged('استيراد طيف', f.name);
      toast('تم استيراد طيف المادة');
    });
  });
  $('btn-src-clear').addEventListener('click', function () {
    if (!S.source) return;
    S.source = null;
    measuredChanged('إزالة طيف', 'source');
    toast('عاد المصدر الأبيض إلى النموذج المعاير على D65');
  });
  $('btn-mat-clear').addEventListener('click', function () {
    if (!S.material) return;
    S.material = null;
    measuredChanged('إزالة طيف', 'material');
    toast('عاد المحاكي إلى النموذج الغاوسي');
  });

  $('v-explode').addEventListener('input', function () {
    S.view.gap = Number($('v-explode').value);
    $('v-explode-v').textContent = S.view.gap.toFixed(3);
    applyLayers(demoModel, S.view.gap);
    if (S.array) applyLayers(S.array.model, modelGap(S.array.model));
    bake();
  });
  $('v-explode').addEventListener('change', function () { log('عارض', 'تباعد الطبقات', S.view.gap.toFixed(3)); persist(); });
  $('v-speed').addEventListener('input', function () {
    S.view.speed = Number($('v-speed').value);
    $('v-speed-v').textContent = S.view.speed.toFixed(1);
    if (controls) controls.autoRotateSpeed = S.view.speed;
  });
  $('v-light').addEventListener('input', function () {
    S.view.light = Number($('v-light').value);
    $('v-light-v').textContent = S.view.light.toFixed(1);
    if (keyLight) keyLight.intensity = S.view.light;
  });
  $('v-rotate').addEventListener('change', function () { S.view.rotate = $('v-rotate').checked; if (controls) controls.autoRotate = S.view.rotate; persist(); });
  $('v-guides').addEventListener('change', function () { S.view.guides = $('v-guides').checked; if (guidesGroup) guidesGroup.visible = S.view.guides; persist(); });
  $('v-result').addEventListener('change', function () {
    S.view.result = $('v-result').checked;
    updateReadouts();
    if (S.array) for (let i = 0; i < S.array.data.length; i++) applyResult(S.array.model.resultMeshes[i], S.array.data[i]);
    persist();
  });
  $('v-base').addEventListener('change', function () {
    S.view.base = $('v-base').checked;
    updateReadouts();
    if (S.array) {
      for (let i = 0; i < S.array.data.length; i++) {
        applyBlack(S.array.model.blackMeshes[i], S.array.data[i]);
        applyResult(S.array.model.resultMeshes[i], S.array.data[i]);
      }
    }
    persist();
  });
  $('v-wire').addEventListener('change', function () { S.view.wire = $('v-wire').checked; refreshWireframe(); persist(); });
  $('btn-camera-reset').addEventListener('click', function () {
    if (controls) { camera.position.set(2.9, 2.1, 5); controls.target.set(0, 0.15, 0); controls.update(); }
  });
  $('canvas-3d').addEventListener('dblclick', function () { $('btn-camera-reset').click(); });
  $('btn-scene-png').addEventListener('click', function () {
    if (!renderer) { toast('العارض ثلاثي الأبعاد غير متاح', 'err'); return; }
    renderer.render(scene, camera);
    downloadDataUrl(FILE_PREFIX + '_scene.png', $('canvas-3d').toDataURL('image/png'));
    log('تصدير', 'لقطة المجسم', 'PNG');
  });

  $('sel-de').addEventListener('change', function () {
    S.analysis.de = $('sel-de').value;
    updateReadouts(); renderProtocol(); renderImageStats();
    log('تحليل', 'مقياس الفرق', S.analysis.de); persist();
  });
  $('an-tol').addEventListener('input', function () {
    S.analysis.tol = Number($('an-tol').value);
    $('an-tol-v').textContent = S.analysis.tol.toFixed(2);
    updateReadouts(); renderProtocol(); renderImageStats(); renderImageHistogram();
  });
  $('an-tol').addEventListener('change', function () { log('تحليل', 'حد القبول', S.analysis.tol); persist(); });
  $('an-n').addEventListener('input', function () { S.analysis.n = Number($('an-n').value); $('an-n-v').textContent = String(S.analysis.n); chartsDirty = true; });
  $('an-spd').addEventListener('input', function () { S.analysis.spd = Number($('an-spd').value); $('an-spd-v').textContent = S.analysis.spd + ' عيّنة'; chartsDirty = true; });
  $('an-seed').addEventListener('change', function () {
    S.analysis.seed = clamp(parseInt($('an-seed').value, 10) || 20260, 1, 999999);
    $('an-seed').value = S.analysis.seed;
    $('protocol-seed').value = S.analysis.seed;
    persist();
  });

  $('input-width').addEventListener('input', updateSetupCount);
  $('input-height').addEventListener('input', updateSetupCount);
  $('setup-presets').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-size]');
    if (!b) return;
    $('input-width').value = b.dataset.size;
    $('input-height').value = b.dataset.size;
    $('setup-error').classList.add('hidden');
    updateSetupCount();
  });
  $('btn-start-studio').addEventListener('click', startArray);
  $('btn-toolbar-dims').addEventListener('click', function () {
    if (S.array) { $('input-width').value = S.array.w; $('input-height').value = S.array.h; }
    updateSetupCount();
    setMode('setup');
  });
  $('btn-change-dims').addEventListener('click', function () { $('btn-toolbar-dims').click(); });
  $('btn-brush').addEventListener('click', function () { setEraser(false); });
  $('btn-eraser').addEventListener('click', function () { setEraser(true); });
  $('btn-brush-minus').addEventListener('click', function () { setBrushSize(S.brushSize - 1); });
  $('btn-brush-plus').addEventListener('click', function () { setBrushSize(S.brushSize + 1); });
  $('toolbar-s-slider').addEventListener('input', function () {
    S.brushS = Number($('toolbar-s-slider').value) / 1e6;
    $('toolbar-s-value').textContent = S.brushS.toFixed(3);
    $('toolbar-s-slider').style.setProperty('--thumb', css(physRgb(S.brushS)));
  });
  $('btn-fill').addEventListener('click', function () {
    const a = S.array;
    if (!a) return;
    const map = new Map();
    for (let i = 0; i < a.data.length; i++) {
      if (a.data[i] !== S.brushS) { map.set(i, a.data[i]); setCell(i, S.brushS); }
    }
    pushUndo(map); redrawBoard(); log('مصفوفة', 'تعبئة', S.brushS.toFixed(4));
  });
  $('btn-gradient').addEventListener('click', function () {
    const a = S.array;
    if (!a) return;
    const map = new Map();
    for (let y = 0; y < a.h; y++) {
      for (let x = 0; x < a.w; x++) {
        const i = y * a.w + x;
        const v = a.w > 1 ? x / (a.w - 1) : 0;
        if (a.data[i] !== v) { map.set(i, a.data[i]); setCell(i, v); }
      }
    }
    pushUndo(map); redrawBoard(); log('مصفوفة', 'تدرج مرجعي', a.w + '×' + a.h);
    toast('تم تطبيق تدرج S أفقي مرجعي');
  });
  $('btn-undo').addEventListener('click', doUndo);
  $('btn-redo').addEventListener('click', doRedo);
  $('btn-clear').addEventListener('click', function () {
    const a = S.array;
    if (!a) return;
    const map = new Map();
    for (let i = 0; i < a.data.length; i++) {
      if (a.data[i] !== 0) { map.set(i, a.data[i]); setCell(i, 0); }
    }
    if (!map.size) { toast('المصفوفة فارغة أصلاً', 'info'); return; }
    pushUndo(map); redrawBoard(); log('مصفوفة', 'مسح', map.size + ' خلية');
    toast('تم المسح — Ctrl+Z للتراجع', 'warn');
  });
  $('btn-grid-toggle').addEventListener('click', function () {
    S.gridLines = !S.gridLines;
    $('btn-grid-toggle').classList.toggle('on', S.gridLines);
    redrawBoard();
  });
  $('btn-array-csv').addEventListener('click', exportArrayCSV);
  $('btn-array-png').addEventListener('click', function () {
    const a = S.array;
    if (!a) return;
    const k = Math.max(1, Math.ceil(1024 / Math.max(a.w, a.h)));
    const out = document.createElement('canvas');
    out.width = a.w * k;
    out.height = a.h * k;
    const oc = out.getContext('2d');
    oc.imageSmoothingEnabled = false;
    oc.drawImage(board, 0, 0, out.width, out.height);
    downloadDataUrl(FILE_PREFIX + '_array.png', out.toDataURL('image/png'));
    log('تصدير', 'مصفوفة PNG', out.width + '×' + out.height);
  });

  const c = $('canvas-2d');
  c.addEventListener('pointerdown', function (e) {
    if (!S.array || (e.pointerType === 'mouse' && e.button !== 0)) return;
    c.setPointerCapture(e.pointerId);
    stroke = new Map();
    const cell = cellFrom(e);
    paintCell(cell.x, cell.y);
    lastCell = cell;
    hoverCell = cell;
    redrawBoard();
  });
  c.addEventListener('pointermove', function (e) {
    if (!S.array) return;
    const cell = cellFrom(e);
    hoverCell = cell;
    if (stroke) {
      if (lastCell) paintLine(lastCell, cell);
      else paintCell(cell.x, cell.y);
      lastCell = cell;
    }
    redrawBoard();
  });
  const endStroke = function () {
    if (stroke) {
      pushUndo(stroke);
      stroke = null;
      lastCell = null;
      redrawBoard();
      log('مصفوفة', 'رسم', 'stroke');
    }
  };
  c.addEventListener('pointerup', endStroke);
  c.addEventListener('pointercancel', endStroke);
  c.addEventListener('pointerleave', function () {
    if (!stroke) { hoverCell = null; redrawBoard(); }
  });

  const openFile = function () { $('file-input').click(); };
  $('btn-open-image').addEventListener('click', openFile);
  $('btn-open-image-2').addEventListener('click', openFile);
  $('btn-open-image-3').addEventListener('click', openFile);
  $('file-input').addEventListener('change', function () {
    const f = $('file-input').files && $('file-input').files[0];
    $('file-input').value = '';
    handleFile(f);
  });
  $('img-mode').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-m]');
    if (!b || !S.image) return;
    S.imageMode = b.dataset.m;
    for (const q of $('img-mode').children) q.classList.toggle('on', q === b);
    paintImage();
  });
  $('btn-image-png').addEventListener('click', function () {
    if (!S.image) return;
    downloadDataUrl(FILE_PREFIX + '_image_' + S.imageMode + '.png', $('image-canvas-2d').toDataURL('image/png'));
    log('تصدير', 'صورة PNG', S.imageMode);
  });
  $('btn-image-csv').addEventListener('click', function () {
    const im = S.image;
    if (!im) return;
    const st = im.stats;
    const rows = [
      ['pixels', im.w * im.h], ['mean_dE', st.mean.toFixed(6)], ['sd_dE', st.sd.toFixed(6)],
      ['p95_dE', st.p95.toFixed(6)], ['max_dE', st.max.toFixed(6)], ['levels', im.levels],
      ['tolerance', S.analysis.tol], ['white_point', S.white], ['eotf', S.eotf], ['time_ms', im.ms.toFixed(1)]
    ];
    for (let i = 0; i < 40; i++) {
      rows.push(['hist_' + (i * 0.25).toFixed(2) + '_' + ((i + 1) * 0.25).toFixed(2), im.hist[i]]);
    }
    download(FILE_PREFIX + '_image.csv', toCSV(['metric', 'value'], rows), 'text/csv;charset=utf-8');
    log('تصدير', 'ملخص صورة CSV', im.name);
  });
  $('btn-cancel-image').addEventListener('click', function () {
    S.imageJob++;
    $('image-progress').classList.add('hidden');
    if (!S.image) $('image-empty').classList.remove('hidden');
    toast('أُلغي القياس', 'warn');
  });
  const stage = $('image-stage');
  let depth = 0;
  stage.addEventListener('dragenter', function (e) { e.preventDefault(); depth++; stage.classList.add('drag'); });
  stage.addEventListener('dragover', function (e) { e.preventDefault(); });
  stage.addEventListener('dragleave', function (e) {
    e.preventDefault();
    depth = Math.max(0, depth - 1);
    if (!depth) stage.classList.remove('drag');
  });
  stage.addEventListener('drop', function (e) {
    e.preventDefault();
    depth = 0;
    stage.classList.remove('drag');
    handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
  });
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  $('btn-protocol-run').addEventListener('click', runProtocol);
  $('btn-protocol-clear').addEventListener('click', function () {
    if (!S.proto.rows.length) { toast('لا توجد نتائج', 'info'); return; }
    S.proto.rows = [];
    S.proto.sel.clear();
    renderProtocol();
    log('بروتوكول', 'مسح النتائج', 'clear');
    toast('تم مسح النتائج', 'warn');
    persist();
  });
  $('protocol-kind').addEventListener('change', function () { S.proto.kind = $('protocol-kind').value; });
  $('protocol-search').addEventListener('input', function () { S.proto.search = $('protocol-search').value.trim(); renderProtocol(); });
  $('protocol-filter').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-f]');
    if (!b) return;
    S.proto.filter = b.dataset.f;
    for (const q of $('protocol-filter').children) q.classList.toggle('on', q === b);
    renderProtocol();
  });
  $('protocol-table').addEventListener('click', function (e) {
    const th = e.target.closest('th[data-sort]');
    if (th) {
      if (S.proto.sort === th.dataset.sort) S.proto.asc = !S.proto.asc;
      else { S.proto.sort = th.dataset.sort; S.proto.asc = true; }
      renderProtocol();
      return;
    }
    const open = e.target.closest('button[data-open]');
    if (open) openDrawer(Number(open.dataset.open));
  });
  $('protocol-body').addEventListener('change', function (e) {
    const cb = e.target.closest('input[data-sel]');
    if (!cb) return;
    const i = Number(cb.dataset.sel);
    if (cb.checked) S.proto.sel.add(i); else S.proto.sel.delete(i);
    renderProtocol();
  });
  $('proto-select-all').addEventListener('change', function () {
    const rows = visibleRows();
    if ($('proto-select-all').checked) rows.forEach(function (r) { S.proto.sel.add(r.i); });
    else rows.forEach(function (r) { S.proto.sel.delete(r.i); });
    renderProtocol();
  });
  $('btn-bulk-exclude').addEventListener('click', function () {
    for (const i of S.proto.sel) {
      const r = S.proto.rows.find((q) => q.i === i);
      if (r) r.excluded = true;
    }
    log('بروتوكول', 'استبعاد', S.proto.sel.size + ' عينة');
    S.proto.sel.clear();
    renderProtocol();
    persist();
  });
  $('btn-bulk-include').addEventListener('click', function () {
    for (const i of S.proto.sel) {
      const r = S.proto.rows.find((q) => q.i === i);
      if (r) r.excluded = false;
    }
    S.proto.sel.clear();
    renderProtocol();
    persist();
  });
  $('btn-bulk-clear').addEventListener('click', function () { S.proto.sel.clear(); renderProtocol(); });
  $('btn-bulk-export').addEventListener('click', function () {
    exportRows(S.proto.rows.filter(function (r) { return S.proto.sel.has(r.i); }), 'selected');
  });
  $('btn-drawer-close').addEventListener('click', function () { $('drawer').classList.add('hidden'); });
  $('drawer').addEventListener('click', function (e) { if (e.target === $('drawer')) $('drawer').classList.add('hidden'); });
  $('btn-drawer-apply').addEventListener('click', function () {
    if (drawerRow) {
      setS(drawerRow.s, true);
      $('drawer').classList.add('hidden');
      setMode('model');
      toast('تم تطبيق العيّنة على المجسم');
    }
  });
  $('btn-drawer-csv').addEventListener('click', function () { if (drawerRow) exportRows([drawerRow], 'sample_' + drawerRow.i); });

  $('btn-validate').addEventListener('click', doValidate);
  $('btn-run-validation').addEventListener('click', doValidate);
  $('btn-run-spectral').addEventListener('click', doSpectralValidate);
  $('btn-export-validation').addEventListener('click', function () {
    if (!S.validation.length) { toast('شغّل حزمة التحقق أولاً', 'warn'); return; }
    download(FILE_PREFIX + '_validation.json',
      JSON.stringify({ schema: SCHEMA, date: new Date().toISOString(), model: { version: M.MODEL_VERSION, fingerprint: M.fingerprint(ctx()) }, results: S.validation.map((r) => ({ ...r, group: t(r.group), name: t(r.name) })) }, null, 2),
      'application/json');
  });
  $('audit-filter').addEventListener('input', renderAudit);
  $('btn-audit-csv').addEventListener('click', function () {
    download(FILE_PREFIX + '_audit.csv', toCSV(['timestamp', 'kind', 'event', 'value'], audit.rows()), 'text/csv;charset=utf-8');
    toast('تم تصدير سجل التدقيق');
  });
  $('btn-bibtex').addEventListener('click', function () {
    download(FILE_PREFIX + '.bib', bibtex({ ...S.session, protocol: protocolLabel(true) }, M.fingerprint(ctx()), S.loss.on ? 'Optical loss included, ' + S.loss.mode + ' variant' : 'Ideal model without optical loss'), 'application/x-bibtex');
    toast('تم تصدير الاستشهاد');
  });

  $('btn-report').addEventListener('click', buildReport);
  $('btn-report-close').addEventListener('click', function () { $('report').classList.add('hidden'); });
  $('btn-report-print').addEventListener('click', function () { window.print(); });
  $('btn-report-html').addEventListener('click', function () {
    const css = 'body{font-family:Tahoma,sans-serif;max-width:900px;margin:24px auto;padding:0 18px;line-height:1.8;color:#0D1526}' +
      'table{border-collapse:collapse;width:100%}th,td{border:1px solid #E1E7F1;padding:5px 7px;font-size:12px}' +
      'th{background:#EEF2F8}.figs{display:grid;grid-template-columns:1fr 1fr;gap:12px}' +
      '.figs figure{border:1px solid #E1E7F1;padding:8px;margin:0}.figs svg{width:100%;height:auto}' +
      '.mono{font-family:monospace}.meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}' +
      '.meta div{border:1px solid #E1E7F1;padding:8px}.meta b{display:block;font-size:11px;color:#5F6C84}' +
      '.lead{color:#48566F}.ar{font-family:Tahoma,sans-serif}' +
      '.sig{margin-top:20px;border-top:1px solid #E1E7F1;padding-top:10px;font-size:11px;color:#5F6C84}';
    const docLang = L('ar', 'en');
    const html = '<!DOCTYPE html><html lang="' + docLang + '" dir="' + (docLang === 'ar' ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>' +
      'WB-Pixel report</title><style>' + css + '</style></head><body>' + $('report-body').innerHTML + '</body></html>';
    download(FILE_PREFIX + '_report.html', html, 'text/html;charset=utf-8');
  });

  $('btn-shortcuts').addEventListener('click', function () {
    const keys = [
      ['1 – 6', 'التبديل بين الأوضاع الستة'],
      ['← / →', 'خفض أو رفع S بمقدار 0.001'],
      ['Shift + ← / →', 'خفض أو رفع S بمقدار 0.01'],
      ['B / E', 'فرشاة أو ممحاة'],
      ['G', 'خطوط الشبكة'],
      ['[ / ]', 'حجم الفرشاة'],
      ['Ctrl + Z', 'تراجع'],
      ['Ctrl + Y', 'إعادة'],
      ['R', 'تشغيل البروتوكول'],
      ['V', 'حزمة التحقق'],
      ['P', 'تقرير المختبر'],
      ['Esc', 'إغلاق الطبقات']
    ];
    $('shortcuts-body').innerHTML = keys.map(function (k) {
      return '<div class="kbd"><span>' + k[1] + '</span><b>' + k[0] + '</b></div>';
    }).join('');
    $('shortcuts').classList.remove('hidden');
  });
  $('btn-shortcuts-close').addEventListener('click', function () { $('shortcuts').classList.add('hidden'); });
  $('shortcuts').addEventListener('click', function (e) { if (e.target === $('shortcuts')) $('shortcuts').classList.add('hidden'); });

  $('btn-export-menu').addEventListener('click', function (e) {
    e.stopPropagation();
    const closed = $('export-menu').classList.toggle('hidden');
    $('btn-export-menu').setAttribute('aria-expanded', String(!closed));
  });
  document.addEventListener('click', function () { $('export-menu').classList.add('hidden'); });
  $('export-menu').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-export]');
    if (!b) return;
    $('export-menu').classList.add('hidden');
    doExport(b.dataset.export);
  });
  $('import-input').addEventListener('change', function () {
    const f = $('import-input').files && $('import-input').files[0];
    $('import-input').value = '';
    if (!f) return;
    const rd = new FileReader();
    rd.onload = function () {
      try { applyState(JSON.parse(String(rd.result))); } catch (err) { toast('ملف JSON غير صالح', 'err'); }
    };
    rd.readAsText(f);
  });

  const fields = ['f-operator', 'f-institution'];
  for (const id of fields) {
    $(id).addEventListener('change', function () {
      S.session[id.slice(2)] = $(id).value;
      log('جلسة', id.slice(2), $(id).value);
      persist();
    });
  }
  $('btn-session-reset').addEventListener('click', function () {
    try { localStorage.removeItem(STORE_KEY); } catch (e) { void e; }
    S.proto.rows = [];
    S.proto.sel.clear();
    S.validation = [];
    if (S.array) { scene.remove(S.array.model.group); S.array.model.dispose(); S.array = null; }
    S.image = null;
    S.imageJob++;
    $('image-canvas-2d').classList.add('hidden');
    $('image-empty').classList.remove('hidden');
    $('thumb-empty').classList.remove('hidden');
    thumbCtx.clearRect(0, 0, 264, 150);
    S.cal = { gr: 1, gg: 1, gb: 1, or: 0, og: 0, ob: 0 };
    S.emitter = { ...M.DEFAULT_EMITTER };
    S.source = null;
    S.material = null;
    S.loss = M.defaultLoss();
    S.opt = { peak: 400, black: 0.05, ambient: 50, flare: 0.005 };
    S.view.gap = 0;
    S.analysis.seed = 20260;
    audit.clear();
    syncInputs();
    buildDemo();
    setS(0.42);
    renderProtocol();
    renderValidation();
    renderImageStats();
    renderAudit();
    setMode('model');
    log('جلسة', 'جلسة جديدة', 'reset');
    toast('تم بدء جلسة جديدة', 'warn');
  });

  document.querySelectorAll('[data-chart]').forEach(function (b) {
    b.addEventListener('click', function () { exportFigure(b.dataset.chart, b.dataset.fmt); });
  });
  $('btn-all-svg').addEventListener('click', function () {
    let n = 0;
    for (const k of ['spd', 'transfer', 'cie', 'steps', 'lossY', 'lossC']) {
      if (plots[k] && plots[k].spec) {
        download(FILE_PREFIX + '_' + k + '.svg', plots[k].svgAt(720, 420), 'image/svg+xml;charset=utf-8');
        n++;
      }
    }
    toast(n ? 'تم تصدير ' + n + ' رسم متجهي' : 'افتح وضع التحليل أولاً', n ? 'ok' : 'warn');
  });

  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.closest && e.target.closest('input,select,textarea')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (e.key === 'Escape') {
      $('drawer').classList.add('hidden');
      $('report').classList.add('hidden');
      $('shortcuts').classList.add('hidden');
      $('export-menu').classList.add('hidden');
      return;
    }
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k >= '1' && k <= '6') {
      const m = MODES[Number(k) - 1];
      setMode(m === 'setup' && S.array ? 'studio' : m);
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setS(S.s + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 0.01 : 0.001));
      return;
    }
    if (k === 'r') { setMode('protocol'); runProtocol(); return; }
    if (k === 'v') { doValidate(); return; }
    if (k === 'p') { buildReport(); return; }
    if (S.mode === 'studio') {
      if (k === 'b') setEraser(false);
      else if (k === 'e') setEraser(true);
      else if (k === 'g') $('btn-grid-toggle').click();
      else if (e.key === '[') setBrushSize(S.brushSize - 1);
      else if (e.key === ']') setBrushSize(S.brushSize + 1);
    }
  });

  const ro = new ResizeObserver(function () {
    resizeAll();
    if (S.mode === 'studio') resizeBoard();
  });
  const topbarRo = new ResizeObserver(function () {
    document.documentElement.style.setProperty('--topbar-h', Math.ceil($('topbar').getBoundingClientRect().height) + 'px');
  });
  topbarRo.observe($('topbar'));
  ro.observe($('stage-3d'));
  ro.observe($('preview-canvas-wrap'));
  ro.observe($('canvas-2d-wrap'));
  ro.observe($('image-stage'));
  const chartIds = ['chart-spark', 'chart-spd', 'chart-transfer', 'chart-cie', 'chart-steps', 'chart-lossY', 'chart-lossC', 'chart-image-hist', 'chart-drawer'];
  for (const id of chartIds) {
    const el = $(id);
    if (el && el.parentElement) ro.observe(el.parentElement);
  }
  window.addEventListener('resize', function () {
    resizeAll();
    if (S.mode === 'studio') resizeBoard();
  });
}

function animate() {
  requestAnimationFrame(animate);
  timer.update();
  const dt = timer.getDelta();
  if (controls) controls.update(dt);
  if (previewControls) previewControls.update(dt);
  if (chartsDirty) {
    try { refreshCharts(); } catch (e) { chartsDirty = false; console.error(e); }
  }
  if (renderer && S.mode === 'model' && $('stage-3d').clientWidth > 4) renderer.render(scene, camera);
  if (previewRenderer && S.mode === 'studio' && $('preview-canvas-wrap').clientWidth > 4) previewRenderer.render(scene, previewCamera);
}

initScene();
buildCharts();
const restored = restore();
syncInputs();
buildDemo();
bind();
updateSetupCount();
setS(S.s);
setBrushSize(1);
$('toolbar-s-slider').style.setProperty('--thumb', css(physRgb(S.brushS)));
renderImageStats();
renderProtocol();
renderValidation();
renderMethods();
renderAudit();
setMode('model');
log('جلسة', restored ? 'استعادة جلسة محفوظة' : 'بدء جلسة', 'local');
if (revalidate) setTimeout(function () { doValidate(true); }, 400);
resizeAll();
requestAnimationFrame(animate);