/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

export const SPECTRUM_STOPS = Object.freeze([
  Object.freeze({ s: 0.0, r: 255, g: 255, b: 255 }),
  Object.freeze({ s: 0.1, r: 255, g: 255, b: 0 }),
  Object.freeze({ s: 0.2, r: 255, g: 165, b: 0 }),
  Object.freeze({ s: 0.3, r: 255, g: 0, b: 0 }),
  Object.freeze({ s: 0.4, r: 148, g: 0, b: 211 }),
  Object.freeze({ s: 0.5, r: 0, g: 0, b: 255 }),
  Object.freeze({ s: 0.6, r: 0, g: 255, b: 0 }),
  Object.freeze({ s: 0.7, r: 0, g: 255, b: 255 }),
  Object.freeze({ s: 0.8, r: 0, g: 128, b: 128 }),
  Object.freeze({ s: 0.9, r: 42, g: 42, b: 50 }),
  Object.freeze({ s: 1.0, r: 0, g: 0, b: 0 })
]);

export const GRID_STEPS = 800;

function clampS(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function clampChannel(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (n < 0) return 0;
  if (n > 255) return 255;
  return n;
}

export function sToRgbFloat(S) {
  const s = clampS(S);
  let index = 0;
  while (index < SPECTRUM_STOPS.length - 2 && s > SPECTRUM_STOPS[index + 1].s) {
    index += 1;
  }
  const a = SPECTRUM_STOPS[index];
  const b = SPECTRUM_STOPS[index + 1];
  const span = b.s - a.s;
  const t = span > 0 ? (s - a.s) / span : 0;
  return {
    r: (a.r + (b.r - a.r) * t) / 255,
    g: (a.g + (b.g - a.g) * t) / 255,
    b: (a.b + (b.b - a.b) * t) / 255
  };
}

export function sToRgb255(S) {
  const c = sToRgbFloat(S);
  return {
    r: Math.round(c.r * 255),
    g: Math.round(c.g * 255),
    b: Math.round(c.b * 255)
  };
}

let searchGrid = null;

function getSearchGrid() {
  if (searchGrid !== null) return searchGrid;
  const grid = new Array(GRID_STEPS + 1);
  for (let i = 0; i <= GRID_STEPS; i += 1) {
    const s = i / GRID_STEPS;
    const c = sToRgb255(s);
    grid[i] = { s, r: c.r, g: c.g, b: c.b };
  }
  searchGrid = grid;
  return searchGrid;
}

export function rgbToS(r, g, b) {
  const grid = getSearchGrid();
  const rr = clampChannel(r);
  const gg = clampChannel(g);
  const bb = clampChannel(b);
  let bestS = 0;
  let bestDistance = Infinity;
  for (let i = 0; i <= GRID_STEPS; i += 1) {
    const entry = grid[i];
    const dr = entry.r - rr;
    const dg = entry.g - gg;
    const db = entry.b - bb;
    const distance = dr * dr + dg * dg + db * db;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestS = entry.s;
      if (distance === 0) break;
    }
  }
  return bestS;
}

export function gridLevels() {
  return GRID_STEPS + 1;
}

export function quantiseToGrid(S) {
  return Math.round(clampS(S) * GRID_STEPS) / GRID_STEPS;
}

export function inkAmounts(S) {
  const c = sToRgbFloat(S);
  return {
    yellow: 1 - c.b,
    magenta: 1 - c.g,
    cyan: 1 - c.r
  };
}