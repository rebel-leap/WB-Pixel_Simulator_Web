/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

import {
  WHITE_POINTS,
  DEFAULT_EMITTER,
  deltaE2000,
  deltaE76,
  rgbFloatToLab,
  linearRgbToXyz,
  xyzToLinearRgb,
  chromaticity,
  cmf,
  statistics,
  NO_ABSORPTION,
  FULL_ABSORPTION,
  spdFromWhiteBase,
  spdToXyz,
  physicsTable,
  absorbanceAt,
  materialAbsorbanceAt,
  spdFromMaterial,
  cmfSumY,
  spectralLocus,
  planckRadiance,
  solverRoundTrip,
  resolveLoss,
  lossSummary,
  measure,
  materialTargets,
  contrastTarget,
  lossFigures,
  designError,
  defaultLoss,
  fresnelReflectance,
  filmAbsorption,
  LOSS_PRESETS,
  CELL_GLASS,
  MODEL_VERSION
} from './WB-Pixel_Metrology.js';

import { t } from './WB-Pixel_I18n.js';

export const SCHEMA = 'wb-pixel/1.0';
export const BUILD = '2026.12';
export const SITE_VERSION = '1.1';
export const REPOSITORY = 'https://github.com/rebel-leap/WB-Pixel';

export function esc(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class Audit {
  constructor(limit) {
    this.limit = limit || 600;
    this.entries = [];
  }

  log(kind, event, value) {
    const v = value === undefined ? '' : String(value);
    this.entries.unshift({ t: Date.now(), kind, event, value: v });
    if (this.entries.length > this.limit) this.entries.length = this.limit;
  }

  clear() {
    this.entries.length = 0;
  }

  filter(q) {
    if (!q) return this.entries;
    const s = q.toLowerCase();
    return this.entries.filter((e) => (e.kind + e.event + e.value).toLowerCase().indexOf(s) !== -1);
  }

  rows() {
    return this.entries.map((e) => [new Date(e.t).toISOString(), t(e.kind), t(e.event), t(e.value)]);
  }
}

function csvCell(value) {
  const s = value === null || value === undefined ? '' : String(value);
  const bad = s.indexOf(',') !== -1 || s.indexOf('"') !== -1 || s.indexOf('\n') !== -1 || s.indexOf('\r') !== -1;
  if (!bad) return s;
  return '"' + s.split('"').join('""') + '"';
}

export function toCSV(headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (let i = 0; i < rows.length; i += 1) lines.push(rows[i].map(csvCell).join(','));
  return String.fromCharCode(65279) + lines.join('\r\n');
}

export function download(filename, content, mime) {
  const type = mime || 'text/plain;charset=utf-8';
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadDataUrl(filename, dataUrl) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function bibText(value) {
  return String(value === null || value === undefined ? '' : value).replace(/[{}\\]/g, '').trim();
}

export function bibtex(session, fp, lossText) {
  const key = 'wbpixel_' + new Date().getFullYear() + (fp ? '_' + fp : '');
  const author = bibText(session.operator);
  const inst = bibText(session.institution);
  const proto = bibText(session.protocol) || 'no measurement protocol run';
  return [
    '@misc{' + key + ',',
    '  title        = {WB-Pixel: A Subtractive White-Base Display Primitive},',
    '  author       = {' + author + '},',
    '  year         = {' + new Date().getFullYear() + '},'
  ].concat(inst ? ['  institution  = {' + inst + '},'] : []).concat([
    '  note        = {Protocol: ' + proto + '. Schema ' + SCHEMA + '. Model ' + MODEL_VERSION + (fp ? ', fingerprint ' + fp : '') + '. ' + (lossText ? lossText + '. ' : '') + '801-level quantisation. Spectral model I_out(lambda) = I_in(lambda) * [1 - A(lambda,S)] with CIE 1931 2-degree colour-matching functions. CIEDE2000 validated against Sharma et al. (2005).},',
    '  howpublished = {WB-Pixel Research Console, version ' + SITE_VERSION + ', build ' + BUILD + '},',
    '  url          = {' + REPOSITORY + '},',
    '  license      = {MIT}',
    '}'
  ]).join('\n');
}

function near(a, b, tol) {
  return Math.abs(a - b) <= tol;
}

export function runValidation(api) {
  const sToRgbFloat = api.sToRgbFloat;
  const sToRgb255 = api.sToRgb255;
  const rgbToS = api.rgbToS;
  const SPECTRUM_STOPS = api.SPECTRUM_STOPS;
  const GRID_STEPS = api.GRID_STEPS;
  const createWBModel = api.createWBModel;
  const out = [];

  function add(id, group, name, pass, detail) {
    out.push({ id, group, name, pass: !!pass, detail });
  }

  const w = sToRgb255(0);
  add('C01', 'المحوّل', 'نقطة البداية S=0 تعطي أبيضاً نقياً',
    w.r === 255 && w.g === 255 && w.b === 255,
    'RGB(' + w.r + ', ' + w.g + ', ' + w.b + ')');

  const k = sToRgb255(1);
  add('C02', 'المحوّل', 'نقطة النهاية S=1 تعطي أسوداً مطلقاً',
    k.r === 0 && k.g === 0 && k.b === 0,
    'RGB(' + k.r + ', ' + k.g + ', ' + k.b + ')');

  add('C03', 'المحوّل', 'عدد نقاط الطيف 11 ويغطي المدى كاملاً',
    SPECTRUM_STOPS.length === 11 && SPECTRUM_STOPS[0].s === 0 && SPECTRUM_STOPS[10].s === 1,
    'n=' + SPECTRUM_STOPS.length + ' s0=' + SPECTRUM_STOPS[0].s + ' s10=' + SPECTRUM_STOPS[10].s);

  const anchors = [[0, 255, 255, 255], [0.3, 255, 0, 0], [0.5, 0, 0, 255], [1, 0, 0, 0]];
  let anchorsOk = true;
  for (let i = 0; i < anchors.length; i += 1) {
    const a = anchors[i];
    const c = sToRgb255(a[0]);
    if (c.r !== a[1] || c.g !== a[2] || c.b !== a[3]) anchorsOk = false;
  }
  let maxJump = 0;
  let prev = sToRgbFloat(0);
  for (let i = 1; i <= GRID_STEPS; i += 1) {
    const c = sToRgbFloat(i / GRID_STEPS);
    maxJump = Math.max(maxJump, Math.abs(c.r - prev.r), Math.abs(c.g - prev.g), Math.abs(c.b - prev.b));
    prev = c;
  }
  add('C04', 'المحوّل', 'النقاط المرجعية للورقة (0 أبيض، 0.3 أحمر، 0.5 أزرق، 1 أسود) والتدرج مستمر',
    anchorsOk && maxJump < 0.02,
    (anchorsOk ? 'anchors ok' : 'anchors mismatch') + ' · max step = ' + maxJump.toExponential(2));

  let idem = 0;
  const uniq = new Set();
  for (let i = 0; i <= GRID_STEPS; i += 1) {
    const s = i / GRID_STEPS;
    const c = sToRgb255(s);
    uniq.add((c.r << 16) | (c.g << 8) | c.b);
    if (Math.abs(rgbToS(c.r, c.g, c.b) - s) > 1.5 / GRID_STEPS) idem += 1;
  }
  add('C05', 'المحوّل', 'البحث العكسي ثابت على كل مستويات الشبكة',
    idem === 0, (GRID_STEPS + 1 - idem) + '/' + (GRID_STEPS + 1) + ' matched');

  const floatKeys = new Set();
  for (let i = 0; i <= GRID_STEPS; i += 1) {
    const f = sToRgbFloat(i / GRID_STEPS);
    floatKeys.add(f.r.toFixed(9) + ',' + f.g.toFixed(9) + ',' + f.b.toFixed(9));
  }
  add('C06', 'المحوّل', 'كل مستوى من 801 مستوى S يعطي لوناً مستمراً مميزاً',
    floatKeys.size === GRID_STEPS + 1, floatKeys.size + ' distinct · 8-bit preview ' + uniq.size);

  let agree = 0;
  for (let i = 0; i <= 200; i += 1) {
    const s = i / 200;
    const f = sToRgbFloat(s);
    const q = sToRgb255(s);
    if (Math.abs(f.r * 255 - q.r) <= 0.5 && Math.abs(f.g * 255 - q.g) <= 0.5 && Math.abs(f.b * 255 - q.b) <= 0.5) agree += 1;
  }
  add('C07', 'المحوّل', 'تطابق sToRgbFloat مع sToRgb255 ضمن نصف وحدة',
    agree === 201, agree + '/201');

  const cl = sToRgb255(5);
  const cn = sToRgb255(-3);
  const cNaN = sToRgbFloat(NaN);
  add('C08', 'المحوّل', 'قص المدخلات خارج المدى وأمان NaN',
    cl.r === 0 && cn.r === 255 && Number.isFinite(cNaN.r),
    'S=5 → ' + cl.r + ',' + cl.g + ',' + cl.b + ' | S=-3 → ' + cn.r + ',' + cn.g + ',' + cn.b);

  let rt = 0;
  for (let i = 0; i < 64; i += 1) {
    const c = { r: (i % 4) / 3, g: ((i >> 2) % 4) / 3, b: ((i >> 4) % 4) / 3 };
    const back = xyzToLinearRgb(linearRgbToXyz(c));
    rt = Math.max(rt, Math.abs(back.r - c.r), Math.abs(back.g - c.g), Math.abs(back.b - c.b));
  }
  add('M01', 'القياس', 'ذهاب وعودة sRGB إلى XYZ ضمن 1e-6',
    rt < 1e-6, 'max err = ' + rt.toExponential(2));

  const labW = rgbFloatToLab({ r: 1, g: 1, b: 1 }, WHITE_POINTS.D65);
  add('M02', 'القياس', 'الأبيض D65 يعطي L*=100 و a*=b*=0',
    near(labW.L, 100, 1e-6) && near(labW.a, 0, 1e-6) && near(labW.b, 0, 1e-6),
    'L*=' + labW.L.toFixed(6) + ' a*=' + labW.a.toFixed(8) + ' b*=' + labW.b.toFixed(8));

  const p1 = { L: 50, a: 2.6772, b: -79.7751 };
  const p2 = { L: 50, a: 0, b: -82.7485 };
  const d12 = deltaE2000(p1, p2);
  const d21 = deltaE2000(p2, p1);
  add('M03', 'القياس', 'CIEDE2000 يطابق زوج Sharma المرجعي 2.0425',
    near(d12, 2.0425, 5e-4), 'dE00 = ' + d12.toFixed(6));

  add('M04', 'القياس', 'CIEDE2000 متماثل وصفر عند التطابق',
    near(d12, d21, 1e-9) && deltaE2000(p1, p1) === 0,
    'asymmetry = ' + Math.abs(d12 - d21).toExponential(2));

  add('M05', 'القياس', 'CIE76 يحسب المسافة الإقليدية الصحيحة',
    near(deltaE76({ L: 50, a: 0, b: 0 }, { L: 60, a: 0, b: 0 }), 10, 1e-9),
    'dEab = 10.000000');

  const xyW = chromaticity(linearRgbToXyz({ r: 1, g: 1, b: 1 }));
  add('M06', 'القياس', 'إحداثيات الأبيض ضمن 0.001 من D65',
    near(xyW.x, 0.3127, 1e-3) && near(xyW.y, 0.329, 1e-3),
    'x=' + xyW.x.toFixed(5) + ' y=' + xyW.y.toFixed(5));

  let peakNm = 0;
  let peakV = -1;
  for (let nm = 380; nm <= 780; nm += 1) {
    const v = cmf(nm).y;
    if (v > peakV) {
      peakV = v;
      peakNm = nm;
    }
  }
  add('M07', 'القياس', 'ذروة دالة المطابقة قرب 550 إلى 580 nm',
    peakNm >= 550 && peakNm <= 580, 'peak = ' + peakNm + ' nm');

  const sumY = cmfSumY();
  add('R01', 'المرجعية', 'مجموع ȳ في جداول CIE 1931 يطابق القيمة المرجعية',
    near(sumY, 106.857, 0.05), 'Σȳ·Δλ = ' + sumY.toFixed(4) + ' (CIE 106.857)');

  const loc = spectralLocus(380, 780, 10);
  const l520 = loc.find((p) => p.nm === 520);
  const l700 = loc.find((p) => p.nm === 700);
  add('R02', 'المرجعية', 'الموضع الطيفي عند 520 و 700 nm يطابق CIE',
    near(l520.x, 0.0743, 5e-4) && near(l520.y, 0.8338, 5e-4) && near(l700.x, 0.7347, 5e-4) && near(l700.y, 0.2653, 5e-4),
    '520: ' + l520.x.toFixed(4) + ', ' + l520.y.toFixed(4) + ' · 700: ' + l700.x.toFixed(4) + ', ' + l700.y.toFixed(4));

  let AX = 0;
  let AY = 0;
  let AZ = 0;
  for (let nm = 380; nm <= 780; nm += 1) {
    const p = planckRadiance(nm, 2856);
    const c = cmf(nm);
    AX += p * c.x;
    AY += p * c.y;
    AZ += p * c.z;
  }
  const ax = AX / (AX + AY + AZ);
  const ay = AY / (AX + AY + AZ);
  add('R03', 'المرجعية', 'الإضاءة القياسية A من قانون بلانك تعطي xy المرجعي',
    near(ax, 0.44757, 5e-4) && near(ay, 0.40745, 5e-4), 'x=' + ax.toFixed(5) + ' y=' + ay.toFixed(5) + ' (CIE 0.44757, 0.40745)');

  const rtSolver = solverRoundTrip(DEFAULT_EMITTER, 81, 24, 20260);
  add('R04', 'الحل', 'الحل الفيزيائي يستعيد ألواناً قابلة للتحقيق بدقة',
    rtSolver < 0.05, '24 random targets · max ΔE₀₀ = ' + rtSolver.toFixed(4));

  const st = statistics([1, 2, 3, 4, 5]);
  add('S01', 'الإحصاء', 'المتوسط والانحراف المعياري صحيحان',
    near(st.mean, 3, 1e-9) && near(st.sd, Math.SQRT2, 1e-9),
    'mean=' + st.mean + ' sd=' + st.sd.toFixed(6));

  let meshOk = true;
  let meshDetail = '';
  try {
    const m = createWBModel(4, 3, true);
    meshOk = m.whiteMeshes.length === 12 && m.blackMeshes.length === 12 &&
      m.resultMeshes.length === 12 && m.GRID_WIDTH === 4 && m.GRID_HEIGHT === 3;
    meshDetail = 'white=' + m.whiteMeshes.length + ' black=' + m.blackMeshes.length + ' preview=' + m.resultMeshes.length;
    m.dispose();
    m.dispose();
  } catch (e) {
    meshOk = false;
    meshDetail = String(e && e.message);
  }
  add('G01', 'المجسم', 'عدد صفائح المجسّم صحيح (بياض وتحكم ومعاينة) وتحرير الموارد آمن التكرار', meshOk, meshDetail);

  const lossCtx = function (mode, values) {
    return {
      white: 'D65', eotf: 'srgb', opt: { peak: 400, black: 0, ambient: 0, flare: 0 }, cal: null, emitter: { ...DEFAULT_EMITTER }, de: '2000', spdSamples: 81,
      source: null, material: null, loss: values ? { on: true, mode, ...values } : null
    };
  };
  const noLoss = { aperture: 100, open: 100, closed: 0, surface: 0, electrode: 0, glass: 0, scatter: 0, outcoupling: 0, mirror: 0 };
  const idealTable = physicsTable(lossCtx('transmissive', null));
  const zeroTable = physicsTable(lossCtx('transmissive', noLoss));
  let zeroDiff = 0;
  for (let i = 0; i < idealTable.N; i += 1) {
    zeroDiff = Math.max(zeroDiff, Math.abs(idealTable.Y[i] - zeroTable.Y[i]), Math.abs(idealTable.de[i] - zeroTable.de[i]));
  }
  add('L01', 'الفقد البصري', 'فقد صفر يعيد نتائج النموذج المثالي نفسها لكل المستويات', zeroDiff < 1e-9, 'max diff = ' + zeroDiff.toExponential(2));

  const tr = lossSummary(lossCtx('transmissive', LOSS_PRESETS.transmissive.typical));
  const rf = lossSummary(lossCtx('reflective', LOSS_PRESETS.reflective.typical));
  add('L02', 'الفقد البصري', 'أبيض النسخة المضاءة من الخلف يطابق حساباً منفصلاً (34.53%)', near(tr.white, 0.3452868, 1e-6), 'Y = ' + (tr.white * 100).toFixed(3) + '%');
  add('L03', 'الفقد البصري', 'أبيض النسخة العاكسة يطابق حساباً منفصلاً (30.82%)', near(rf.white, 0.3081511, 1e-6), 'Y = ' + (rf.white * 100).toFixed(3) + '%');
  add('L04', 'الفقد البصري', 'التباين تحدده الطبقة وحدها، والعاكس يساوي مربع المرور الواحد',
    near(tr.contrast, 65.6 / 17.4, 1e-6) && near(rf.contrast, Math.pow(65.6 / 17.4, 2), 1e-6), tr.contrast.toFixed(3) + ':1 · ' + rf.contrast.toFixed(3) + ':1');

  let lossOk = true;
  ['transmissive', 'reflective'].forEach(function (mode) {
    const typical = LOSS_PRESETS[mode].typical;
    const ref = resolveLoss(lossCtx(mode, typical)).white;
    ['surface', 'electrode', 'glass', 'scatter', 'mirror', 'outcoupling'].forEach(function (k) {
      if (resolveLoss(lossCtx(mode, { ...typical, [k]: typical[k] + 5 })).white > ref + 1e-12) lossOk = false;
    });
    const sum = mode === 'transmissive' ? tr : rf;
    for (let i = 0; i < sum.table.N; i += 1) if (!(sum.table.Y[i] >= 0 && sum.table.Y[i] <= sum.white + 1e-9 && sum.white <= 1)) lossOk = false;
  });
  add('L05', 'الفقد البصري', 'زيادة أي فقد لا تزيد الضوء، ولا يتجاوز أي لون الأبيض', lossOk, '2 modes · 801 levels');

  const r15 = fresnelReflectance(1, 1.5);
  const ag = fresnelReflectance(1, 0.06, 3.586);
  const ito = filmAbsorption(0.00861, 110, 550);
  add('L06', 'الفقد البصري', 'فرينل وبير-لامبرت: زجاج 4%، فضة 98.3%، ITO بسماكة 110 نانومتر 2.1%',
    near(r15, 0.04, 1e-12) && near(ag, 0.983, 5e-4) && near(ito, 0.0214, 1e-4), (r15 * 100).toFixed(2) + '% · ' + (ag * 100).toFixed(1) + '% · ' + (ito * 100).toFixed(2) + '%');

  add('L07', 'الفقد البصري', 'انعكاس زجاج الخلية المقيسة لا يُحسب مرتين',
    near(resolveLoss(lossCtx('transmissive', { ...noLoss, open: 65.6, surface: 4 })).white, 0.656, 1e-9) && near(CELL_GLASS, 0.9216, 1e-12) && defaultLoss().on === false,
    'cell 65.6% → ' + (resolveLoss(lossCtx('transmissive', { ...noLoss, open: 65.6, surface: 4 })).white * 100).toFixed(2) + '%');

  let pathDiff = 0;
  let labDiff = 0;
  ['transmissive', 'reflective'].forEach(function (mode) {
    const c = { ...lossCtx(mode, LOSS_PRESETS[mode].typical), cal: { gr: 1, gg: 1, gb: 1, or: 0, og: 0, ob: 0 } };
    const table = (mode === 'transmissive' ? tr : rf).table;
    for (let i = 0; i <= GRID_STEPS; i += 40) {
      const s = i / GRID_STEPS;
      const m = measure(s, sToRgbFloat(s), c);
      pathDiff = Math.max(pathDiff, Math.abs(m.xyz.Y - table.Y[i]));
      labDiff = Math.max(labDiff, Math.abs(m.lab.L - table.labs[i].L), Math.abs(m.lab.a - table.labs[i].a), Math.abs(m.lab.b - table.labs[i].b));
    }
  });
  add('L08', 'الفقد البصري', 'بطاقات القياس وجدول الفقد يعطيان الأرقام نفسها', pathDiff < 1e-9 && labDiff < 0.02, 'Y diff = ' + pathDiff.toExponential(2) + ' · Lab diff = ' + labDiff.toFixed(4));

  const wish = { contrast: 20, de: 3, white: 44 };
  const typicalCtx = lossCtx('transmissive', LOSS_PRESETS.transmissive.typical);
  const need = materialTargets(typicalCtx, wish);
  const with20 = lossFigures(typicalCtx, { closed: need.contrast.closed }).contrast;
  const withOpen = lossFigures(typicalCtx, { open: need.white.open }).white * 100;
  const deAt = (closed) => designError(typicalCtx.emitter, { ...typicalCtx, loss: { ...typicalCtx.loss, closed } }, 81).mean;
  add('L09', 'الفقد البصري', 'مواصفة المادة المحسوبة تحقق الأهداف فعلاً عند إعادة إدخالها',
    near(with20, 20, 1e-6) && near(withOpen, 44, 1e-6) && deAt(need.de.closed) <= 3 && deAt(need.de.closed + 0.1) > 3,
    '20:1 → ' + need.contrast.closed.toFixed(2) + '% · ΔE₀₀ 3 → ' + need.de.closed.toFixed(2) + '%');

  const reflCtx = lossCtx('reflective', LOSS_PRESETS.reflective.typical);
  const plain = lossFigures(reflCtx, { surface: 4 });
  const coated = lossFigures(reflCtx, { surface: 0.65 });
  const capped = contrastTarget(resolveLoss(reflCtx), wish.contrast);
  add('L10', 'الفقد البصري', 'انعكاس السطح يحدّ التباين العاكس، والطلاء يرفع الحد',
    near(plain.contrastRoom, (0.3081511 + 0.04) / (0.0216793 + 0.04), 1e-3) && coated.contrastRoom > 1.9 * plain.contrastRoom &&
    capped.possible === false && near(capped.best, (0.3081511 + 0.04) / 0.04, 1e-3),
    plain.contrastRoom.toFixed(2) + ' → ' + coated.contrastRoom.toFixed(2) + ' · max ' + capped.best.toFixed(2));

  return out;
}

export function runSpectralValidation(context) {
  const out = [];
  const bands = context.emitter || DEFAULT_EMITTER;
  const source = context.source || null;
  const material = context.material || null;
  const table = physicsTable({ ...context, cal: null, loss: null });
  const absorbAt = function (i) {
    const P = table.params;
    return { red: P[i * 4], green: P[i * 4 + 1], blue: P[i * 4 + 2], neutral: P[i * 4 + 3] };
  };
  const spdAt = function (i) {
    return material
      ? spdFromMaterial(i / (table.N - 1), material, 81, source)
      : spdFromWhiteBase(absorbAt(i), bands, 81, source);
  };
  const aAt = function (nm, i) {
    return material ? materialAbsorbanceAt(nm, i / (table.N - 1), material) : absorbanceAt(nm, absorbAt(i), bands);
  };
  const last = table.N - 1;
  const white = spdAt(0);
  const black = spdAt(last);
  let whiteIdentity = true;
  let blackZero = true;
  let whiteMax = 0;
  let blackMax = 0;
  for (let i = 0; i < white.length; i += 1) {
    whiteMax = Math.max(whiteMax, Math.abs(white[i].v - white[i].w));
    blackMax = Math.max(blackMax, black[i].v);
  }
  if (whiteMax > 1e-3) whiteIdentity = false;
  if (blackMax > 1e-3) blackZero = false;
  out.push({ id: 'P01', name: 'S=0 ⇒ I_out = I_in (لا امتصاص عند S=0)', pass: whiteIdentity, detail: 'max |I_out − I_in| = ' + whiteMax.toExponential(2) });
  out.push({ id: 'P02', name: 'S=1 ⇒ I_out = 0 (إغلاق تام)', pass: blackZero, detail: 'max I_out = ' + blackMax.toExponential(2) });

  let bounded = true;
  let subtractive = true;
  let worst = 0;
  for (let i = 0; i < table.N; i += 10) {
    for (let nm = 380; nm <= 780; nm += 5) {
      const A = aAt(nm, i);
      if (!(A >= 0 && A <= 1)) bounded = false;
    }
    const spd = spdAt(i);
    for (let j = 0; j < spd.length; j += 1) {
      const excess = spd[j].v - spd[j].w;
      if (excess > 1e-12) {
        subtractive = false;
        worst = Math.max(worst, excess);
      }
    }
  }
  out.push({ id: 'P03', name: '0 ≤ A(λ,S) ≤ 1 لكل λ ولكل S', pass: bounded, detail: '81 S × 81 λ' });
  const wXyz = spdToXyz(spdFromWhiteBase(NO_ABSORPTION, bands, 81, source));
  const xy = chromaticity(wXyz);
  if (source) {
    out.push({ id: 'P04', name: 'المصدر الأبيض المقاس مُطبَّع (Y = 1)', pass: Math.abs(wXyz.Y - 1) < 1e-6,
      detail: 'Y=' + wXyz.Y.toFixed(6) + ' · x=' + xy.x.toFixed(4) + ' y=' + xy.y.toFixed(4) });
  } else {
    const ok = Math.abs(xy.x - 0.3127) < 0.001 && Math.abs(xy.y - 0.329) < 0.001;
    out.push({ id: 'P04', name: 'الأبيض الداخل I_in معاير على D65', pass: ok, detail: 'x=' + xy.x.toFixed(4) + ' y=' + xy.y.toFixed(4) });
  }
  const dark = spdToXyz(spdFromWhiteBase(FULL_ABSORPTION, bands, 81, source)).Y;
  out.push({ id: 'P05', name: 'الطرح لا يضيف ضوءاً: I_out(λ) ≤ I_in(λ) لكل λ ولكل S', pass: subtractive && dark === 0,
    detail: subtractive ? '81 S × 81 λ' : 'max excess = ' + worst.toExponential(2) });
  return out;
}

function row(k, v) {
  return '<tr><th>' + esc(k) + '</th><td>' + esc(v) + '</td></tr>';
}

function rowHtml(k, html) {
  return '<tr><th>' + esc(k) + '</th><td>' + html + '</td></tr>';
}

export function reportHTML(p) {
  const s = p.session;
  const inst = p.instrument;
  const cal = p.calibration;
  const em = p.emitter;
  const m = p.measurement;
  const H = [];

  H.push('<h2>تقرير قياس WB-Pixel</h2>');
  H.push('<p class="lead">محاكٍ لمفهوم العرض بالطرح اللوني من القاعدة البيضاء، وكل القيم محسوبة لجهاز افتراضي. مخطط ' + SCHEMA + ' · بناء ' + BUILD + '</p>');
  H.push('<p>' + esc(p.versionText) + '</p>');

  H.push('<div class="meta">');
  H.push('<div><b>الباحث</b><span>' + esc(s.operator || '—') + '</span></div>');
  H.push('<div><b>الجهة</b><span>' + esc(s.institution || '—') + '</span></div>');
  H.push('<div><b>البروتوكول</b><span>' + esc(s.protocol || '—') + '</span></div>');
  H.push('<div><b>التاريخ</b><span class="mono">' + esc(p.date) + '</span></div>');
  H.push('</div>');

  H.push('<h3>1 · النموذج الرياضي</h3>');
  H.push('<p class="mono" style="font-size:13px;padding:8px 10px;background:#EEF2F8;border-radius:6px">I_out(λ) = I_in(λ) × [1 − A(λ, S)]</p>');
  H.push('<p>طبقة البياض الشامل تُنمذَج بطيف ناعم معاير لونياً على D65 (LED أبيض 6500K كما في الورقة البيضاء). منحنى امتصاص طبقة التحكم السوداء الواحدة مكوّن من ثلاثة نطاقات غاوسية (أحمر، أخضر، أزرق) وتعتيم عام، وكل منها بين 0 و 1. لكل قيمة S يُحل امتصاص النطاقات بطريقة Levenberg–Marquardt لتقليل ΔE بين الضوء الخارج ولون الورقة المستهدف، ثم يُحسب اللون المعروض من I_out(λ) بدوال المطابقة CIE 1931. الحل يعطي عبوراً كاملاً عند S=0 وإغلاقاً تاماً عند S=1.</p>');

  if (p.lossNote) H.push('<p><b>' + esc(p.lossNote) + '</b></p>');

  H.push('<h3>2 · معاملات الجهاز</h3>');
  H.push('<table><tbody>');
  H.push(row('نقطة البيضاء', inst.white));
  H.push(row('دالة النقل', inst.eotf));
  H.push(row('ذروة الإضاءة', inst.peak + ' cd/m²'));
  H.push(row('مستوى الأسود', inst.black + ' cd/m²'));
  H.push(row('الإضاءة المحيطة', inst.ambient + ' lx'));
  H.push(row('معامل الانعكاس', inst.flare));
  H.push(row('انحراف المادة: كسب R/G/B', cal.gr + ' / ' + cal.gg + ' / ' + cal.gb));
  H.push(row('انحراف المادة: إزاحة R/G/B', cal.or + ' / ' + cal.og + ' / ' + cal.ob));
  H.push(row('ذروات الامتصاص nm', em.rPeak + ' / ' + em.gPeak + ' / ' + em.bPeak));
  H.push(row('عروض الامتصاص nm', em.rFwhm + ' / ' + em.gFwhm + ' / ' + em.bFwhm));
  H.push(row('حدّ القبول', 'ΔE ≤ ' + p.analysis.tol));
  H.push(row('دقّة الطيف', p.analysis.spd + ' عيّنة'));
  if (p.model) {
    H.push(row('مصدر الأبيض', p.model.source || 'نموذج غاوسي معاير على D65'));
    H.push(row('مصدر المادة', p.model.material || 'نطاقات غاوسية محلولة لكل S'));
    H.push(row('نسخة النموذج', MODEL_VERSION));
    H.push(row('الفقد البصري', p.model.loss));
    H.push(rowHtml('بصمة المعاملات', '<span class="mono">' + esc(p.model.fingerprint) + '</span>'));
  }
  H.push('</tbody></table>');

  H.push('<h3>3 · العيّنة الحالية</h3>');
  H.push('<table><tbody>');
  H.push(row('S', m.s.toFixed(6)));
  H.push(row('لون الضوء الخارج (sRGB)', m.rgb.r + ', ' + m.rgb.g + ', ' + m.rgb.b + (m.display && m.display.outOfGamut ? ' · خارج sRGB' : '')));
  H.push(row('لون الورقة المستهدف (sRGB)', m.targetRgb.r + ', ' + m.targetRgb.g + ', ' + m.targetRgb.b));
  H.push(row('ما تمتصه الطبقة السوداء: أحمر / أخضر / أزرق / عام', m.absorb
    ? m.absorb.red.toFixed(4) + ' / ' + m.absorb.green.toFixed(4) + ' / ' + m.absorb.blue.toFixed(4) + ' / ' + m.absorb.neutral.toFixed(4)
    : (p.model && p.model.material ? p.model.material : '—')));
  H.push(row('CIE L*a*b*', m.lab.L.toFixed(3) + ', ' + m.lab.a.toFixed(3) + ', ' + m.lab.b.toFixed(3)));
  H.push(row('CIE xy', m.xy.x.toFixed(5) + ', ' + m.xy.y.toFixed(5)));
  H.push(row('الإضاءة الخارجة', m.nits.toFixed(3) + ' cd/m²'));
  H.push(row('النفاذية الاسمية T = 1 − S', m.transmittance.toFixed(4)));
  H.push(row('النفاذية الضوئية Y', m.luminousTransmittance.toFixed(4)));
  H.push(row('متوسط النفاذية الطيفية', m.meanTransmittance.toFixed(4)));
  H.push(row('الكثافة البصرية −log₁₀Y', m.od.toFixed(4)));
  H.push(row('البعد عن لون الورقة ΔE', m.de.toFixed(4)));
  H.push('</tbody></table>');

  H.push('<h3>4 · الرسوم</h3>');
  H.push('<div class="figs">');
  for (let i = 0; i < p.figures.length; i += 1) {
    H.push('<figure><figcaption>' + esc(p.figures[i].title) + '</figcaption>' + p.figures[i].svg + '</figure>');
  }
  H.push('</div>');

  H.push('<h3>5 · ملخّص البروتوكول الدفعي</h3>');
  if (p.protocolStats) {
    const q = p.protocolStats;
    H.push('<table><thead><tr><th>n</th><th>mean ΔE</th><th>SD</th><th>p95</th><th>max</th><th>within</th></tr></thead><tbody>');
    H.push('<tr><td>' + q.n + '</td><td>' + q.mean.toFixed(4) + '</td><td>' + q.sd.toFixed(4) + '</td><td>' + q.p95.toFixed(4) + '</td><td>' + q.max.toFixed(4) + '</td><td>' + q.within + '%</td></tr>');
    H.push('</tbody></table>');
  } else {
    H.push('<p>لا توجد نتائج بروتوكول دفعي في هذه الجلسة.</p>');
  }

  H.push('<h3>6 · حزمة التحقق</h3>');
  if (p.validation && p.validation.length) {
    H.push('<table><thead><tr><th>ID</th><th>الاختبار</th><th>النتيجة</th><th>القياس</th></tr></thead><tbody>');
    for (let i = 0; i < p.validation.length; i += 1) {
      const t = p.validation[i];
      H.push('<tr><td>' + esc(t.id) + '</td><td class="ar">' + esc(t.name) + '</td><td>' + (t.pass ? 'PASS' : 'FAIL') + '</td><td>' + esc(t.detail) + '</td></tr>');
    }
    H.push('</tbody></table>');
  } else {
    H.push('<p>لم تُشغَّل حزمة التحقق في هذه الجلسة.</p>');
  }

  H.push('<h3>7 · ملاحظات المنهج والمراجع</h3>');
  H.push('<p>تُكمَّم S إلى 801 مستوى بخطوة 1/800. تُحسب الإحداثيات اللونية عبر مصفوفات sRGB ↔ XYZ بدقة عشرة منازل ثم CIE L*a*b* تحت نقطة البيضاء المختارة. الفرق اللوني بـ CIEDE2000 أو CIE76. الإضاءة المقاسة L = L_black + (L_peak − L_black)·Y + R·E/π. دوال المطابقة اللونية من قيم CIE 1931 2° بخطوة 10 nm مع استيفاء خطي. المعادلة الطيفية I_out(λ) = I_in(λ) × [1 − A(λ,S)] مع أساس أبيض مُعايَر على D65.</p>');
  H.push('<ul><li>CIE 15:2018 Colorimetry, 4th Edition.</li><li>ISO/CIE 11664-1:2019 Colorimetry — Part 1: CIE standard colorimetric observers (CIE 1931 2°).</li><li>Sharma, Wu, Dalal (2005) The CIEDE2000 color-difference formula.</li><li>IEC 61966-2-1:1999 sRGB colour space.</li><li>ITU-R BT.1886 Reference EOTF.</li><li>McCamy (1992) Correlated color temperature.</li><li>Kim et al. (2002) Planckian locus cubic spline approximation.</li></ul>');
  H.push('<p>هذا النموذج توصيفي لجهاز افتراضي قابل للمعايرة، ولا يمثل شهادة مطابقة لأي معيار عرض طبي أو صناعي.</p>');

  H.push('<div class="sig">© 2026 Mohammed Haider Abduljabbar · MIT License · ' + REPOSITORY + ' · أُنتج هذا التقرير محلياً داخل المتصفح دون إرسال أي بيانات إلى خادم.</div>');

  return H.join('');
}