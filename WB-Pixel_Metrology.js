/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

import { sToRgbFloat, GRID_STEPS } from './WB-Pixel_Converter.js';

const RAD = Math.PI / 180;
const EPS = 216 / 24389;
const KAPPA = 24389 / 27;
const POW25_7 = 6103515625;

const SRGB_TO_XYZ = [
  [0.4123907993, 0.3575843394, 0.1804807884],
  [0.2126390059, 0.7151686788, 0.0721923154],
  [0.0193308187, 0.1191947798, 0.9505321522]
];

const XYZ_TO_SRGB = [
  [3.2409699419, -1.5373831776, -0.4986107603],
  [-0.9692436363, 1.8759675015, 0.0415550574],
  [0.0556300797, -0.2039769589, 1.0569715142]
];

const D65_X = SRGB_TO_XYZ[0][0] + SRGB_TO_XYZ[0][1] + SRGB_TO_XYZ[0][2];
const D65_Y = SRGB_TO_XYZ[1][0] + SRGB_TO_XYZ[1][1] + SRGB_TO_XYZ[1][2];
const D65_Z = SRGB_TO_XYZ[2][0] + SRGB_TO_XYZ[2][1] + SRGB_TO_XYZ[2][2];

function whiteFromChromaticity(x, y, label) {
  return { X: x / y, Y: 1, Z: (1 - x - y) / y, x, y, label };
}

export const WHITE_POINTS = Object.freeze({
  D65: Object.freeze({ X: D65_X, Y: D65_Y, Z: D65_Z, x: 0.3127, y: 0.329, label: 'D65 · 6504K' }),
  D50: Object.freeze(whiteFromChromaticity(0.3457, 0.3585, 'D50 · 5003K')),
  D93: Object.freeze(whiteFromChromaticity(0.2831, 0.2971, 'D93 · 9305K')),
  C: Object.freeze(whiteFromChromaticity(0.3101, 0.3162, 'C · 6774K')),
  A: Object.freeze(whiteFromChromaticity(0.4476, 0.4074, 'A · 2856K'))
});

export const DEFAULT_EMITTER = Object.freeze({
  rPeak: 645, rFwhm: 110,
  gPeak: 534, gFwhm: 95,
  bPeak: 446, bFwhm: 79
});

export const SPECTRUM_LO = 380;
export const SPECTRUM_HI = 780;

function clamp01(v) {
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}

export function srgbToLinear(c) {
  if (c <= 0.04045) return c / 12.92;
  return Math.pow((c + 0.055) / 1.055, 2.4);
}

export function linearToSrgb(c) {
  if (c <= 0.0031308) return c * 12.92;
  return 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export function linearRgbToXyz(c) {
  return {
    X: SRGB_TO_XYZ[0][0] * c.r + SRGB_TO_XYZ[0][1] * c.g + SRGB_TO_XYZ[0][2] * c.b,
    Y: SRGB_TO_XYZ[1][0] * c.r + SRGB_TO_XYZ[1][1] * c.g + SRGB_TO_XYZ[1][2] * c.b,
    Z: SRGB_TO_XYZ[2][0] * c.r + SRGB_TO_XYZ[2][1] * c.g + SRGB_TO_XYZ[2][2] * c.b
  };
}

export function xyzToLinearRgb(X) {
  return {
    r: XYZ_TO_SRGB[0][0] * X.X + XYZ_TO_SRGB[0][1] * X.Y + XYZ_TO_SRGB[0][2] * X.Z,
    g: XYZ_TO_SRGB[1][0] * X.X + XYZ_TO_SRGB[1][1] * X.Y + XYZ_TO_SRGB[1][2] * X.Z,
    b: XYZ_TO_SRGB[2][0] * X.X + XYZ_TO_SRGB[2][1] * X.Y + XYZ_TO_SRGB[2][2] * X.Z
  };
}

export function xyzToLab(X, wp) {
  function f(t) {
    return t > EPS ? Math.cbrt(t) : (KAPPA * t + 16) / 116;
  }
  const fx = f(X.X / wp.X);
  const fy = f(X.Y / wp.Y);
  const fz = f(X.Z / wp.Z);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

export function rgbFloatToLab(c, wp) {
  return xyzToLab(linearRgbToXyz({
    r: srgbToLinear(c.r),
    g: srgbToLinear(c.g),
    b: srgbToLinear(c.b)
  }), wp);
}

export function deltaE76(l1, l2) {
  const dL = l2.L - l1.L;
  const da = l2.a - l1.a;
  const db = l2.b - l1.b;
  return Math.sqrt(dL * dL + da * da + db * db);
}

function hueDegrees(a, b) {
  if (a === 0 && b === 0) return 0;
  let h = Math.atan2(b, a) / RAD;
  if (h < 0) h += 360;
  return h;
}

export function deltaE2000(lab1, lab2, kL, kC, kH) {
  const wL = kL === undefined ? 1 : kL;
  const wC = kC === undefined ? 1 : kC;
  const wH = kH === undefined ? 1 : kH;

  const C1 = Math.hypot(lab1.a, lab1.b);
  const C2 = Math.hypot(lab2.a, lab2.b);
  const meanC = (C1 + C2) / 2;
  const meanC7 = Math.pow(meanC, 7);
  const G = 0.5 * (1 - Math.sqrt(meanC7 / (meanC7 + POW25_7)));

  const a1p = (1 + G) * lab1.a;
  const a2p = (1 + G) * lab2.a;
  const C1p = Math.hypot(a1p, lab1.b);
  const C2p = Math.hypot(a2p, lab2.b);
  const h1p = hueDegrees(a1p, lab1.b);
  const h2p = hueDegrees(a2p, lab2.b);

  const dLp = lab2.L - lab1.L;
  const dCp = C2p - C1p;

  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp * RAD) / 2);

  const meanLp = (lab1.L + lab2.L) / 2;
  const meanCp = (C1p + C2p) / 2;

  let meanHp;
  if (C1p * C2p === 0) meanHp = h1p + h2p;
  else if (Math.abs(h1p - h2p) <= 180) meanHp = (h1p + h2p) / 2;
  else if (h1p + h2p < 360) meanHp = (h1p + h2p + 360) / 2;
  else meanHp = (h1p + h2p - 360) / 2;

  const T = 1
    - 0.17 * Math.cos((meanHp - 30) * RAD)
    + 0.24 * Math.cos(2 * meanHp * RAD)
    + 0.32 * Math.cos((3 * meanHp + 6) * RAD)
    - 0.2 * Math.cos((4 * meanHp - 63) * RAD);

  const dTheta = 30 * Math.exp(-Math.pow((meanHp - 275) / 25, 2));
  const meanCp7 = Math.pow(meanCp, 7);
  const Rc = 2 * Math.sqrt(meanCp7 / (meanCp7 + POW25_7));

  const Sl = 1 + (0.015 * Math.pow(meanLp - 50, 2)) / Math.sqrt(20 + Math.pow(meanLp - 50, 2));
  const Sc = 1 + 0.045 * meanCp;
  const Sh = 1 + 0.015 * meanCp * T;
  const Rt = -Math.sin(2 * dTheta * RAD) * Rc;

  const tL = dLp / (wL * Sl);
  const tC = dCp / (wC * Sc);
  const tH = dHp / (wH * Sh);

  return Math.sqrt(tL * tL + tC * tC + tH * tH + Rt * tC * tH);
}

const CMF_START = 380;
const CMF_STEP = 10;
const CMF_1931 = [
  [0.001368, 0.000039, 0.006450],
  [0.004243, 0.000120, 0.020050],
  [0.014310, 0.000396, 0.067850],
  [0.043510, 0.001210, 0.207400],
  [0.134380, 0.004000, 0.645600],
  [0.283900, 0.011600, 1.385600],
  [0.348280, 0.023000, 1.747060],
  [0.336200, 0.038000, 1.772110],
  [0.290800, 0.060000, 1.669200],
  [0.195360, 0.090980, 1.287640],
  [0.095640, 0.139020, 0.812950],
  [0.032010, 0.208020, 0.465180],
  [0.004900, 0.323000, 0.272000],
  [0.009300, 0.503000, 0.158200],
  [0.063270, 0.710000, 0.078250],
  [0.165500, 0.862000, 0.042160],
  [0.290400, 0.954000, 0.020300],
  [0.433450, 0.994950, 0.008750],
  [0.594500, 0.995000, 0.003900],
  [0.762100, 0.952000, 0.002100],
  [0.916300, 0.870000, 0.001650],
  [1.026300, 0.757000, 0.001100],
  [1.062200, 0.631000, 0.000800],
  [1.002600, 0.503000, 0.000340],
  [0.854450, 0.381000, 0.000190],
  [0.642400, 0.265000, 0.000050],
  [0.447900, 0.175000, 0.000020],
  [0.283500, 0.107000, 0.000000],
  [0.164900, 0.061000, 0.000000],
  [0.087400, 0.032000, 0.000000],
  [0.046770, 0.017000, 0.000000],
  [0.022700, 0.008210, 0.000000],
  [0.011359, 0.004102, 0.000000],
  [0.005790, 0.002091, 0.000000],
  [0.002899, 0.001047, 0.000000],
  [0.001440, 0.000520, 0.000000],
  [0.000690, 0.000249, 0.000000],
  [0.000332, 0.000120, 0.000000],
  [0.000166, 0.000060, 0.000000],
  [0.000083, 0.000030, 0.000000],
  [0.000042, 0.000015, 0.000000]
];

export function cmf(nm) {
  const pos = (nm - CMF_START) / CMF_STEP;
  if (!(pos >= 0) || pos > CMF_1931.length - 1) return { x: 0, y: 0, z: 0 };
  const i = Math.min(Math.floor(pos), CMF_1931.length - 2);
  const t = pos - i;
  const a = CMF_1931[i];
  const b = CMF_1931[i + 1];
  return {
    x: a[0] + (b[0] - a[0]) * t,
    y: a[1] + (b[1] - a[1]) * t,
    z: a[2] + (b[2] - a[2]) * t
  };
}

let locusCache = null;

export function spectralLocus(lo, hi, step) {
  const low = lo === undefined ? 380 : lo;
  const high = hi === undefined ? 700 : hi;
  const stride = step === undefined ? 5 : step;
  if (locusCache && locusCache.lo === low && locusCache.hi === high && locusCache.step === stride) {
    return locusCache.pts;
  }
  const pts = [];
  for (let nm = low; nm <= high; nm += stride) {
    const c = cmf(nm);
    const sum = c.x + c.y + c.z;
    pts.push({ nm, x: sum > 0 ? c.x / sum : 0, y: sum > 0 ? c.y / sum : 0 });
  }
  locusCache = { lo: low, hi: high, step: stride, pts };
  return pts;
}

function gaussian(nm, peak, fwhm) {
  const sigma = Math.max(fwhm, 1) / 2.35482;
  const t = (nm - peak) / sigma;
  return Math.exp(-0.5 * t * t);
}

const WHITE_BASE_LOBES = [[452, 78, 0.34], [556, 142, 0.92], [612, 112, 0.74]];
const WHITE_BASE_TARGET = [0.95047, 1, 1.08883];

function det3(m) {
  return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
    - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
    + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
}

function whiteBaseWeights(nmList, dnm) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < nmList.length; i += 1) {
    const c = cmf(nmList[i]);
    for (let j = 0; j < 3; j += 1) {
      const g = gaussian(nmList[i], WHITE_BASE_LOBES[j][0], WHITE_BASE_LOBES[j][1]) * dnm;
      A[0][j] += g * c.x;
      A[1][j] += g * c.y;
      A[2][j] += g * c.z;
    }
  }
  const d = det3(A);
  const fallback = WHITE_BASE_LOBES.map((l) => l[2]);
  if (Math.abs(d) < 1e-12) return fallback;
  const w = [0, 1, 2].map(function (j) {
    const Aj = A.map((row, r) => row.map((v, k) => (k === j ? WHITE_BASE_TARGET[r] : v)));
    return det3(Aj) / d;
  });
  return w.every((v) => v > 0) ? w : fallback;
}

export const MODEL_VERSION = '2.2.0';

export function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ('00000000' + h.toString(16)).slice(-8);
}

function interpAt(x, xs, ys) {
  const n = xs.length;
  if (!n || x < xs[0] || x > xs[n - 1]) return 0;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  const span = xs[hi] - xs[lo];
  const t = span > 0 ? (x - xs[lo]) / span : 0;
  return ys[lo] + (ys[hi] - ys[lo]) * t;
}

function splitRow(line, mode) {
  if (mode === 'comma') return line.split(',').map((c) => c.trim());
  if (mode === 'space') return line.split(/\s+/).map((c) => c.trim());
  return line.split(mode === 'tab' ? '\t' : ';').map((c) => c.trim().replace(/^([+-]?\d*),(\d+(?:[eE][+-]?\d+)?)$/, '$1.$2'));
}

function parseRows(text) {
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l.charAt(0) !== '#');
  const sample = lines.join('\n');
  let mode = 'space';
  if (sample.indexOf(';') !== -1) mode = 'semicolon';
  else if (sample.indexOf('\t') !== -1) mode = 'tab';
  else if (sample.indexOf(',') !== -1) mode = 'comma';
  return lines.map((l) => splitRow(l, mode)).map((r) => {
    while (r.length > 1 && r[r.length - 1] === '') r.pop();
    return r;
  });
}

function numeric(c) {
  if (c === '' || c === undefined) return NaN;
  const s = String(c).trim();
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return NaN;
  return Number(s);
}

function isDataRow(r) {
  return Number.isFinite(numeric(r[0]));
}

export function makeSource(nmList, values, name) {
  const pairs = nmList.map((x, i) => [x, values[i]]).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && p[1] >= 0);
  pairs.sort((a, b) => a[0] - b[0]);
  if (pairs.length < 5) throw new Error('SOURCE_ROWS');
  const nm = pairs.map((p) => p[0]);
  const v = pairs.map((p) => p[1]);
  if (nm[0] > 420 || nm[nm.length - 1] < 700) throw new Error('SOURCE_RANGE');
  if (Math.max.apply(null, v) <= 0) throw new Error('SOURCE_EMPTY');
  return { kind: 'source', name: name || 'source', nm, v, id: 'src-' + fnv1a(JSON.stringify([nm, v])) };
}

export function parseSourceCsv(text, name) {
  const all = parseRows(text);
  const header = all.find((r) => !isDataRow(r));
  const width = header ? Math.max(2, header.length) : 2;
  const data = all.filter(isDataRow);
  if (data.some((r) => r.length > width)) throw new Error('CSV_COLUMNS');
  if (data.some((r) => r.length < 2 || !Number.isFinite(numeric(r[1])))) throw new Error('CSV_NUMBER');
  return makeSource(data.map((r) => numeric(r[0])), data.map((r) => numeric(r[1])), name);
}

export function makeMaterial(nmList, levels, curves, name) {
  if (levels.length < 2) throw new Error('MATERIAL_LEVELS');
  const order = levels.map((s, k) => [s, k]).sort((a, b) => a[0] - b[0]);
  const lv = order.map((o) => o[0]);
  if (lv.some((s) => !(s >= 0 && s <= 1))) throw new Error('MATERIAL_S_RANGE');
  const idx = nmList.map((x, i) => [x, i]).filter((p) => Number.isFinite(p[0])).sort((a, b) => a[0] - b[0]);
  if (idx.length < 5) throw new Error('MATERIAL_ROWS');
  const nm = idx.map((p) => p[0]);
  let maxA = 0;
  const raw = order.map((o) => idx.map((p) => {
    const a = curves[o[1]][p[1]];
    if (Number.isFinite(a)) maxA = Math.max(maxA, a);
    return Number.isFinite(a) ? a : NaN;
  }));
  const scale = maxA > 1.5 ? 0.01 : 1;
  const A = raw.map((col) => col.map((a) => (Number.isFinite(a) ? clamp01(a * scale) : 0)));
  if (nm[0] > 420 || nm[nm.length - 1] < 700) throw new Error('MATERIAL_RANGE');
  return { kind: 'material', name: name || 'material', nm, levels: lv, A, id: 'mat-' + fnv1a(JSON.stringify([nm, lv, A])) };
}

export function parseMaterialCsv(text, name) {
  const rows = parseRows(text);
  if (rows.length < 6) throw new Error('MATERIAL_ROWS');
  const head = rows[0];
  let levels = head.slice(1).map(numeric);
  if (levels.length < 2 || levels.some((s) => !Number.isFinite(s))) throw new Error('MATERIAL_HEADER');
  if (levels.some((s) => s > 1)) {
    if (levels.some((s) => s < 0 || s > 100)) throw new Error('MATERIAL_S_RANGE');
    levels = levels.map((s) => s / 100);
  }
  if (new Set(levels).size !== levels.length) throw new Error('MATERIAL_DUPLICATE');
  const body = rows.slice(1).filter(isDataRow);
  if (body.some((r) => r.length !== head.length)) throw new Error('CSV_COLUMNS');
  if (body.some((r) => r.slice(1).some((c) => !Number.isFinite(numeric(c))))) throw new Error('CSV_NUMBER');
  const nm = body.map((r) => numeric(r[0]));
  const curves = levels.map((_, k) => body.map((r) => numeric(r[k + 1])));
  return makeMaterial(nm, levels, curves, name);
}

export function materialAbsorbanceAt(nm, s, material) {
  const lv = material.levels;
  const x = clamp01(s);
  let k = 0;
  while (k < lv.length - 2 && x > lv[k + 1]) k += 1;
  const a = interpAt(nm, material.nm, material.A[k]);
  if (x <= lv[0]) return interpAt(nm, material.nm, material.A[0]);
  if (x >= lv[lv.length - 1]) return interpAt(nm, material.nm, material.A[lv.length - 1]);
  const b = interpAt(nm, material.nm, material.A[k + 1]);
  const span = lv[k + 1] - lv[k];
  const t = span > 0 ? (x - lv[k]) / span : 0;
  return clamp01(a + (b - a) * t);
}

export function planckRadiance(nm, kelvin) {
  const l = nm * 1e-9;
  const c1 = 3.741771852e-16;
  const c2 = 1.438776877e-2;
  return c1 / (Math.pow(l, 5) * (Math.exp(c2 / (l * kelvin)) - 1));
}

export function cmfSumY() {
  let s = 0;
  for (let i = 0; i < CMF_1931.length; i += 1) s += CMF_1931[i][1] * CMF_STEP;
  return s;
}

const whiteBaseCache = new Map();

function buildWhiteBase(samples, source) {
  const key = samples + '|' + (source ? source.id : 'd65');
  const hit = whiteBaseCache.get(key);
  if (hit) return hit;
  const nm = new Float64Array(samples);
  const raw = new Float64Array(samples);
  const cy = new Float64Array(samples);
  const dnm = (SPECTRUM_HI - SPECTRUM_LO) / (samples - 1);
  for (let i = 0; i < samples; i += 1) nm[i] = SPECTRUM_LO + dnm * i;
  const weights = source ? null : whiteBaseWeights(nm, dnm);
  let normY = 0;
  let rawY = 0;
  for (let i = 0; i < samples; i += 1) {
    const wavelength = nm[i];
    raw[i] = source
      ? interpAt(wavelength, source.nm, source.v)
      : weights[0] * gaussian(wavelength, WHITE_BASE_LOBES[0][0], WHITE_BASE_LOBES[0][1])
        + weights[1] * gaussian(wavelength, WHITE_BASE_LOBES[1][0], WHITE_BASE_LOBES[1][1])
        + weights[2] * gaussian(wavelength, WHITE_BASE_LOBES[2][0], WHITE_BASE_LOBES[2][1]);
    cy[i] = cmf(wavelength).y;
    normY += cy[i] * dnm;
    rawY += raw[i] * cy[i] * dnm;
  }
  const scale = rawY > 0 ? normY / rawY : 1;
  const values = new Float64Array(samples);
  let peak = 0;
  for (let i = 0; i < samples; i += 1) {
    values[i] = raw[i] * scale;
    if (values[i] > peak) peak = values[i];
  }
  const display = new Float64Array(samples);
  const inv = peak > 0 ? 1 / peak : 1;
  for (let i = 0; i < samples; i += 1) display[i] = values[i] * inv;
  const base = { samples, nm, values, display, cy, dnm, normY };
  if (whiteBaseCache.size > 8) whiteBaseCache.clear();
  whiteBaseCache.set(key, base);
  return base;
}

export const NO_ABSORPTION = Object.freeze({ red: 0, green: 0, blue: 0, neutral: 0 });
export const FULL_ABSORPTION = Object.freeze({ red: 0, green: 0, blue: 0, neutral: 1 });

export function absorbanceAt(nm, absorb, bands) {
  return clamp01(absorb.red * gaussian(nm, bands.rPeak, bands.rFwhm)
    + absorb.green * gaussian(nm, bands.gPeak, bands.gFwhm)
    + absorb.blue * gaussian(nm, bands.bPeak, bands.bFwhm)
    + absorb.neutral);
}

export const CELL_GLASS = 0.96 * 0.96;

export const LOSS_LIMITS = Object.freeze({
  aperture: [5, 100], open: [5, 100], closed: [0, 60], surface: [0, 10], electrode: [0, 15],
  glass: [0, 10], scatter: [0, 30], outcoupling: [0, 40], mirror: [0, 30]
});

export const LOSS_PRESETS = Object.freeze({
  transmissive: Object.freeze({
    low: Object.freeze({ aperture: 70, open: 76, closed: 0.001, surface: 0.65, electrode: 0.5, glass: 0.02, scatter: 0, outcoupling: 0, mirror: 0 }),
    typical: Object.freeze({ aperture: 55, open: 65.6, closed: 17.4, surface: 4, electrode: 2.1, glass: 0.15, scatter: 0, outcoupling: 0, mirror: 0 }),
    high: Object.freeze({ aperture: 40, open: 60, closed: 17.4, surface: 4, electrode: 2.1, glass: 0.7, scatter: 0, outcoupling: 0, mirror: 0 })
  }),
  reflective: Object.freeze({
    low: Object.freeze({ aperture: 95, open: 76, closed: 0.001, surface: 0.65, electrode: 0.5, glass: 0.02, scatter: 0, outcoupling: 5, mirror: 1.7 }),
    typical: Object.freeze({ aperture: 90, open: 65.6, closed: 17.4, surface: 4, electrode: 2.1, glass: 0.15, scatter: 0, outcoupling: 12.5, mirror: 8.5 }),
    high: Object.freeze({ aperture: 85, open: 60, closed: 17.4, surface: 4, electrode: 2.1, glass: 0.7, scatter: 0, outcoupling: 20, mirror: 8.5 })
  })
});

export const SURFACE_PLAIN = 4;
export const SURFACE_COATED = 0.65;

export function defaultLoss() {
  return { on: false, mode: 'transmissive', ...LOSS_PRESETS.transmissive.typical };
}

export function fresnelReflectance(n1, n2, k2) {
  const k = k2 === undefined ? 0 : k2;
  return ((n1 - n2) * (n1 - n2) + k * k) / ((n1 + n2) * (n1 + n2) + k * k);
}

export function filmAbsorption(k, thicknessNm, nm) {
  return 1 - Math.exp((-4 * Math.PI * k * thicknessNm) / nm);
}

export function resolveLoss(context) {
  const o = context.loss;
  if (!o || !o.on) return null;
  const reflective = o.mode === 'reflective';
  const passes = reflective ? 2 : 1;
  const keep = (percent) => clamp01(1 - percent / 100);
  const measured = !!context.material;
  const hi = measured ? 1 : Math.max(1e-3, clamp01(o.open / 100 / CELL_GLASS));
  const lo = measured ? 0 : Math.min(hi, clamp01(o.closed / 100 / CELL_GLASS));
  const steps = [
    { id: 'aperture', t: clamp01(o.aperture / 100) },
    { id: 'surface', t: Math.pow(keep(o.surface), 2) },
    { id: 'electrode', t: Math.pow(keep(o.electrode), 2 * passes) },
    { id: 'glass', t: Math.pow(keep(o.glass), passes) },
    { id: 'scatter', t: Math.pow(keep(o.scatter), passes) }
  ];
  if (reflective) {
    steps.push({ id: 'mirror', t: keep(o.mirror) });
    steps.push({ id: 'outcoupling', t: keep(o.outcoupling) });
  }
  const K = steps.reduce((acc, st) => acc * st.t, 1);
  steps.push({ id: 'open', t: Math.pow(hi, passes) });
  return { reflective, passes, hi, lo, K, steps, ratio: lo / hi, white: K * Math.pow(hi, passes), front: o.surface / 100 };
}

function layerWindow(T, L) {
  return L.lo + (L.hi - L.lo) * T;
}

function spdSample(base, i, layerT, L) {
  const T = L ? layerWindow(layerT, L) : layerT;
  const out = L ? L.K * Math.pow(T, L.passes) : T;
  return { nm: base.nm[i], v: base.display[i] * out, w: base.display[i], A: 1 - T, T, power: base.values[i] * out };
}

export function outputNits(Y, context) {
  const o = context.opt;
  const L = resolveLoss(context);
  if (L && L.reflective) return (o.ambient / Math.PI) * (Y + L.front);
  return displayNits(Y, o);
}

export function spdFromMaterial(s, material, samples, source, loss) {
  const count = samples === undefined ? 81 : Math.max(11, Math.floor(samples));
  const base = buildWhiteBase(count, source);
  const out = new Array(count);
  for (let i = 0; i < count; i += 1) {
    out[i] = spdSample(base, i, 1 - materialAbsorbanceAt(base.nm[i], s, material), loss);
  }
  return out;
}

export function spdFromWhiteBase(absorb, bands, samples, source, loss) {
  const count = samples === undefined ? 81 : Math.max(11, Math.floor(samples));
  const base = buildWhiteBase(count, source);
  const out = new Array(count);
  for (let i = 0; i < count; i += 1) {
    out[i] = spdSample(base, i, 1 - absorbanceAt(base.nm[i], absorb, bands), loss);
  }
  return out;
}

export function spdToXyz(spd) {
  let X = 0;
  let Y = 0;
  let Z = 0;
  let norm = 0;
  for (let i = 0; i < spd.length; i += 1) {
    const dnm = i === 0 ? spd[1].nm - spd[0].nm : spd[i].nm - spd[i - 1].nm;
    const c = cmf(spd[i].nm);
    const v = spd[i].power !== undefined ? spd[i].power : spd[i].v;
    X += v * c.x * dnm;
    Y += v * c.y * dnm;
    Z += v * c.z * dnm;
    norm += c.y * dnm;
  }
  if (norm <= 0) return { X: 0, Y: 0, Z: 0 };
  return { X: X / norm, Y: Y / norm, Z: Z / norm };
}

export function chromaticity(X) {
  const sum = X.X + X.Y + X.Z;
  if (sum <= 1e-12) return { x: 0.3127, y: 0.329 };
  return { x: X.X / sum, y: X.Y / sum };
}

export function cctMcCamy(xy) {
  const d = 0.1858 - xy.y;
  if (Math.abs(d) < 1e-9) return NaN;
  const n = (xy.x - 0.332) / d;
  const cct = 449 * n * n * n + 3525 * n * n + 6823.3 * n + 5520.33;
  if (!Number.isFinite(cct) || cct <= 0 || cct >= 100000) return NaN;
  return cct;
}

function planckianXy(T) {
  const t = Math.min(25000, Math.max(1667, T));
  const i1 = 1e3 / t;
  const i2 = 1e6 / (t * t);
  const i3 = 1e9 / (t * t * t);
  const x = t <= 4000
    ? -0.2661239 * i3 - 0.2343589 * i2 + 0.8776956 * i1 + 0.179910
    : -3.0258469 * i3 + 2.1070379 * i2 + 0.2226347 * i1 + 0.240390;
  let y;
  if (t <= 2222) y = -1.1063814 * x * x * x - 1.34811020 * x * x + 2.18555832 * x - 0.20219683;
  else if (t <= 4000) y = -0.9549476 * x * x * x - 1.37418593 * x * x + 2.09137015 * x - 0.16748867;
  else y = 3.0817580 * x * x * x - 5.87338670 * x * x + 3.75112997 * x - 0.37001483;
  return { x, y };
}

function xyToUv(xy) {
  const d = -2 * xy.x + 12 * xy.y + 3;
  return { u: (4 * xy.x) / d, v: (6 * xy.y) / d };
}

export const CCT_DUV_LIMIT = 0.05;

export function planckianDuv(xy, cct) {
  if (!Number.isFinite(cct)) return NaN;
  const a = xyToUv(xy);
  const b = xyToUv(planckianXy(cct));
  return Math.hypot(a.u - b.u, a.v - b.v);
}

export function correlatedColorTemperature(xy) {
  const cct = cctMcCamy(xy);
  if (!Number.isFinite(cct) || cct < 1667 || cct > 25000) return NaN;
  return planckianDuv(xy, cct) <= CCT_DUV_LIMIT ? cct : NaN;
}

export function dominantWavelength(xy, whitePoint) {
  const dx = xy.x - whitePoint.x;
  const dy = xy.y - whitePoint.y;
  const length = Math.hypot(dx, dy);
  if (length < 1e-7) return { nm: NaN, purity: 0, complementary: false };
  const locus = spectralLocus();
  const hit = function (rx, ry, a, b) {
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const denom = rx * ey - ry * ex;
    if (Math.abs(denom) < 1e-12) return null;
    const t = ((a.x - whitePoint.x) * ey - (a.y - whitePoint.y) * ex) / denom;
    const u = Math.abs(ex) > Math.abs(ey)
      ? (whitePoint.x + t * rx - a.x) / ex
      : (whitePoint.y + t * ry - a.y) / ey;
    return t > 0 && u >= 0 && u <= 1 ? { t, u } : null;
  };
  const onLocus = function (rx, ry) {
    let best = null;
    for (let i = 0; i < locus.length - 1; i += 1) {
      const h = hit(rx, ry, locus[i], locus[i + 1]);
      if (h && (!best || h.t < best.t)) best = { t: h.t, nm: locus[i].nm + (locus[i + 1].nm - locus[i].nm) * h.u };
    }
    return best;
  };
  const direct = onLocus(dx, dy);
  if (direct) return { nm: direct.nm, purity: Math.min(1, 1 / direct.t), complementary: false };
  const purpleLine = hit(dx, dy, locus[0], locus[locus.length - 1]);
  const opposite = onLocus(-dx, -dy);
  if (!purpleLine || !opposite) return { nm: NaN, purity: 0, complementary: false };
  return { nm: opposite.nm, purity: Math.min(1, 1 / purpleLine.t), complementary: true };
}

export function applyEotf(value, mode, peakNits, blackNits) {
  const c = clamp01(value);
  if (mode === 'gamma22') return Math.pow(c, 2.2);
  if (mode === 'gamma24') return Math.pow(c, 2.4);
  if (mode === 'linear') return c;
  if (mode === 'bt1886') {
    const lw = Math.max(peakNits, 1e-4);
    const lb = Math.max(blackNits, 1e-6);
    const w = Math.pow(lw, 1 / 2.4);
    const k = Math.pow(lb, 1 / 2.4);
    const span = w - k || 1;
    const a = Math.pow(span, 2.4);
    const b = k / span;
    const L = a * Math.pow(Math.max(c + b, 0), 2.4);
    return clamp01(L / lw);
  }
  return srgbToLinear(c);
}

export function displayNits(Y, optics) {
  const flare = (optics.ambient * optics.flare) / Math.PI;
  return optics.black + (optics.peak - optics.black) * Y + flare;
}

export function contrastRatio(y1, y2) {
  const lighter = Math.max(y1, y2);
  const darker = Math.min(y1, y2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function opticalDensity(transmittance) {
  return Math.max(0, -Math.log10(Math.max(transmittance, 1e-6)));
}

export function statistics(values) {
  const n = values.length;
  if (n === 0) return { n: 0, mean: 0, sd: 0, min: 0, max: 0, p50: 0, p95: 0, p99: 0 };
  const sorted = Array.from(values).sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < n; i += 1) sum += sorted[i];
  const mean = sum / n;
  let variance = 0;
  for (let i = 0; i < n; i += 1) variance += Math.pow(sorted[i] - mean, 2);
  function quantile(p) {
    const idx = Math.min(n - 1, Math.max(0, Math.round((n - 1) * p)));
    return sorted[idx];
  }
  return {
    n,
    mean,
    sd: Math.sqrt(variance / n),
    min: sorted[0],
    max: sorted[n - 1],
    p50: quantile(0.5),
    p95: quantile(0.95),
    p99: quantile(0.99)
  };
}

export function xyzToDisplayRgb(xyz) {
  const lin = xyzToLinearRgb(xyz);
  const tol = 2e-3;
  const outOfGamut = lin.r < -tol || lin.g < -tol || lin.b < -tol || lin.r > 1 + tol || lin.g > 1 + tol || lin.b > 1 + tol;
  const r = linearToSrgb(clamp01(lin.r));
  const g = linearToSrgb(clamp01(lin.g));
  const b = linearToSrgb(clamp01(lin.b));
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
    rf: r,
    gf: g,
    bf: b,
    outOfGamut
  };
}

export function targetLinear(ideal, context) {
  const opt = context.opt || { peak: 400, black: 0 };
  const eotf = context.eotf || 'srgb';
  return {
    r: applyEotf(ideal.r, eotf, opt.peak, opt.black),
    g: applyEotf(ideal.g, eotf, opt.peak, opt.black),
    b: applyEotf(ideal.b, eotf, opt.peak, opt.black)
  };
}

export function applyMaterialDeviation(absorb, deviation) {
  if (!deviation) return { red: absorb.red, green: absorb.green, blue: absorb.blue, neutral: absorb.neutral };
  return {
    red: clamp01(absorb.red * deviation.gr + deviation.or),
    green: clamp01(absorb.green * deviation.gg + deviation.og),
    blue: clamp01(absorb.blue * deviation.gb + deviation.ob),
    neutral: absorb.neutral
  };
}

const basisCache = new Map();

function solverBasis(bands, samples, source, loss) {
  const count = samples === undefined ? 81 : Math.max(11, Math.floor(samples));
  const key = [bands.rPeak, bands.rFwhm, bands.gPeak, bands.gFwhm, bands.bPeak, bands.bFwhm, count, source ? source.id : 'd65', loss ? loss.ratio + 'x' + loss.passes : 'ideal'].join(',');
  const hit = basisCache.get(key);
  if (hit) return hit;
  const base = buildWhiteBase(count, source);
  const gr = new Float64Array(count);
  const gg = new Float64Array(count);
  const gb = new Float64Array(count);
  const wx = new Float64Array(count);
  const wy = new Float64Array(count);
  const wz = new Float64Array(count);
  const white = { X: 0, Y: 0, Z: 0 };
  for (let i = 0; i < count; i += 1) {
    const nm = base.nm[i];
    gr[i] = gaussian(nm, bands.rPeak, bands.rFwhm);
    gg[i] = gaussian(nm, bands.gPeak, bands.gFwhm);
    gb[i] = gaussian(nm, bands.bPeak, bands.bFwhm);
    const c = cmf(nm);
    const k = (base.values[i] * base.dnm) / base.normY;
    wx[i] = k * c.x;
    wy[i] = k * c.y;
    wz[i] = k * c.z;
    white.X += wx[i];
    white.Y += wy[i];
    white.Z += wz[i];
  }
  const basis = { n: count, gr, gg, gb, wx, wy, wz, white, ratio: loss ? loss.ratio : 0, passes: loss ? loss.passes : 1 };
  if (basisCache.size > 12) basisCache.clear();
  basisCache.set(key, basis);
  return basis;
}

function basisXyz(B, p) {
  let X = 0;
  let Y = 0;
  let Z = 0;
  for (let i = 0; i < B.n; i += 1) {
    let A = p[0] * B.gr[i] + p[1] * B.gg[i] + p[2] * B.gb[i] + p[3];
    if (A > 1) A = 1;
    else if (A < 0) A = 0;
    let t = B.ratio + (1 - B.ratio) * (1 - A);
    if (B.passes === 2) t *= t;
    X += t * B.wx[i];
    Y += t * B.wy[i];
    Z += t * B.wz[i];
  }
  return { X, Y, Z };
}

function solveLinear4(M, v) {
  const a = M.map((row, i) => row.concat([v[i]]));
  for (let c = 0; c < 4; c += 1) {
    let piv = c;
    for (let r = c + 1; r < 4; r += 1) if (Math.abs(a[r][c]) > Math.abs(a[piv][c])) piv = r;
    if (Math.abs(a[piv][c]) < 1e-14) return null;
    const tmp = a[c];
    a[c] = a[piv];
    a[piv] = tmp;
    for (let r = c + 1; r < 4; r += 1) {
      const f = a[r][c] / a[c][c];
      for (let k = c; k < 5; k += 1) a[r][k] -= f * a[c][k];
    }
  }
  const x = [0, 0, 0, 0];
  for (let r = 3; r >= 0; r -= 1) {
    let sum = a[r][4];
    for (let k = r + 1; k < 4; k += 1) sum -= a[r][k] * x[k];
    x[r] = sum / a[r][r];
  }
  return x;
}

const SMOOTHING = 0.05;

function fitAbsorption(B, target, start, anchor) {
  const resid = function (q) {
    const lab = xyzToLab(basisXyz(B, q), B.white);
    return [
      lab.L - target.L, lab.a - target.a, lab.b - target.b,
      SMOOTHING * (q[0] - anchor[0]), SMOOTHING * (q[1] - anchor[1]),
      SMOOTHING * (q[2] - anchor[2]), SMOOTHING * (q[3] - anchor[3])
    ];
  };
  const cost = (r) => r.reduce((s, v) => s + v * v, 0);
  let p = start.map(clamp01);
  let r = resid(p);
  let c = cost(r);
  let lambda = 1e-2;
  for (let it = 0; it < 60 && c > 1e-12; it += 1) {
    const J = [];
    for (let j = 0; j < 4; j += 1) {
      const q = p.slice();
      const h = q[j] + 1e-4 > 1 ? -1e-4 : 1e-4;
      q[j] += h;
      const rq = resid(q);
      J.push(rq.map((v, i) => (v - r[i]) / h));
    }
    const JtJ = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    const Jtr = [0, 0, 0, 0];
    for (let a = 0; a < 4; a += 1) {
      for (let i = 0; i < r.length; i += 1) Jtr[a] += J[a][i] * r[i];
      for (let b = 0; b < 4; b += 1) {
        let s = 0;
        for (let i = 0; i < r.length; i += 1) s += J[a][i] * J[b][i];
        JtJ[a][b] = s;
      }
    }
    let accepted = false;
    let gain = 0;
    for (let tries = 0; tries < 8; tries += 1) {
      const Md = JtJ.map((row, i) => row.map((v, k) => (i === k ? v * (1 + lambda) + 1e-9 : v)));
      const d = solveLinear4(Md, Jtr.map((v) => -v));
      if (!d) { lambda *= 4; continue; }
      const q = p.map((v, i) => clamp01(v + d[i]));
      const rq = resid(q);
      const cq = cost(rq);
      if (cq < c) {
        gain = c - cq;
        p = q;
        r = rq;
        c = cq;
        lambda = Math.max(lambda / 3, 1e-7);
        accepted = true;
        break;
      }
      lambda *= 4;
    }
    if (!accepted || gain < 1e-10 * (1 + c)) break;
  }
  const lab = xyzToLab(basisXyz(B, p), B.white);
  return { p, lab, de76: deltaE76(target, lab) };
}

function targetLabD65(lin) {
  return xyzToLab(linearRgbToXyz(lin), WHITE_POINTS.D65);
}

function nearestCoarse(B, target) {
  if (!B.coarse) {
    B.coarse = [];
    const steps = [0, 0.25, 0.5, 0.75, 1];
    const neutral = [0, 0.15, 0.35, 0.6, 0.85];
    for (const r of steps) for (const g of steps) for (const b of steps) for (const k of neutral) {
      const p = [r, g, b, k];
      B.coarse.push({ p, lab: xyzToLab(basisXyz(B, p), B.white) });
    }
  }
  let best = B.coarse[0];
  let distance = Infinity;
  for (const c of B.coarse) {
    const d = deltaE76(target, c.lab);
    if (d < distance) {
      distance = d;
      best = c;
    }
  }
  return best.p;
}

function solveTarget(B, lin, prev) {
  const target = targetLabD65(lin);
  if (Math.max(lin.r, lin.g, lin.b) <= 1e-9) {
    const p = [0, 0, 0, 1];
    const lab = xyzToLab(basisXyz(B, p), B.white);
    return { target, best: { p, lab, de76: deltaE76(target, lab) } };
  }
  let best = fitAbsorption(B, target, prev, prev);
  if (best.de76 > 0.5) {
    const alt = fitAbsorption(B, target, heuristicStart(lin), prev);
    if (alt.de76 < best.de76 - 1e-6) best = alt;
    const start = nearestCoarse(B, target);
    if (start.some((v, i) => Math.abs(v - best.p[i]) > 0.3)) {
      const rescue = fitAbsorption(B, target, start, start);
      if (rescue.de76 < best.de76 - 0.5) best = rescue;
    }
  }
  return { target, best };
}

function heuristicStart(lin) {
  const red = 1 - clamp01(lin.r);
  const green = 1 - clamp01(lin.g);
  const blue = 1 - clamp01(lin.b);
  const neutral = Math.min(red, green, blue);
  return [red - neutral, green - neutral, blue - neutral, neutral];
}

export function solverRoundTrip(bands, samples, count, seed) {
  const B = solverBasis(bands, samples, null);
  let rng = (seed >>> 0) || 1;
  const rand = function () {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  let worst = 0;
  for (let k = 0; k < count; k += 1) {
    const truth = [rand() * 0.8, rand() * 0.8, rand() * 0.8, rand() * 0.3];
    const target = xyzToLab(basisXyz(B, truth), B.white);
    const a = fitAbsorption(B, target, [0, 0, 0, 0], [0, 0, 0, 0]);
    const b = fitAbsorption(B, target, [0.4, 0.4, 0.4, 0.1], [0.4, 0.4, 0.4, 0.1]);
    worst = Math.max(worst, Math.min(deltaE2000(target, a.lab), deltaE2000(target, b.lab)));
  }
  return worst;
}

export function physicsKey(context) {
  const b = context.emitter;
  const d = context.cal || {};
  const o = context.opt || {};
  const l = context.loss;
  const lossKey = l && l.on ? '|loss:' + [l.mode, l.aperture, l.open, l.closed, l.surface, l.electrode, l.glass, l.scatter, l.outcoupling, l.mirror].join(',') : '';
  return [MODEL_VERSION, b.rPeak, b.rFwhm, b.gPeak, b.gFwhm, b.bPeak, b.bFwhm, context.spdSamples, context.eotf, o.peak, o.black,
    d.gr, d.gg, d.gb, d.or, d.og, d.ob, context.source ? context.source.id : 'd65', context.material ? context.material.id : 'gauss'].join('|') + lossKey;
}

export function fingerprint(context) {
  const o = context.opt || {};
  return fnv1a(physicsKey(context) + '|' + context.white + '|' + context.de + '|' + [o.ambient, o.flare].join(','));
}

export function deviceWhite(context) {
  return solverBasis(context.emitter, context.spdSamples, context.source).white;
}

function labWhite(context) {
  return context.source ? deviceWhite(context) : (WHITE_POINTS[context.white] || WHITE_POINTS.D65);
}

const tableCache = new Map();

function scaleXyz(xyz, k) {
  return { X: xyz.X * k, Y: xyz.Y * k, Z: xyz.Z * k };
}

function materialTable(context, key, t0) {
  const L = resolveLoss(context);
  const B = solverBasis(context.emitter, context.spdSamples, context.source);
  const N = GRID_STEPS + 1;
  const params = new Float64Array(N * 4).fill(NaN);
  const labs = new Array(N);
  const rgb = new Array(N);
  const de = new Float64Array(N);
  const Y = new Float64Array(N);
  for (let i = 0; i < N; i += 1) {
    const s = i / GRID_STEPS;
    const absolute = spdToXyz(spdFromMaterial(s, context.material, context.spdSamples, context.source, L));
    const xyz = L ? scaleXyz(absolute, 1 / L.white) : absolute;
    Y[i] = absolute.Y;
    const target = targetLabD65(targetLinear(sToRgbFloat(s), context));
    labs[i] = xyzToLab(xyz, B.white);
    rgb[i] = xyzToDisplayRgb(xyz);
    de[i] = deltaE2000(target, labs[i]);
  }
  return { key, N, params, labs, rgb, de, Y, measured: true, ms: (typeof performance !== 'undefined' ? performance.now() : 0) - t0 };
}

export function physicsTable(context) {
  const key = physicsKey(context);
  const hit = tableCache.get(key);
  if (hit) return hit;
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  if (context.material) {
    const mt = materialTable(context, key, t0);
    if (tableCache.size > 6) tableCache.clear();
    tableCache.set(key, mt);
    return mt;
  }
  const L = resolveLoss(context);
  const B = solverBasis(context.emitter, context.spdSamples, context.source, L);
  const N = GRID_STEPS + 1;
  const Y = new Float64Array(N);
  const params = new Float64Array(N * 4);
  const labs = new Array(N);
  const rgb = new Array(N);
  const de = new Float64Array(N);
  let prev = [0, 0, 0, 0];
  for (let i = 0; i < N; i += 1) {
    const sol = solveTarget(B, targetLinear(sToRgbFloat(i / GRID_STEPS), context), prev);
    const target = sol.target;
    const best = sol.best;
    params[i * 4] = best.p[0];
    params[i * 4 + 1] = best.p[1];
    params[i * 4 + 2] = best.p[2];
    params[i * 4 + 3] = best.p[3];
    prev = best.p;
    const dev = applyMaterialDeviation({ red: best.p[0], green: best.p[1], blue: best.p[2], neutral: best.p[3] }, context.cal);
    const xyz = basisXyz(B, [dev.red, dev.green, dev.blue, dev.neutral]);
    Y[i] = L ? xyz.Y * L.white : xyz.Y;
    labs[i] = xyzToLab(xyz, B.white);
    rgb[i] = xyzToDisplayRgb(xyz);
    de[i] = deltaE2000(target, labs[i]);
  }
  const table = {
    key,
    N,
    params,
    labs,
    rgb,
    de,
    Y,
    ms: (typeof performance !== 'undefined' ? performance.now() : 0) - t0
  };
  if (tableCache.size > 6) tableCache.clear();
  tableCache.set(key, table);
  return table;
}

export const BAND_LIMITS = Object.freeze({
  rPeak: [560, 700], rFwhm: [40, 260],
  gPeak: [490, 600], gFwhm: [40, 260],
  bPeak: [400, 500], bFwhm: [40, 260]
});

const BAND_KEYS = ['rPeak', 'rFwhm', 'gPeak', 'gFwhm', 'bPeak', 'bFwhm'];

export function designError(bands, context, levels) {
  const n = levels === undefined ? 41 : Math.max(3, Math.floor(levels));
  const B = solverBasis(bands, context.spdSamples, context.source, resolveLoss(context));
  const des = [];
  let prev = [0, 0, 0, 0];
  for (let i = 0; i < n; i += 1) {
    const sol = solveTarget(B, targetLinear(sToRgbFloat(i / (n - 1)), context), prev);
    prev = sol.best.p;
    des.push(deltaE2000(sol.target, sol.best.lab));
  }
  const st = statistics(des);
  return { mean: st.mean, p95: st.p95, max: st.max, score: st.mean + 0.25 * st.p95 };
}

function clampBands(v) {
  const out = {};
  BAND_KEYS.forEach(function (k, i) {
    const lim = BAND_LIMITS[k];
    out[k] = Math.round(Math.min(lim[1], Math.max(lim[0], v[i])));
  });
  return out;
}

export function* optimizeBandsSteps(start, context, maxEvals) {
  const limit = maxEvals === undefined ? 220 : maxEvals;
  const span = BAND_KEYS.map((k) => BAND_LIMITS[k][1] - BAND_LIMITS[k][0]);
  const f = function (v) {
    const b = clampBands(v);
    return { v: BAND_KEYS.map((k) => b[k]), score: designError(b, context, 33).score };
  };
  let simplex = [f(BAND_KEYS.map((k) => start[k]))];
  for (let j = 0; j < 6; j += 1) {
    const v = simplex[0].v.slice();
    v[j] += span[j] * 0.15 * (v[j] + span[j] * 0.15 > BAND_LIMITS[BAND_KEYS[j]][1] ? -1 : 1);
    simplex.push(f(v));
  }
  let evals = 7;
  while (evals < limit) {
    simplex.sort((a, b) => a.score - b.score);
    yield { evals, limit, best: clampBands(simplex[0].v), score: simplex[0].score };
    if (simplex[6].score - simplex[0].score < 1e-3) break;
    const centroid = [0, 1, 2, 3, 4, 5].map((j) => simplex.slice(0, 6).reduce((s, p) => s + p.v[j], 0) / 6);
    const worst = simplex[6];
    const at = (t) => centroid.map((c, j) => c + t * (worst.v[j] - c));
    const reflected = f(at(-1));
    evals += 1;
    if (reflected.score < simplex[0].score) {
      const expanded = f(at(-2));
      evals += 1;
      simplex[6] = expanded.score < reflected.score ? expanded : reflected;
    } else if (reflected.score < simplex[5].score) {
      simplex[6] = reflected;
    } else {
      const contracted = f(at(0.5));
      evals += 1;
      if (contracted.score < worst.score) {
        simplex[6] = contracted;
      } else {
        for (let k = 1; k < 7; k += 1) {
          simplex[k] = f(simplex[k].v.map((v, j) => simplex[0].v[j] + 0.5 * (v - simplex[0].v[j])));
          evals += 1;
        }
      }
    }
  }
  simplex.sort((a, b) => a.score - b.score);
  return { evals, limit, best: clampBands(simplex[0].v), score: simplex[0].score, done: true };
}

export function solvedAbsorption(table, s) {
  const pos = clamp01(Number.isFinite(s) ? s : 0) * GRID_STEPS;
  const i = Math.min(Math.floor(pos), GRID_STEPS - 1);
  const t = pos - i;
  const P = table.params;
  const lerp = (k) => P[i * 4 + k] + (P[(i + 1) * 4 + k] - P[i * 4 + k]) * t;
  return { red: lerp(0), green: lerp(1), blue: lerp(2), neutral: lerp(3) };
}

export function levelIndex(s) {
  return Math.round(clamp01(Number.isFinite(s) ? s : 0) * GRID_STEPS);
}

export function nearestLevel(table, lab) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < table.N; i += 1) {
    const l = table.labs[i];
    const dL = l.L - lab.L;
    const da = l.a - lab.a;
    const db = l.b - lab.b;
    const d = dL * dL + da * da + db * db;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

export function measure(s, ideal, context) {
  const whitePoint = WHITE_POINTS[context.white] || WHITE_POINTS.D65;
  const outWhite = labWhite(context);
  const table = physicsTable(context);
  const L = resolveLoss(context);
  let solved = null;
  let absorb = null;
  let spd;
  if (context.material) {
    spd = spdFromMaterial(s, context.material, context.spdSamples, context.source, L);
  } else {
    solved = solvedAbsorption(table, s);
    absorb = applyMaterialDeviation(solved, context.cal);
    spd = spdFromWhiteBase(absorb, context.emitter, context.spdSamples, context.source, L);
  }
  const xyz = spdToXyz(spd);
  const relative = L ? scaleXyz(xyz, 1 / L.white) : xyz;
  const targetXyz = linearRgbToXyz(targetLinear(ideal, context));

  const lab = xyzToLab(relative, outWhite);
  const targetLab = xyzToLab(targetXyz, context.source ? WHITE_POINTS.D65 : whitePoint);
  const de = context.de === '76' ? deltaE76(targetLab, lab) : deltaE2000(targetLab, lab);

  const xy = chromaticity(xyz);
  const dominant = dominantWavelength(xy, context.source ? chromaticity(outWhite) : whitePoint);

  let meanT = 0;
  let meanA = 0;
  for (let i = 0; i < spd.length; i += 1) {
    meanT += spd[i].T;
    meanA += spd[i].A;
  }
  meanT /= spd.length;
  meanA /= spd.length;

  return {
    s,
    absorb,
    solved,
    measuredMaterial: !!context.material,
    xyz,
    lab,
    de,
    xy,
    display: xyzToDisplayRgb(relative),
    target: { xyz: targetXyz, lab: targetLab, xy: chromaticity(targetXyz), Y: targetXyz.Y },
    cct: xyz.Y > 1e-6 ? correlatedColorTemperature(xy) : NaN,
    domNm: dominant.nm,
    domComplementary: dominant.complementary,
    purity: dominant.purity,
    Y: xyz.Y,
    nits: outputNits(xyz.Y, context),
    contrast: contrastRatio(xyz.Y, L ? table.Y[table.N - 1] : 0),
    transmittance: 1 - s,
    luminousTransmittance: xyz.Y,
    meanTransmittance: meanT,
    meanAbsorbance: meanA,
    od: opticalDensity(xyz.Y),
    spd
  };
}

function contrastWithReflection(white, black, L, opt) {
  const front = L.reflective ? L.front : (L.front * opt.ambient) / (Math.PI * opt.peak);
  return black + front > 0 ? (white + front) / (black + front) : Infinity;
}

export function lossFigures(context, patch) {
  const L = resolveLoss({ ...context, material: null, loss: { ...context.loss, ...patch, on: true } });
  const black = L.K * Math.pow(L.lo, L.passes);
  return { white: L.white, black, contrast: black > 0 ? L.white / black : Infinity, contrastRoom: contrastWithReflection(L.white, black, L, context.opt) };
}

export function contrastTarget(L, contrast) {
  const front = L.reflective ? L.front : 0;
  const black = (L.white + front) / contrast - front;
  if (black < 0) return { possible: false, best: (L.white + front) / front };
  return { possible: true, closed: Math.min(L.hi, Math.pow(black / L.K, 1 / L.passes)) * CELL_GLASS * 100 };
}

export function materialTargets(context, targets) {
  const ctx = { ...context, material: null, loss: { ...context.loss, on: true } };
  const L = resolveLoss(ctx);
  const cell = (T) => T * CELL_GLASS * 100;
  const out = { contrast: contrastTarget(L, targets.contrast) };

  const open = Math.pow(targets.white / 100 / L.K, 1 / L.passes);
  out.white = open > 1 ? { possible: false, best: L.K * 100 } : { possible: true, open: cell(open) };

  const meanDe = (closed) => designError(ctx.emitter, { ...ctx, loss: { ...ctx.loss, closed } }, 81).mean;
  const floor = meanDe(0);
  if (floor > targets.de) {
    out.de = { possible: false, best: floor };
  } else {
    let good = 0;
    let bad = Math.min(ctx.loss.open, 100);
    let under = floor - targets.de;
    let over = meanDe(bad) - targets.de;
    if (over <= 0) good = bad;
    let side = 0;
    for (let i = 0; i < 20 && bad - good > 0.005; i += 1) {
      const share = under / (under - over);
      const x = good + (bad - good) * Math.min(0.95, Math.max(0.05, share));
      const miss = meanDe(x) - targets.de;
      if (miss <= 0) {
        good = x;
        under = miss;
        if (miss > -0.002) break;
        if (side === -1) over /= 2;
        side = -1;
      } else {
        bad = x;
        over = miss;
        if (side === 1) under /= 2;
        side = 1;
      }
    }
    out.de = { possible: true, closed: good, best: floor };
  }

  const limits = [out.contrast, out.de];
  out.closed = limits.every((x) => x.possible) ? Math.min(out.contrast.closed, out.de.closed) : null;
  return out;
}

export function lossSummary(context) {
  const L = resolveLoss(context);
  if (!L) return null;
  const table = physicsTable(context);
  const ideal = physicsTable({ ...context, loss: null });
  const last = table.N - 1;
  const white = table.Y[0];
  const black = table.Y[last];
  let left = 1;
  const steps = L.steps.map(function (st) {
    const share = st.id === 'open' ? white / L.K : st.t;
    left *= share;
    return { id: st.id, t: share, left };
  });
  let sum = 0;
  let sumIdeal = 0;
  for (let i = 0; i < table.N; i += 1) {
    sum += table.de[i];
    sumIdeal += ideal.de[i];
  }
  return { L, table, ideal, steps, white, black, contrast: black > 0 ? white / black : Infinity, contrastRoom: contrastWithReflection(white, black, L, context.opt), meanDe: sum / table.N, meanDeIdeal: sumIdeal / ideal.N };
}

export function heatColor(de, max) {
  const ceiling = max === undefined ? 10 : max;
  const t = clamp01(de / ceiling);
  const stops = [
    [0.0, 27, 92, 255],
    [0.25, 0, 147, 174],
    [0.5, 14, 159, 110],
    [0.75, 199, 119, 0],
    [1.0, 217, 45, 32]
  ];
  let idx = 0;
  while (idx < stops.length - 2 && t > stops[idx + 1][0]) idx += 1;
  const a = stops[idx];
  const b = stops[idx + 1];
  const span = b[0] - a[0] || 1;
  const k = (t - a[0]) / span;
  return {
    r: Math.round(a[1] + (b[1] - a[1]) * k),
    g: Math.round(a[2] + (b[2] - a[2]) * k),
    b: Math.round(a[3] + (b[3] - a[3]) * k)
  };
}