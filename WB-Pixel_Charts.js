/*
  Copyright (c) 2026 Mohammed Haider Abduljabbar
  Licensed under the MIT License. See CODE-LICENSE.txt for details.
*/

import { t } from './WB-Pixel_I18n.js';

const MONO = "'IBM Plex Mono','Courier New',monospace";
const UI = "'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif";

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function niceTicks(min, max, count) {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) return [min];
  const span = max - min;
  const raw = span / Math.max(2, count);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-6; v += step) {
    out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  }
  return out;
}

function fmtNum(v, digits) {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a !== 0 && (a < 0.001 || a >= 100000)) return v.toExponential(1);
  return v.toFixed(digits);
}

function buildList(spec, W, H) {
  const L = [];
  const pad = spec.pad || { l: 56, r: 16, t: 14, b: 36 };
  const x0 = pad.l;
  const y0 = pad.t;
  const x1 = W - pad.r;
  const y1 = H - pad.b;
  const pw = Math.max(1, x1 - x0);
  const ph = Math.max(1, y1 - y0);
  const xd = spec.x;
  const yd = spec.y;
  const sx = (v) => x0 + ((v - xd.min) / (xd.max - xd.min || 1)) * pw;
  const sy = (v) => y1 - ((v - yd.min) / (yd.max - yd.min || 1)) * ph;

  L.push({ t: 'rect', x: x0, y: y0, w: pw, h: ph, fill: spec.plotFill || '#FCFDFE' });

  if (spec.bands) {
    for (const b of spec.bands) {
      const top = sy(Math.min(b.y1, yd.max));
      const bottom = sy(Math.max(b.y0, yd.min));
      if (bottom > top) L.push({ t: 'rect', x: x0, y: top, w: pw, h: bottom - top, fill: b.fill });
    }
  }

  if (spec.xBands) {
    for (const b of spec.xBands) {
      const left = sx(Math.max(b.x0, xd.min));
      const right = sx(Math.min(b.x1, xd.max));
      if (right > left) L.push({ t: 'rect', x: left, y: y0, w: right - left, h: ph, fill: b.fill });
    }
  }

  const xt = spec.xTicks || niceTicks(xd.min, xd.max, spec.xCount || 6);
  const yt = spec.yTicks || niceTicks(yd.min, yd.max, spec.yCount || 5);
  const grid = spec.grid || '#E7ECF4';

  for (const v of xt) {
    const px = sx(v);
    if (px < x0 - 0.5 || px > x1 + 0.5) continue;
    L.push({ t: 'line', x1: px, y1: y0, x2: px, y2: y1, stroke: grid, w: 1 });
    L.push({ t: 'line', x1: px, y1: y1, x2: px, y2: y1 + 4, stroke: '#B7C2D4', w: 1 });
    L.push({
      t: 'text',
      x: px,
      y: y1 + 16,
      s: spec.xFmt ? spec.xFmt(v) : fmtNum(v, spec.xDigits === undefined ? 2 : spec.xDigits),
      fill: '#7C8AA3',
      size: 9.5,
      align: 'center',
      font: MONO
    });
  }

  for (const v of yt) {
    const py = sy(v);
    if (py < y0 - 0.5 || py > y1 + 0.5) continue;
    L.push({ t: 'line', x1: x0, y1: py, x2: x1, y2: py, stroke: grid, w: 1 });
    L.push({ t: 'line', x1: x0 - 4, y1: py, x2: x0, y2: py, stroke: '#B7C2D4', w: 1 });
    L.push({
      t: 'text',
      x: x0 - 7,
      y: py + 3.2,
      s: spec.yFmt ? spec.yFmt(v) : fmtNum(v, spec.yDigits === undefined ? 2 : spec.yDigits),
      fill: '#7C8AA3',
      size: 9.5,
      align: 'end',
      font: MONO
    });
  }

  L.push({ t: 'rect', x: x0, y: y0, w: pw, h: ph, stroke: '#C9D3E4', w2: 1 });

  if (spec.hlines) {
    for (const h of spec.hlines) {
      const py = sy(h.y);
      if (py < y0 || py > y1) continue;
      L.push({ t: 'line', x1: x0, y1: py, x2: x1, y2: py, stroke: h.color, w: 1.3, dash: h.dash || [5, 4] });
      if (h.label) L.push({ t: 'text', x: x1 - 5, y: py - 5, s: h.label, fill: h.color, size: 9, align: 'end', font: MONO });
    }
  }

  if (spec.vlines) {
    for (const v of spec.vlines) {
      const px = sx(v.x);
      if (px < x0 || px > x1) continue;
      L.push({ t: 'line', x1: px, y1: y0, x2: px, y2: y1, stroke: v.color, w: 1.3, dash: v.dash || [5, 4] });
      if (v.label) L.push({ t: 'text', x: px + 5, y: y0 + 12, s: v.label, fill: v.color, size: 9, align: 'start', font: MONO });
    }
  }

  if (spec.bars) {
    for (const b of spec.bars) {
      const bx = sx(b.x0);
      const bw = Math.max(1, sx(b.x1) - bx - 1);
      const by = sy(b.y);
      L.push({ t: 'rect', x: bx + 0.5, y: by, w: bw, h: Math.max(0, y1 - by), fill: b.fill });
    }
  }

  const series = spec.series || [];
  for (const s of series) {
    if (s.hidden || !s.pts || s.pts.length === 0) continue;
    const pts = [];
    for (const p of s.pts) {
      const px = sx(p[0]);
      const py = sy(p[1]);
      if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
      pts.push([px, py]);
    }
    if (!pts.length) continue;
    if (s.area) {
      L.push({ t: 'poly', pts: [[pts[0][0], y1]].concat(pts, [[pts[pts.length - 1][0], y1]]), fill: s.area, close: true });
    }
    if (s.fill) L.push({ t: 'poly', pts, fill: s.fill, close: true });
    if (s.color) L.push({ t: 'poly', pts, stroke: s.color, w: s.width || 1.8, dash: s.dash, close: !!s.closed });
    if (s.markers) {
      const stride = Math.max(1, Math.floor(pts.length / s.markers));
      for (let i = 0; i < pts.length; i += stride) {
        L.push({ t: 'circle', x: pts[i][0], y: pts[i][1], r: 2.4, fill: '#fff', stroke: s.color, w: 1.4 });
      }
    }
  }

  if (spec.points) {
    for (const p of spec.points) {
      const px = sx(p.x);
      const py = sy(p.y);
      if (px < x0 || px > x1 || py < y0 || py > y1) continue;
      if (p.cross) {
        L.push({ t: 'line', x1: px - 7, y1: py, x2: px + 7, y2: py, stroke: p.color, w: 1.2 });
        L.push({ t: 'line', x1: px, y1: py - 7, x2: px, y2: py + 7, stroke: p.color, w: 1.2 });
      }
      L.push({ t: 'circle', x: px, y: py, r: p.r || 4, fill: p.fill || '#fff', stroke: p.color, w: 1.8 });
      if (p.label) L.push({ t: 'text', x: px + 8, y: p.below ? py + 15 : py - 7, s: p.label, fill: p.color, size: 9.5, align: 'start', font: MONO });
    }
  }

  if (spec.annotations) {
    for (const a of spec.annotations) {
      const px = sx(a.x);
      const py = sy(a.y);
      if (px < x0 - 24 || px > x1 + 24 || py < y0 - 12 || py > y1 + 12) continue;
      L.push({ t: 'text', x: px, y: py, s: a.text, fill: a.color || '#7C8AA3', size: a.size || 8.5, align: a.align || 'center', font: MONO });
    }
  }

  if (spec.xLabel) L.push({ t: 'text', x: (x0 + x1) / 2, y: H - 5, s: spec.xLabel, fill: '#48566F', size: 10, align: 'center', font: UI });
  if (spec.yLabel) L.push({ t: 'rot', x: 12, y: (y0 + y1) / 2, s: spec.yLabel, fill: '#48566F', size: 10, font: UI });

  if (spec.legend !== false && series.length) {
    let lx = x0 + 9;
    let ly = y0 + 13;
    for (const s of series) {
      if (s.hidden || !s.color) continue;
      const width = 26 + t(String(s.name)).length * 6.4;
      if (lx + width > x1 - 4 && lx > x0 + 9) {
        lx = x0 + 9;
        ly += 14;
      }
      L.push({ t: 'line', x1: lx, y1: ly - 3.5, x2: lx + 15, y2: ly - 3.5, stroke: s.color, w: 2.2, dash: s.dash });
      L.push({ t: 'text', x: lx + 19, y: ly, s: s.name, fill: '#48566F', size: 9.5, align: 'start', font: UI });
      lx += width;
    }
  }

  for (const p of L) if ((p.t === 'text' || p.t === 'rot') && p.s !== undefined) p.s = t(String(p.s));
  return { list: L, box: { x0, y0, x1, y1 }, sx, sy };
}

function drawCanvas(ctx, list, W, H, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const p of list) {
    if (p.t === 'rect') {
      if (p.fill) {
        ctx.fillStyle = p.fill;
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
      if (p.stroke) {
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = p.w2 || 1;
        ctx.setLineDash([]);
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
      }
    } else if (p.t === 'line') {
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = p.w || 1;
      ctx.setLineDash(p.dash || []);
      ctx.beginPath();
      ctx.moveTo(p.x1, p.y1);
      ctx.lineTo(p.x2, p.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (p.t === 'poly') {
      ctx.beginPath();
      ctx.moveTo(p.pts[0][0], p.pts[0][1]);
      for (let i = 1; i < p.pts.length; i += 1) ctx.lineTo(p.pts[i][0], p.pts[i][1]);
      if (p.close) ctx.closePath();
      if (p.fill) {
        ctx.fillStyle = p.fill;
        ctx.fill();
      }
      if (p.stroke) {
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = p.w || 1.5;
        ctx.setLineDash(p.dash || []);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (p.t === 'circle') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      if (p.fill) {
        ctx.fillStyle = p.fill;
        ctx.fill();
      }
      if (p.stroke) {
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = p.w || 1;
        ctx.stroke();
      }
    } else if (p.t === 'text') {
      ctx.fillStyle = p.fill;
      ctx.font = p.size + 'px ' + (p.font || MONO);
      ctx.textAlign = p.align === 'center' ? 'center' : p.align === 'end' ? 'right' : 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(p.s, p.x, p.y);
    } else if (p.t === 'rot') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = p.fill;
      ctx.font = p.size + 'px ' + (p.font || MONO);
      ctx.textAlign = 'center';
      ctx.fillText(p.s, 0, 0);
      ctx.restore();
    }
  }
}

function toSVG(list, W, H, title) {
  const out = [];
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
  out.push('<title>' + esc(title || 'WB-Pixel figure') + '</title>');
  out.push('<rect width="' + W + '" height="' + H + '" fill="#ffffff"/>');
  for (const p of list) {
    if (p.t === 'rect') {
      out.push('<rect x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" width="' + p.w.toFixed(2) + '" height="' + p.h.toFixed(2) + '" fill="' + (p.fill || 'none') + '"' + (p.stroke ? ' stroke="' + p.stroke + '" stroke-width="' + (p.w2 || 1) + '"' : '') + '/>');
    } else if (p.t === 'line') {
      out.push('<line x1="' + p.x1.toFixed(2) + '" y1="' + p.y1.toFixed(2) + '" x2="' + p.x2.toFixed(2) + '" y2="' + p.y2.toFixed(2) + '" stroke="' + p.stroke + '" stroke-width="' + (p.w || 1) + '"' + (p.dash ? ' stroke-dasharray="' + p.dash.join(' ') + '"' : '') + '/>');
    } else if (p.t === 'poly') {
      const d = p.pts.map((q) => q[0].toFixed(2) + ',' + q[1].toFixed(2)).join(' ');
      out.push('<polyline points="' + d + '" fill="' + (p.fill || 'none') + '"' + (p.stroke ? ' stroke="' + p.stroke + '" stroke-width="' + (p.w || 1.5) + '"' : '') + (p.dash ? ' stroke-dasharray="' + p.dash.join(' ') + '"' : '') + ' stroke-linejoin="round"/>');
    } else if (p.t === 'circle') {
      out.push('<circle cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="' + p.r + '" fill="' + (p.fill || 'none') + '"' + (p.stroke ? ' stroke="' + p.stroke + '" stroke-width="' + (p.w || 1) + '"' : '') + '/>');
    } else if (p.t === 'text') {
      const anchor = p.align === 'center' ? 'middle' : p.align === 'end' ? 'end' : 'start';
      out.push('<text x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" fill="' + p.fill + '" font-size="' + p.size + '" text-anchor="' + anchor + '" font-family="' + esc(p.font || MONO) + '">' + esc(p.s) + '</text>');
    } else if (p.t === 'rot') {
      out.push('<text x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" fill="' + p.fill + '" font-size="' + p.size + '" text-anchor="middle" font-family="' + esc(p.font || MONO) + '" transform="rotate(-90 ' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ')">' + esc(p.s) + '</text>');
    }
  }
  out.push('</svg>');
  return out.join('');
}

export class Plot {
  constructor(canvas, spec) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.spec = spec || null;
    this.hover = null;
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.box = null;
    this.onMove = (e) => {
      if (!this.spec || !this.box) return;
      const r = this.canvas.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      if (px < this.box.x0 || px > this.box.x1 || py < this.box.y0 || py > this.box.y1) {
        if (this.hover) {
          this.hover = null;
          this.render();
        }
        return;
      }
      const series = (this.spec.series || []).find((q) => !q.hidden && q.pts && q.pts.length && q.color);
      if (!series) return;
      const xv = this.spec.x.min + ((px - this.box.x0) / (this.box.x1 - this.box.x0)) * (this.spec.x.max - this.spec.x.min);
      let best = series.pts[0];
      let bd = Infinity;
      for (const p of series.pts) {
        const d = Math.abs(p[0] - xv);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      this.hover = { x: best[0], y: best[1], color: series.color };
      this.render();
    };
    this.onLeave = () => {
      if (this.hover) {
        this.hover = null;
        this.render();
      }
    };
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerleave', this.onLeave);
  }

  setSpec(spec) {
    this.spec = spec;
    this.hover = null;
    this.render();
  }

  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w < 4 || h < 4) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.w !== w || this.h !== h || this.dpr !== dpr) {
      this.w = w;
      this.h = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      return true;
    }
    return false;
  }

  render() {
    if (!this.spec) return;
    this.resize();
    if (this.w < 4) return;
    const built = buildList(this.spec, this.w, this.h);
    this.box = built.box;
    const list = built.list.slice();
    if (this.hover) {
      const px = built.sx(this.hover.x);
      const py = built.sy(this.hover.y);
      list.push({ t: 'line', x1: px, y1: built.box.y0, x2: px, y2: built.box.y1, stroke: '#0D1526', w: 1, dash: [3, 3] });
      list.push({ t: 'circle', x: px, y: py, r: 3.6, fill: this.hover.color, stroke: '#fff', w: 1.6 });
      const label = this.hover.x.toFixed(3) + ' → ' + this.hover.y.toFixed(3);
      const bw = label.length * 6.1 + 14;
      const bx = Math.min(Math.max(px - bw / 2, built.box.x0 + 2), built.box.x1 - bw - 2);
      list.push({ t: 'rect', x: bx, y: built.box.y0 + 3, w: bw, h: 18, fill: 'rgba(13,21,38,.93)' });
      list.push({ t: 'text', x: bx + bw / 2, y: built.box.y0 + 16, s: label, fill: '#fff', size: 9.5, align: 'center', font: MONO });
    }
    drawCanvas(this.ctx, list, this.w, this.h, this.dpr);
  }

  png() {
    this.render();
    return this.canvas.toDataURL('image/png');
  }

  svg() {
    if (!this.spec) return '';
    const w = this.w || 640;
    const h = this.h || 320;
    return toSVG(buildList(this.spec, w, h).list, w, h, this.spec.title);
  }

  svgAt(w, h) {
    if (!this.spec) return '';
    return toSVG(buildList(this.spec, w, h).list, w, h, this.spec.title);
  }

  dispose() {
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
  }
}