// Canvas renderer v3 — two modes from one composition layer.
//  * painterly (clean=false): broken colour, clustered directional dabs, dry-brush
//    ink, directional tooth. Surfaces built from irregular strokes.
//  * digital  (clean=true):  smooth value/radial gradients, specular highlights,
//    ambient occlusion, rim light, crisp consistent outlines. Polished mobile-game
//    illustration look — detailed but never brushy or flat-vector.
// One coherent light (warm top-left key, cool violet-blue shadow) in both modes.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hex(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
export function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }
export function mixc(c1, c2, t) {
  const a = hex(c1), b = hex(c2);
  return ((a[0] + (b[0] - a[0]) * t) << 16) | ((a[1] + (b[1] - a[1]) * t) << 8) | ((a[2] + (b[2] - a[2]) * t)) | 0;
}
const WARM = 0xfff2a0;
const COOL = 0x2a2440; // shadows shift violet-blue, not black

export class Paint {
  constructor(ctx, seed = 7, clean = false) {
    this.g = ctx; this.r = mulberry32(seed); this.clean = clean;
  }
  rand() { return this.r(); }

  stroke(x0, y0, x1, y1, w, col, a = 0.6, bow = 0) {
    const g = this.g;
    g.lineCap = 'round';
    if (this.clean) {
      g.strokeStyle = rgba(col, Math.min(a, 0.95));
      g.lineWidth = w;
      g.beginPath(); g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2, x1, y1);
      g.stroke();
      return;
    }
    const mx = (x0 + x1) / 2 + (this.rand() - 0.5) * bow;
    const my = (y0 + y1) / 2 + (this.rand() - 0.5) * bow;
    g.strokeStyle = rgba(col, a);
    g.lineWidth = w;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
  }

  area(x, y, w, h, col, o = {}) {
    const g = this.g;
    const { dir = 'h', spacing = 7, jit = 0.16, alpha = 0.5, width = 9 } = o;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (this.clean) {
      const gs = g.createLinearGradient(0, y, 0, y + h);
      gs.addColorStop(0, rgba(mixc(col, COOL, 0.25), alpha));
      gs.addColorStop(0.5, rgba(col, alpha));
      gs.addColorStop(1, rgba(mixc(col, WARM, 0.2), alpha));
      g.fillStyle = gs; g.fillRect(x, y, w, h);
      g.restore();
      return;
    }
    const gs = g.createLinearGradient(0, y, 0, y + h);
    gs.addColorStop(0, rgba(mixc(col, COOL, 0.3), alpha * 0.9));
    gs.addColorStop(0.5, rgba(col, alpha * 0.9));
    gs.addColorStop(1, rgba(mixc(col, WARM, 0.22), alpha * 0.9));
    g.fillStyle = gs; g.fillRect(x, y, w, h);
    const baseAng = dir === 'v' ? Math.PI / 2 : dir === 'd' ? -Math.PI / 4 : 0;
    const n = Math.min(6000, Math.max(30, ((w * h) / (spacing * spacing)) * 1.2));
    const warm = mixc(col, WARM, 0.35), cool = mixc(col, COOL, 0.4);
    for (let i = 0; i < n; i++) {
      const dx = x + this.rand() * w, dy = y + this.rand() * h;
      const ang = baseAng + (this.rand() - 0.5) * 0.6;
      const len = 12 + this.rand() * 42;
      const r = this.rand();
      const c = r < 0.3 ? mixc(col, warm, this.rand() * jit)
        : r < 0.55 ? mixc(col, cool, this.rand() * jit)
          : mixc(col, this.rand() > 0.5 ? 0xffffff : 0x000000, this.rand() * jit);
      this.stroke(dx, dy, dx + Math.cos(ang) * len, dy + Math.sin(ang) * len, width * (0.5 + this.rand() * 0.9), c, alpha * (0.35 + this.rand() * 0.8), 2);
    }
    g.restore();
  }

  surface(x, y, w, h, col, o = {}) {
    const a = o.alpha ?? 0.5;
    this.area(x, y, w, h, col, o);
    this.area(x, y, w, h * 0.42, mixc(col, WARM, 0.32), { ...o, alpha: a * 0.4, jit: 0.12 });
    this.area(x, y + h * 0.58, w, h * 0.42, mixc(col, COOL, 0.42), { ...o, alpha: a * 0.4, jit: 0.12 });
  }

  disc(x, y, r, col, o = {}) {
    const g = this.g;
    const { jit = 0.16, alpha = 0.55, spacing = 7 } = o;
    g.save();
    if (this.clean) {
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
      const rg = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
      rg.addColorStop(0, rgba(mixc(col, 0xffffff, 0.35), Math.min(1, alpha + 0.2)));
      rg.addColorStop(0.6, rgba(col, alpha));
      rg.addColorStop(1, rgba(mixc(col, COOL, 0.45), alpha));
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      g.restore();
      return;
    }
    g.beginPath();
    const n = 18;
    let s = (x * 7 + y * 13) | 0;
    const pts = [];
    for (let i = 0; i < n; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const rr = r * (0.85 + 0.3 * (((s >> 7) % 100) / 100));
      const a = (i / n) * Math.PI * 2;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.clip();
    this.area(x - r, y - r, r * 2, r * 2, col, { dir: 'h', spacing, jit, alpha });
    this.area(x - r, y - r, r * 2, r * 0.8, mixc(col, WARM, 0.4), { dir: 'h', spacing, jit: 0.1, alpha: 0.25 });
    this.area(x - r, y + r * 0.4, r * 2, r * 0.7, mixc(col, COOL, 0.45), { dir: 'h', spacing, jit: 0.1, alpha: 0.25 });
    g.restore();
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI * (1.02 + i * 0.07);
      this.stroke(x + Math.cos(a0) * r * 0.88, y + Math.sin(a0) * r * 0.88,
        x + Math.cos(a0 + 0.14) * r * 0.88, y + Math.sin(a0 + 0.14) * r * 0.88,
        3, mixc(col, 0xffffff, 0.6), 0.5);
    }
  }

  contact(x, y, w, h, a = 0.34) {
    const g = this.g;
    const ox = x + w * 0.06, oy = y + h * 0.1;
    if (this.clean) {
      const rg = g.createRadialGradient(ox, oy, 1, ox, oy, Math.max(w, h) / 2);
      rg.addColorStop(0, rgba(COOL, a));
      rg.addColorStop(1, rgba(COOL, 0));
      g.fillStyle = rg;
      g.beginPath(); g.ellipse(ox, oy, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill();
      return;
    }
    g.fillStyle = rgba(COOL, a);
    g.beginPath(); g.ellipse(ox, oy, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = rgba(COOL, a * 0.6);
    g.beginPath(); g.ellipse(ox, oy, w / 3, h / 3, 0, 0, Math.PI * 2); g.fill();
  }

  light(x, y, r, col, a = 0.12) {
    const g = this.g;
    for (let i = 6; i > 0; i--) {
      g.fillStyle = rgba(col, a * (1 - i / 7) + a * 0.12);
      g.beginPath(); g.arc(x, y, (r * i) / 6, 0, Math.PI * 2); g.fill();
    }
  }

  haze(w, y0, y1, col = 0xdfeef7, a = 0.16) {
    const g = this.g;
    if (this.clean) {
      const gg = g.createLinearGradient(0, y0, 0, y1);
      gg.addColorStop(0, rgba(col, 0));
      gg.addColorStop(0.5, rgba(col, a));
      gg.addColorStop(1, rgba(col, 0));
      g.fillStyle = gg; g.fillRect(0, y0, w, y1 - y0);
      return;
    }
    this.area(0, y0, w, y1 - y0, col, { dir: 'h', spacing: 11, jit: 0.08, alpha: a, width: 16 });
  }

  tooth(w, h, a = 0.05, count = null) {
    const g = this.g;
    if (this.clean) {
      // fine digital grain (speckle), not brush strokes
      g.save();
      g.globalCompositeOperation = 'overlay';
      const n = count ?? (w * h) / 260;
      for (let i = 0; i < n; i++) {
        const x = this.rand() * w, y = this.rand() * h;
        g.fillStyle = rgba(this.rand() > 0.5 ? 0xffffff : 0x000000, a * (0.4 + this.rand() * 0.8));
        g.fillRect(x, y, 1.3, 1.3);
      }
      g.restore();
      return;
    }
    g.save();
    g.globalCompositeOperation = 'overlay';
    const n = count ?? (w * h) / 700;
    for (let i = 0; i < n; i++) {
      const x = this.rand() * w, y = this.rand() * h;
      g.strokeStyle = rgba(this.rand() > 0.5 ? 0xffffff : 0x000000, a * (0.5 + this.rand()));
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + this.rand() * 7, y + (this.rand() - 0.5) * 2); g.stroke();
    }
    g.restore();
  }

  inkCircle(x, y, r, col = 0x2a1c12, a = 0.5) {
    const g = this.g;
    if (this.clean) {
      g.strokeStyle = rgba(col, a); g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      return;
    }
    g.lineCap = 'round';
    const n = 26;
    for (let i = 0; i < n; i++) {
      if (this.rand() < 0.22) continue;
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.85) / n) * Math.PI * 2;
      const rr = r * (0.97 + this.rand() * 0.07);
      g.strokeStyle = rgba(col, a * (0.5 + this.rand() * 0.7));
      g.lineWidth = 1.5 + this.rand() * 2.5;
      g.beginPath();
      g.moveTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr);
      g.lineTo(x + Math.cos(a1) * rr, y + Math.sin(a1) * rr);
      g.stroke();
    }
  }
  inkLine(x0, y0, x1, y1, col = 0x2a1c12, a = 0.5, w = 3) {
    const g = this.g;
    if (this.clean) {
      g.lineCap = 'round';
      g.strokeStyle = rgba(col, a); g.lineWidth = w;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      return;
    }
    g.lineCap = 'round';
    const len = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(2, Math.floor(len / 14));
    for (let i = 0; i < steps; i++) {
      if (this.rand() < 0.15) continue;
      const t0 = i / steps, t1 = (i + 0.9) / steps;
      g.strokeStyle = rgba(col, a * (0.5 + this.rand() * 0.7));
      g.lineWidth = w * (0.6 + this.rand() * 0.8);
      g.beginPath();
      g.moveTo(x0 + (x1 - x0) * t0 + (this.rand() - 0.5) * 2, y0 + (y1 - y0) * t0 + (this.rand() - 0.5) * 2);
      g.lineTo(x0 + (x1 - x0) * t1 + (this.rand() - 0.5) * 2, y0 + (y1 - y0) * t1 + (this.rand() - 0.5) * 2);
      g.stroke();
    }
  }

  cel(x, y, r, col, line = 0x2a1c12, lw = 4) {
    const g = this.g;
    if (this.clean) {
      g.save();
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
      const rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r * 1.05);
      rg.addColorStop(0, rgba(mixc(col, 0xffffff, 0.45), 1));
      rg.addColorStop(0.45, rgba(col, 1));
      rg.addColorStop(1, rgba(mixc(col, COOL, 0.5), 1));
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
      g.fillStyle = rgba(COOL, 0.22);
      g.beginPath(); g.ellipse(x + r * 0.1, y + r * 0.62, r * 0.8, r * 0.34, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = rgba(0xffffff, 0.5);
      g.beginPath(); g.ellipse(x - r * 0.38, y - r * 0.45, r * 0.3, r * 0.16, -0.6, 0, Math.PI * 2); g.fill();
      g.restore();
      g.strokeStyle = rgba(line, 0.9); g.lineWidth = lw;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = rgba(mixc(col, 0xffffff, 0.7), 0.8); g.lineWidth = lw * 0.6;
      g.beginPath(); g.arc(x, y, r * 0.94, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
      return;
    }
    g.save();
    const n = 20;
    let s = (x * 7 + y * 13) | 0;
    const pts = [];
    for (let i = 0; i < n; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const rr = r * (0.94 + 0.1 * (((s >> 7) % 100) / 100));
      const a = (i / n) * Math.PI * 2;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.clip();
    g.fillStyle = rgba(mixc(col, COOL, 0.42), 1); g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = rgba(col, 1);
    g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 26; i++) {
      const dx = x + (this.rand() - 0.5) * r * 1.6, dy = y + (this.rand() - 0.5) * r * 1.6;
      const ang = -0.6 + (this.rand() - 0.5) * 0.5;
      const len = r * (0.3 + this.rand() * 0.5);
      this.stroke(dx, dy, dx + Math.cos(ang) * len, dy + Math.sin(ang) * len, r * 0.2,
        mixc(col, this.rand() > 0.5 ? 0xffffff : COOL, this.rand() * 0.18), 0.16, 2);
    }
    g.fillStyle = rgba(mixc(col, WARM, 0.5), 0.45);
    g.beginPath(); g.ellipse(x - r * 0.4, y - r * 0.45, r * 0.6, r * 0.4, -0.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = rgba(mixc(col, 0xffffff, 0.6), 0.8);
    g.beginPath(); g.ellipse(x - r * 0.42, y - r * 0.5, r * 0.26, r * 0.15, -0.6, 0, Math.PI * 2); g.fill();
    g.restore();
    this.inkCircle(x, y, r, line, 0.75);
  }

  celEllipse(x, y, rx, ry, col, line = 0x2a1c12, lw = 4) {
    const g = this.g;
    if (this.clean) {
      g.save();
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.clip();
      const rg = g.createRadialGradient(x - rx * 0.35, y - ry * 0.4, Math.min(rx, ry) * 0.15, x, y, Math.max(rx, ry));
      rg.addColorStop(0, rgba(mixc(col, 0xffffff, 0.4), 1));
      rg.addColorStop(0.5, rgba(col, 1));
      rg.addColorStop(1, rgba(mixc(col, COOL, 0.45), 1));
      g.fillStyle = rg; g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
      g.fillStyle = rgba(0xffffff, 0.45);
      g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.45, rx * 0.4, ry * 0.22, -0.5, 0, Math.PI * 2); g.fill();
      g.restore();
      g.strokeStyle = rgba(line, 0.9); g.lineWidth = lw;
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.stroke();
      return;
    }
    g.save();
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.clip();
    g.fillStyle = rgba(mixc(col, COOL, 0.42), 1); g.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    g.fillStyle = rgba(col, 1);
    g.beginPath(); g.ellipse(x - rx * 0.16, y - ry * 0.2, rx, ry, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 16; i++) {
      const dx = x + (this.rand() - 0.5) * rx * 1.6, dy = y + (this.rand() - 0.5) * ry * 1.6;
      const ang = (this.rand() - 0.5) * 0.6;
      const len = rx * (0.3 + this.rand() * 0.5);
      this.stroke(dx, dy, dx + Math.cos(ang) * len, dy + Math.sin(ang) * len, ry * 0.25,
        mixc(col, this.rand() > 0.5 ? 0xffffff : COOL, this.rand() * 0.18), 0.16, 2);
    }
    g.fillStyle = rgba(mixc(col, WARM, 0.5), 0.45);
    g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.45, rx * 0.6, ry * 0.4, -0.5, 0, Math.PI * 2); g.fill();
    g.restore();
    const n = 24;
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      if (this.rand() < 0.18) continue;
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.85) / n) * Math.PI * 2;
      const jr = 1 + (this.rand() - 0.5) * 0.06;
      g.strokeStyle = rgba(line, 0.75 * (0.5 + this.rand() * 0.7));
      g.lineWidth = lw * (0.6 + this.rand() * 0.8);
      g.beginPath();
      g.moveTo(x + Math.cos(a0) * rx * jr, y + Math.sin(a0) * ry * jr);
      g.lineTo(x + Math.cos(a1) * rx * jr, y + Math.sin(a1) * ry * jr);
      g.stroke();
    }
  }

  wash(x, y, r, col, a = 0.3) {
    const g = this.g;
    if (this.clean) {
      const rg = g.createRadialGradient(x, y, 1, x, y, r);
      rg.addColorStop(0, rgba(col, a));
      rg.addColorStop(1, rgba(col, 0));
      g.fillStyle = rg;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      return;
    }
    g.save();
    g.beginPath();
    const n = 16;
    let s = (x * 7 + y * 13) | 0;
    const pts = [];
    for (let i = 0; i < n; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const rr = r * (0.7 + 0.5 * (((s >> 7) % 100) / 100));
      const ang = (i / n) * Math.PI * 2;
      pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr]);
    }
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); g.clip();
    for (let i = 0; i < 60; i++) {
      const dx = x + (this.rand() - 0.5) * r * 1.6, dy = y + (this.rand() - 0.5) * r * 1.6;
      const ang = this.rand() * Math.PI;
      const len = 10 + this.rand() * 30;
      this.stroke(dx, dy, dx + Math.cos(ang) * len, dy + Math.sin(ang) * len, 6 + this.rand() * 8,
        mixc(col, this.rand() > 0.5 ? 0xffffff : col, this.rand() * 0.3), a * (0.4 + this.rand() * 0.6), 2);
    }
    g.restore();
  }

  /** Single continuous tapered limb (stadium with two radii): one silhouette,
   *  one outline — so arms/legs/tail read as one form, not stacked circles.
   *  Optional `bands` = t-positions for perpendicular dark rings (tail). */
  capsule(x0, y0, x1, y1, r0, r1, col, line = 0x2a1c12, lw = 4, bands = null) {
    const g = this.g;
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const path = () => {
      g.beginPath();
      g.arc(x0, y0, r0, ang + Math.PI / 2, ang + Math.PI * 1.5);
      g.arc(x1, y1, r1, ang - Math.PI / 2, ang + Math.PI / 2);
      g.closePath();
    };
    g.save();
    path(); g.clip();
    const xs = Math.min(x0 - r0, x1 - r1) - 4, ys = Math.min(y0 - r0, y1 - r1) - 4;
    const xe = Math.max(x0 + r0, x1 + r1) + 4, ye = Math.max(y0 + r0, y1 + r1) + 4;
    const lg = g.createLinearGradient(xs, ys, xe, ye);
    lg.addColorStop(0, rgba(mixc(col, 0xffffff, this.clean ? 0.4 : 0.3), 1));
    lg.addColorStop(0.5, rgba(col, 1));
    lg.addColorStop(1, rgba(mixc(col, COOL, 0.5), 1));
    g.fillStyle = lg; g.fillRect(xs, ys, xe - xs, ye - ys);
    if (bands) {
      g.fillStyle = rgba(0x5f5f5f, 0.9);
      for (const t of bands) {
        const cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t;
        const r = r0 + (r1 - r0) * t;
        g.save(); g.translate(cx, cy); g.rotate(ang + Math.PI / 2);
        g.fillRect(-r, -r * 0.18, r * 2, r * 0.36);
        g.restore();
      }
    }
    g.restore();
    path();
    g.strokeStyle = rgba(line, this.clean ? 0.9 : 0.7); g.lineWidth = lw; g.lineJoin = 'round';
    g.stroke();
  }

  celBox(x, y, w, h, col, r = 8, line = 0x2a1c12, lw = 4) {
    const g = this.g;
    if (this.clean) {
      g.save();
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
      g.clip();
      const vg = g.createLinearGradient(x, y, x, y + h);
      vg.addColorStop(0, rgba(mixc(col, 0xffffff, 0.28), 1));
      vg.addColorStop(0.4, rgba(col, 1));
      vg.addColorStop(1, rgba(mixc(col, COOL, 0.45), 1));
      g.fillStyle = vg; g.fillRect(x, y, w, h);
      const hg = g.createLinearGradient(0, y, 0, y + h * 0.3);
      hg.addColorStop(0, rgba(0xffffff, 0.35)); hg.addColorStop(1, rgba(0xffffff, 0));
      g.fillStyle = hg; g.fillRect(x, y, w, h * 0.3);
      const ag = g.createLinearGradient(0, y + h * 0.7, 0, y + h);
      ag.addColorStop(0, rgba(COOL, 0)); ag.addColorStop(1, rgba(COOL, 0.3));
      g.fillStyle = ag; g.fillRect(x, y + h * 0.7, w, h * 0.3);
      g.restore();
      g.strokeStyle = rgba(line, 0.9); g.lineWidth = lw;
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
      g.stroke();
      return;
    }
    const j = () => (this.rand() - 0.5) * 5;
    g.save();
    g.beginPath();
    g.moveTo(x + r + j(), y + j());
    g.lineTo(x + w - r + j(), y + j());
    g.quadraticCurveTo(x + w + j(), y + j(), x + w + j(), y + r + j());
    g.lineTo(x + w + j(), y + h - r + j());
    g.quadraticCurveTo(x + w + j(), y + h + j(), x + w - r + j(), y + h + j());
    g.lineTo(x + r + j(), y + h + j());
    g.quadraticCurveTo(x + j(), y + h + j(), x + j(), y + h - r + j());
    g.lineTo(x + j(), y + r + j());
    g.quadraticCurveTo(x + j(), y + j(), x + r + j(), y + j());
    g.closePath();
    g.clip();
    g.fillStyle = rgba(mixc(col, COOL, 0.42), 1); g.fillRect(x - 6, y - 6, w + 12, h + 12);
    g.fillStyle = rgba(col, 1); g.fillRect(x - 4, y - 4, w - w * 0.14, h - h * 0.14);
    const n = Math.min(120, Math.max(20, (w * h) / 900));
    for (let i = 0; i < n; i++) {
      const dx = x + this.rand() * w, dy = y + this.rand() * h;
      const ang = (this.rand() - 0.5) * 0.6;
      const len = 10 + this.rand() * 26;
      this.stroke(dx, dy, dx + Math.cos(ang) * len, dy + Math.sin(ang) * len, 5 + this.rand() * 5,
        mixc(col, this.rand() > 0.5 ? 0xffffff : COOL, this.rand() * 0.16), 0.15, 2);
    }
    g.fillStyle = rgba(mixc(col, WARM, 0.45), 0.4);
    g.fillRect(x, y, w, h * 0.35);
    g.restore();
    this.inkRect(x, y, w, h, line, 0.7, lw);
  }

  inkRect(x, y, w, h, col = 0x2a1c12, a = 0.7, lw = 4) {
    const g = this.g;
    if (this.clean) {
      g.strokeStyle = rgba(col, a); g.lineWidth = lw; g.lineJoin = 'round';
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, w, h, Math.min(8, w / 4, h / 4)); else g.rect(x, y, w, h);
      g.stroke();
      return;
    }
    g.lineCap = 'round';
    const seg = (x0, y0, x1, y1) => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(2, Math.floor(len / 16));
      for (let i = 0; i < steps; i++) {
        if (this.rand() < 0.15) continue;
        const t0 = i / steps, t1 = (i + 0.9) / steps;
        g.strokeStyle = rgba(col, a * (0.5 + this.rand() * 0.7));
        g.lineWidth = lw * (0.6 + this.rand() * 0.8);
        g.beginPath();
        g.moveTo(x0 + (x1 - x0) * t0 + (this.rand() - 0.5) * 2, y0 + (y1 - y0) * t0 + (this.rand() - 0.5) * 2);
        g.lineTo(x0 + (x1 - x0) * t1 + (this.rand() - 0.5) * 2, y0 + (y1 - y0) * t1 + (this.rand() - 0.5) * 2);
        g.stroke();
      }
    };
    seg(x, y, x + w, y); seg(x + w, y, x + w, y + h); seg(x + w, y + h, x, y + h); seg(x, y + h, x, y);
  }

  text(str, x, y, size, col, align = 'center', font = '"Arial Black","Verdana",sans-serif') {
    const g = this.g;
    g.fillStyle = rgba(col, 1);
    g.font = `900 ${size}px ${font}`;
    g.textAlign = align; g.textBaseline = 'middle';
    g.fillText(str, x, y);
  }

  plaque(x, y, w, h, str, col = 0x8a5a33) {
    this.celBox(x, y, w, h, col, 10, 0x2a1c12, 5);
    const size = Math.min(h * 0.5, 32);
    this.text(str, x + w / 2 + 2, y + h / 2 + 4, size, 0x2a1c12);
    this.text(str, x + w / 2, y + h / 2 + 2, size, 0xfff2d0);
    for (let i = 0; i < 3; i++) this.inkLine(x + 8, y + 6 + i * (h / 3), x + w - 8, y + 8 + i * (h / 3), 0x6d4c41, 0.3, 2);
  }

  bubble(x, y, w, h, tx, ty, str) {
    const g = this.g;
    g.fillStyle = rgba(0xffffff, 1);
    g.strokeStyle = rgba(0x2a1c12, 1); g.lineWidth = 4;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, 14); else g.rect(x, y, w, h);
    g.fill(); g.stroke();
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - 18, ty - 26); g.lineTo(tx + 6, ty - 26); g.closePath();
    g.fillStyle = rgba(0xffffff, 1); g.fill(); g.stroke();
    g.fillStyle = rgba(0xffffff, 1); g.fillRect(tx - 16, ty - 30, 20, 8);
    this.text(str, x + w / 2, y + h / 2, Math.min(19, h * 0.34), 0x2a1c12);
  }
}
