// Scene backdrop art for the standalone mocks — DETAILED COMIC PERSPECTIVE pass:
// warm pulp palette, but drawn like a comic panel: bold ink outlines, one-point
// perspective geometry (converging floors, 3D prop boxes), cross-hatched shading,
// halftone dot gradients, and strong value contrast.
// Each fn takes a Graphics-like object + design size (720x1560).

const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t) {
  const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
  const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
  return ((lerp(r1, r2, t) << 16) | (lerp(g1, g2, t) << 8) | lerp(b1, b2, t)) | 0;
}
const INK = 0x141414;

export function vBands(g, x, y, w, h, top, bottom, n = 10) {
  const bh = h / n;
  for (let i = 0; i < n; i++) { g.fillStyle(mix(top, bottom, i / (n - 1)), 1); g.fillRect(x, y + i * bh, w, bh + 1); }
}
export function glow(g, x, y, r, color, alpha = 0.22) { g.fillStyle(color, alpha); g.fillCircle(x, y, r); }
export function shadow(g, x, y, w, h, alpha = 0.3) { g.fillStyle(0x000000, alpha); g.fillEllipse(x, y, w, h); }

// --- comic kit ---
/** 45-degree cross-hatch clipped to a rect. */
export function hatch(g, x, y, w, h, s = 9, alpha = 0.22, color = INK) {
  g.lineStyle(1, color, alpha);
  for (let o = -h; o < w; o += s) {
    const x0 = x + Math.max(o, 0);
    const y0 = y + Math.min(Math.max(-o, 0), h);
    const x1 = x + Math.min(o + h, w);
    const y1 = y + Math.min(Math.max(Math.min(o + h, w) - o, 0), h);
    g.lineBetween(x0, y0, x1, y1);
  }
}
/** Halftone dot gradient (denser toward one edge). */
export function halftone(g, x, y, w, h, r, step, alpha, color = INK, fade = 'down') {
  g.fillStyle(color, alpha);
  let row = 0;
  for (let yy = y; yy < y + h; yy += step, row++) {
    const t = (yy - y) / h;
    const rr = fade === 'down' ? r * (1 - t) : r * t;
    if (rr <= 0.3) continue;
    for (let xx = x + (row % 2 ? step / 2 : 0); xx < x + w; xx += step) g.fillCircle(xx, yy, rr);
  }
}
/** A perspective box: front face + top + right side, inked. */
export function box3d(g, x, y, w, h, d, front, top, side) {
  g.fillStyle(top, 1);
  g.fillTriangle(x, y, x + w, y, x + w + d, y - d);
  g.fillTriangle(x, y, x + w + d, y - d, x + d, y - d);
  g.fillStyle(side, 1);
  g.fillTriangle(x + w, y, x + w + d, y - d, x + w + d, y + h - d);
  g.fillTriangle(x + w, y, x + w + d, y + h - d, x + w, y + h);
  g.fillStyle(front, 1);
  g.fillRect(x, y, w, h);
  g.lineStyle(3, INK, 0.9);
  g.lineBetween(x, y, x + w, y);
  g.lineBetween(x, y, x, y + h);
  g.lineBetween(x, y + h, x + w, y + h);
  g.lineBetween(x + w, y, x + w, y + h);
  g.lineBetween(x, y, x + d, y - d);
  g.lineBetween(x + w, y, x + w + d, y - d);
  g.lineBetween(x + d, y - d, x + w + d, y - d);
  g.lineBetween(x + w + d, y - d, x + w + d, y + h - d);
  g.lineBetween(x + w, y + h, x + w + d, y + h - d);
}
/** Converging floor toward a vanishing point. */
export function perspFloor(g, w, h, yTop, vpx, vpy, base, seam) {
  vBands(g, 0, yTop, w, h - yTop, mix(base, 0x000000, 0.4), base, 6);
  g.lineStyle(2, seam, 0.8);
  for (let i = -4; i <= 4; i++) g.lineBetween(vpx + i * (w / 5), h, vpx + i * (w / 40), yTop);
  for (let k = 1; k <= 4; k++) {
    const t = k / 5;
    const y = vpy + (h - vpy) * t * t;
    if (y < yTop) continue;
    g.lineBetween(0, y, w, y);
  }
}
export function inkRect(g, x, y, w, h, lw = 3) { g.lineStyle(lw, INK, 0.9); g.strokeRect(x, y, w, h); }
export function stars(g, w, hTop, n) {
  g.fillStyle(0xffffff, 0.85);
  for (let i = 0; i < n; i++) g.fillCircle((i * 97) % w, 14 + ((i * 53) % hTop), 1.6);
}
export function plankWall(g, x, y, w, h, base, line, step = 56) {
  vBands(g, x, y, w, h, mix(base, 0x000000, 0.35), base, 8);
  g.lineStyle(2, line, 0.8);
  for (let yy = y + step; yy < y + h; yy += step) g.lineBetween(x, yy, x + w, yy);
  g.lineStyle(1, line, 0.45);
  for (let i = 0; i < 16; i++) { const yy = y + (((i * 89) % h) + 6); const xx = x + ((i * 137) % (w - 120)); g.lineBetween(xx, yy, xx + 90, yy); }
  g.fillStyle(line, 0.9);
  for (let i = 0; i < 7; i++) g.fillCircle(x + ((i * 137) % w), y + ((i * 211) % h), 4);
  hatch(g, x, y + h * 0.7, w, h * 0.3, 10, 0.12);
}

// --- scenes ---
export function shopBG(g, w, h) {
  const vpx = w / 2, vpy = h * 0.42;
  vBands(g, 0, 0, w, 210, 0x06121c, 0x14465a, 8);
  stars(g, w, 150, 40);
  halftone(g, 0, 0, w, 210, 3, 12, 0.15, 0x0b2733, 'up');
  glow(g, w - 70, 74, 46, 0xf5f0e1, 0.3);
  g.fillStyle(0xf5f0e1, 1); g.fillCircle(w - 70, 74, 24);
  g.lineStyle(3, INK, 0.9); g.strokeCircle(w - 70, 74, 24);
  g.fillStyle(0xd9cfae, 0.6); g.fillCircle(w - 78, 68, 6); g.fillCircle(w - 62, 82, 4);
  plankWall(g, 0, 180, w, h - 180, 0x5d4037, 0x4e342e, 56);
  glow(g, w / 2, 320, 230, 0xffb74d, 0.1);
  // awning with perspective scallops + ink
  g.fillStyle(0x000000, 0.35); g.fillRect(0, 138, w, 24);
  for (let x = 0; x < w; x += 60) {
    const col = (x / 60) % 2 ? 0xf5f0e1 : 0xd8433b;
    g.fillStyle(col, 1); g.fillRect(x, 0, 60, 104);
    hatch(g, x + 44, 0, 16, 104, 6, 0.15);
    g.fillTriangle(x, 104, x + 60, 104, x + 30, 138);
    g.lineStyle(3, INK, 0.9);
    g.lineBetween(x, 104, x + 30, 138); g.lineBetween(x + 30, 138, x + 60, 104);
  }
  g.lineStyle(3, INK, 0.9); g.lineBetween(0, 104, w, 104);
  // drooping string lights, inked bulbs
  g.lineStyle(2, INK, 0.9);
  g.beginPath(); g.moveTo(0, 150);
  for (let x = 0; x <= w; x += 32) g.lineTo(x, 154 + Math.sin(x / 90) * 6);
  g.strokePath();
  for (let x = 24; x < w; x += 64) {
    const y = 156 + Math.sin(x / 90) * 6;
    glow(g, x, y, 12, 0xffd700, 0.3);
    g.fillStyle(0xffd700, 1); g.fillCircle(x, y, 5);
    g.lineStyle(2, INK, 0.9); g.strokeCircle(x, y, 5);
  }
  // shelf as perspective plank + inked jars
  shadow(g, w / 2, 322, w - 80, 12, 0.35);
  box3d(g, 36, 300, w - 72, 12, 10, 0x4e342e, 0x6d4c41, 0x3e2723);
  const jarAt = (jx, jr, body) => {
    shadow(g, jx, 300, jr * 2, 6, 0.3);
    g.fillStyle(body, 0.95); g.fillCircle(jx, 300 - jr, jr);
    g.lineStyle(3, INK, 0.9); g.strokeCircle(jx, 300 - jr, jr);
    g.fillStyle(0x4e342e, 1); g.fillRect(jx - jr * 0.7, 300 - jr * 2 - 4, jr * 1.4, 6);
    inkRect(g, jx - jr * 0.7, 300 - jr * 2 - 4, jr * 1.4, 6, 2);
    g.fillStyle(0xffffff, 0.6); g.fillCircle(jx - jr * 0.3, 300 - jr * 1.3, jr * 0.28);
    hatch(g, jx + jr * 0.2, 300 - jr * 1.6, jr * 0.8, jr * 1.2, 5, 0.25);
  };
  jarAt(90, 15, 0xffd700); jarAt(140, 13, 0x9fd8cb); jarAt(186, 15, 0xd8433b);
  // popcorn machine: 3D box + glass + kernels
  shadow(g, w - 105, 306, 100, 10, 0.35);
  box3d(g, w - 150, 240, 90, 60, 14, 0xd8433b, 0xe85a50, 0x9e2f2a);
  g.fillStyle(0x9fd8cb, 0.4); g.fillRect(w - 142, 248, 74, 38);
  inkRect(g, w - 142, 248, 74, 38, 2);
  g.fillStyle(0xfff8e1, 1);
  for (let i = 0; i < 8; i++) g.fillCircle(w - 134 + (i % 4) * 18, 262 + Math.floor(i / 4) * 12, 5);
  hatch(g, w - 142, 268, 74, 18, 6, 0.2);
  // menu board inked
  shadow(g, 85, 300, 96, 8, 0.3);
  box3d(g, 40, 236, 90, 58, 10, 0x263238, 0x37474f, 0x1b262c);
  g.lineStyle(2, 0xf5f0e1, 0.8);
  for (let i = 0; i < 3; i++) g.lineBetween(50, 250 + i * 14, 120, 250 + i * 14);
  // counter: perspective top + front with panels + hatch
  g.fillStyle(0x8d6e63, 1); g.fillRect(0, h - 262, w, 14);
  g.lineStyle(3, INK, 0.9); g.lineBetween(0, h - 262, w, h - 262);
  vBands(g, 0, h - 248, w, 112, 0x6d4c41, 0x4e342e, 6);
  glow(g, w / 2, h - 252, 190, 0xffb74d, 0.12);
  g.lineStyle(2, INK, 0.55);
  for (let x = 40; x < w; x += 80) { g.strokeRect(x, h - 240, 60, 96); hatch(g, x, h - 240, 60, 96, 12, 0.1); }
  shadow(g, w - 100, h - 258, 60, 8, 0.35);
  g.fillStyle(0xd8433b, 1); g.fillTriangle(w - 120, h - 258, w - 80, h - 258, w - 88, h - 300);
  g.lineStyle(3, INK, 0.9); g.lineBetween(w - 120, h - 258, w - 88, h - 300); g.lineBetween(w - 88, h - 300, w - 80, h - 258);
  g.fillStyle(0xfff8e1, 1);
  for (let i = 0; i < 5; i++) g.fillCircle(w - 112 + i * 7, h - 302 - (i % 2) * 6, 6);
  shadow(g, w - 47, h - 258, 34, 6, 0.35);
  g.fillStyle(0x9fd8cb, 1); g.fillRect(w - 60, h - 296, 26, 38);
  inkRect(g, w - 60, h - 296, 26, 38, 2);
  // Rascal, inked + hatched
  glow(g, 96, h - 286, 46, 0xffd700, 0.12);
  shadow(g, 96, h - 252, 70, 16, 0.4);
  g.fillStyle(0x9e9e9e, 1); g.fillCircle(96, h - 286, 30);
  g.fillTriangle(74, h - 306, 88, h - 322, 96, h - 300);
  g.fillTriangle(118, h - 306, 104, h - 322, 96, h - 300);
  g.lineStyle(3, INK, 0.9); g.strokeCircle(96, h - 286, 30);
  g.fillStyle(0x212121, 1); g.fillRect(76, h - 296, 40, 14);
  g.fillStyle(0xffd700, 1); g.fillCircle(86, h - 290, 4); g.fillCircle(106, h - 290, 4);
  g.fillStyle(0x212121, 1); g.fillCircle(96, h - 278, 4);
  hatch(g, 104, h - 300, 20, 28, 5, 0.25);
  g.fillStyle(0xf5f0e1, 1); g.fillRect(80, h - 332, 32, 12);
  g.fillTriangle(80, h - 332, 112, h - 332, 96, h - 348);
  inkRect(g, 80, h - 332, 32, 12, 2);
  g.fillStyle(0x757575, 1); g.fillCircle(70, h - 260, 9); g.fillCircle(122, h - 260, 9);
  g.lineStyle(2, INK, 0.8); g.strokeCircle(70, h - 260, 9); g.strokeCircle(122, h - 260, 9);
  // perspective pavement + foreground rail
  perspFloor(g, w, h, h - 120, vpx, vpy, 0x37474f, 0x263238);
  halftone(g, 0, h - 120, w, 120, 3, 12, 0.12);
  box3d(g, -10, h - 96, w + 20, 96, 16, 0x4e342e, 0x6d4c41, 0x3e2723);
  g.lineStyle(2, INK, 0.6);
  for (let x = 30; x < w; x += 90) g.lineBetween(x, h - 96, x, h);
}

export function restBG(g, w, h) {
  const vpx = w / 2, vpy = h * 0.4;
  plankWall(g, 0, 0, w, h, 0x3e2723, 0x4e342e, 64);
  glow(g, w / 2, 300, 260, 0xffb74d, 0.12);
  // window: graded night + moon + mullions, inked
  vBands(g, w - 190, 90, 140, 110, 0x06121c, 0x14465a, 5);
  halftone(g, w - 190, 90, 140, 110, 2, 10, 0.15, 0x0b2733, 'up');
  g.fillStyle(0xf5f0e1, 1); g.fillCircle(w - 90, 120, 14);
  glow(g, w - 90, 120, 26, 0xf5f0e1, 0.25);
  g.fillStyle(0xffffff, 0.8); g.fillCircle(w - 160, 110, 2); g.fillCircle(w - 150, 170, 2);
  g.lineStyle(4, INK, 1); g.strokeRect(w - 190, 90, 140, 110);
  g.lineBetween(w - 120, 90, w - 120, 200); g.lineBetween(w - 190, 145, w - 50, 145);
  shadow(g, w - 120, 206, 150, 8, 0.35);
  // caged hanging lamp + pool
  g.lineStyle(3, INK, 1); g.lineBetween(w / 2, 0, w / 2, 96);
  shadow(g, w / 2, 420, 260, 40, 0.3);
  glow(g, w / 2, 300, 170, 0xffd700, 0.07);
  g.fillStyle(0xffd700, 0.08); g.fillEllipse(w / 2, 420, 260, 60);
  g.fillStyle(0xff8a3d, 1); g.fillRect(w / 2 - 16, 96, 32, 44);
  g.fillStyle(0xffd700, 0.9); g.fillRect(w / 2 - 8, 104, 16, 28);
  g.lineStyle(2, INK, 0.9);
  for (let a = 0; a < 5; a++) g.lineBetween(w / 2 - 18 + a * 9, 92, w / 2 - 18 + a * 9, 144);
  inkRect(g, w / 2 - 16, 96, 32, 44, 2);
  glow(g, w / 2, 118, 56, 0xffd700, 0.22);
  // pegboard with inked tools
  shadow(g, 136, 386, 190, 10, 0.35);
  box3d(g, 46, 240, 180, 140, 10, 0x5d4037, 0x6d4c41, 0x4e342e);
  g.lineStyle(5, 0x9e9e9e, 0.95);
  g.lineBetween(76, 262, 76, 350);
  g.lineStyle(2, INK, 0.8); g.strokeCircle(76, 262, 10);
  g.lineStyle(5, 0x9e9e9e, 0.95); g.lineBetween(120, 262, 120, 320); g.lineBetween(108, 262, 132, 262);
  g.lineBetween(165, 262, 165, 340); g.strokeCircle(165, 340, 12);
  hatch(g, 46, 340, 180, 40, 8, 0.15);
  // poster inked
  shadow(g, w - 115, 396, 120, 8, 0.35);
  box3d(g, w - 170, 250, 110, 140, 8, 0xf5f0e1, 0xfff8e1, 0xd9cfae);
  g.fillStyle(0xd8433b, 1); g.fillTriangle(w - 115, 270, w - 95, 320, w - 135, 320);
  g.lineStyle(2, INK, 0.7); g.lineBetween(w - 135, 320, w - 95, 320);
  g.lineStyle(2, 0x263238, 0.8); g.lineBetween(w - 158, 340, w - 72, 340); g.lineBetween(w - 158, 356, w - 72, 356);
  // bench: perspective box + slats + props
  shadow(g, w / 2, h - 156, 350, 14, 0.4);
  box3d(g, w / 2 - 170, h - 200, 340, 34, 14, 0x6d4c41, 0x8d6e63, 0x4e342e);
  g.lineStyle(2, INK, 0.6); g.lineBetween(w / 2 - 170, h - 186, w / 2 + 170, h - 186);
  g.fillStyle(0x4e342e, 1); g.fillRect(w / 2 - 150, h - 166, 26, 60); g.fillRect(w / 2 + 124, h - 166, 26, 60);
  inkRect(g, w / 2 - 150, h - 166, 26, 60, 2); inkRect(g, w / 2 + 124, h - 166, 26, 60, 2);
  shadow(g, w / 2 - 30, h - 200, 26, 6, 0.35);
  g.fillStyle(0x9fd8cb, 1); g.fillRect(w / 2 - 40, h - 222, 20, 22); inkRect(g, w / 2 - 40, h - 222, 20, 22, 2);
  shadow(g, w / 2 + 90, h - 200, 66, 6, 0.35);
  box3d(g, w / 2 + 60, h - 226, 60, 26, 8, 0xd8433b, 0xe85a50, 0x9e2f2a);
  // cot
  shadow(g, w - 120, h - 102, 170, 12, 0.4);
  box3d(g, w - 200, h - 150, 160, 44, 12, 0x37474f, 0x455a64, 0x263238);
  g.fillStyle(0x9fd8cb, 0.8); g.fillRect(w - 200, h - 150, 60, 44);
  hatch(g, w - 200, h - 150, 60, 44, 7, 0.15);
  // perspective floor + foreground
  perspFloor(g, w, h, h - 90, vpx, vpy, 0x4e342e, 0x3e2723);
  halftone(g, 0, h - 90, w, 90, 3, 12, 0.12);
  box3d(g, -10, h - 84, w + 20, 84, 14, 0x6d4c41, 0x8d6e63, 0x4e342e);
  g.fillStyle(0x9fd8cb, 1); g.fillRect(w - 120, h - 116, 26, 30); inkRect(g, w - 120, h - 116, 26, 30, 2);
}

export function lockerBG(g, w, h) {
  const vpx = w / 2, vpy = h * 0.42;
  vBands(g, 0, 0, w, h, 0x1b262c, 0x37474f, 8);
  g.lineStyle(2, 0x1b1b1b, 0.6);
  for (let y = 40; y < h; y += 48) g.lineBetween(0, y, w, y);
  g.fillStyle(0x455a64, 1);
  for (let y = 60; y < h; y += 96) for (let x = 30; x < w; x += 120) g.fillCircle(x, y, 3);
  halftone(g, 0, 0, w, h * 0.4, 3, 14, 0.1);
  // overhead light + pool
  g.fillStyle(0xffd700, 0.07); g.fillEllipse(w / 2, 440, 320, 70);
  glow(g, w / 2, 240, 180, 0xffd700, 0.06);
  shadow(g, w / 2, 470, 300, 30, 0.3);
  g.fillStyle(0x455a64, 1); g.fillRect(w / 2 - 26, 28, 52, 14); inkRect(g, w / 2 - 26, 28, 52, 14, 2);
  glow(g, w / 2, 46, 44, 0xffd700, 0.28);
  const cw = 190, gap = 25;
  const x0 = w / 2 - ((3 * cw + 2 * gap) / 2) + cw / 2;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    const open = i === 1;
    box3d(g, x - cw / 2, 430, cw, 260, 16, open ? 0x10181c : 0x37474f, 0x455a64, 0x263238);
    if (open) {
      glow(g, x, 560, 95, 0xffd700, 0.2);
      g.lineStyle(3, 0x8d6e63, 1); g.lineBetween(x - 20, 440, x - 20, 500);
      g.lineStyle(2, INK, 0.8); g.strokeCircle(x - 20, 508, 8);
    } else {
      g.lineStyle(3, INK, 0.8);
      for (let v = 0; v < 3; v++) g.lineBetween(x - 30, 450 + v * 14, x + 30, 450 + v * 14);
      hatch(g, x - cw / 2, 430, 26, 260, 8, 0.2);
      if (i === 2) {
        shadow(g, x + 28, 504, 46, 6, 0.3);
        g.fillStyle(0xf5f0e1, 0.95); g.fillRect(x + 8, 470, 40, 30);
        inkRect(g, x + 8, 470, 40, 30, 2);
        g.lineStyle(2, 0x263238, 0.7); g.lineBetween(x + 14, 480, x + 42, 480); g.lineBetween(x + 14, 490, x + 42, 490);
      }
    }
    g.fillStyle(0xffd700, 1); g.fillRect(x + cw / 2 - 14, 550, 10, 26); inkRect(g, x + cw / 2 - 14, 550, 10, 26, 2);
    g.fillStyle(0xf5f0e1, 1); g.fillRect(x - 24, 660, 48, 20); inkRect(g, x - 24, 660, 48, 20, 2);
  }
  perspFloor(g, w, h, h - 120, vpx, vpy, 0x5d4037, 0x3e2723);
  halftone(g, 0, h - 120, w, 120, 3, 12, 0.12);
  shadow(g, 90, h - 72, 70, 8, 0.35);
  box3d(g, 60, h - 90, 60, 14, 8, 0x8d6e63, 0xa1887f, 0x6d4c41);
  // foreground bench edge
  box3d(g, -10, h - 88, w + 20, 88, 14, 0x5d4037, 0x6d4c41, 0x3e2723);
  g.lineStyle(2, INK, 0.6);
  for (let x = 30; x < w; x += 90) g.lineBetween(x, h - 88, x, h);
}

export function lostFoundBG(g, w, h) {
  const vpx = w / 2, vpy = h * 0.42;
  vBands(g, 0, 0, w, h, 0x263238, 0x455a64, 8);
  g.lineStyle(2, 0x263238, 0.8);
  for (let y = 50; y < h; y += 52) g.lineBetween(0, y, w, y);
  glow(g, w / 2 + 190, 200, 200, 0xffd700, 0.08);
  // shelving in perspective with inked crates + tags
  for (const sy of [250, 350]) {
    shadow(g, w / 2, sy + 16, w - 60, 10, 0.35);
    box3d(g, 26, sy, w - 52, 12, 10, 0x4e342e, 0x6d4c41, 0x3e2723);
    for (let i = 0; i < 5; i++) {
      const bw = 56 + ((i * 37) % 44);
      const col = i % 2 ? 0x8d6e63 : 0x6d4c41;
      const bx = 46 + i * ((w - 110) / 5);
      shadow(g, bx + bw / 2, sy + 2, bw, 6, 0.35);
      box3d(g, bx, sy - 44, bw, 44, 8, col, mix(col, 0xffffff, 0.2), mix(col, 0x000000, 0.25));
      hatch(g, bx, sy - 44, bw, 14, 6, 0.18);
      g.lineStyle(2, 0xf5f0e1, 0.8); g.lineBetween(bx + bw / 2, sy - 44, bx + bw / 2 + 10, sy - 58);
      g.fillStyle(0xf5f0e1, 0.9); g.fillRect(bx + bw / 2 + 8, sy - 62, 14, 8); inkRect(g, bx + bw / 2 + 8, sy - 62, 14, 8, 1);
    }
  }
  // hanging sign + caged bulb
  g.lineStyle(3, INK, 1);
  g.lineBetween(w / 2 - 120, 0, w / 2 - 120, 56); g.lineBetween(w / 2 + 120, 0, w / 2 + 120, 56);
  shadow(g, w / 2, 106, 310, 8, 0.35);
  box3d(g, w / 2 - 150, 56, 300, 44, 10, 0xf5f0e1, 0xfff8e1, 0xd9cfae);
  g.lineStyle(2, INK, 1); g.lineBetween(w / 2 + 190, 0, w / 2 + 190, 82);
  glow(g, w / 2 + 190, 90, 30, 0xffd700, 0.35);
  g.fillStyle(0xffd700, 1); g.fillCircle(w / 2 + 190, 90, 8);
  g.lineStyle(2, INK, 0.9);
  for (let a = 0; a < 4; a++) g.lineBetween(w / 2 + 180 + a * 7, 78, w / 2 + 180 + a * 7, 102);
  // floor loot
  perspFloor(g, w, h, h - 170, vpx, vpy, 0x37474f, 0x263238);
  halftone(g, 0, h - 170, w, 170, 3, 12, 0.12);
  shadow(g, 100, h - 66, 130, 12, 0.4);
  box3d(g, 40, h - 160, 120, 90, 12, 0x8d6e63, 0xa1887f, 0x6d4c41);
  hatch(g, 40, h - 160, 120, 30, 7, 0.18);
  shadow(g, 210, h - 64, 50, 8, 0.4);
  g.fillStyle(0xd8433b, 1); g.fillCircle(210, h - 90, 22);
  g.lineStyle(3, INK, 0.9); g.strokeCircle(210, h - 90, 22);
  g.fillStyle(0xffffff, 0.3); g.fillCircle(203, h - 97, 7);
  shadow(g, 275, h - 56, 80, 8, 0.35);
  g.lineStyle(4, 0x4e342e, 1); g.lineBetween(250, h - 60, 300, h - 150);
  g.fillStyle(0x263238, 1); g.fillEllipse(300, h - 150, 44, 12); g.fillEllipse(300, h - 158, 26, 16);
  g.lineStyle(2, INK, 0.8); g.strokeEllipse(300, h - 150, 44, 12);
  g.fillStyle(0xffffff, 0.12);
  for (let i = 0; i < 14; i++) g.fillCircle(((i * 61) % w), 200 + ((i * 97) % (h - 300)), 2);
  // foreground crate
  box3d(g, -20, h - 240, 200, 240, 18, 0x8d6e63, 0xa1887f, 0x6d4c41);
  hatch(g, -20, h - 240, 200, 60, 8, 0.18);
  g.fillStyle(0xf5f0e1, 0.9); g.fillRect(60, h - 210, 40, 16); inkRect(g, 60, h - 210, 40, 16, 2);
}

// printed zoo-guide map (warm paper, unchanged theme)
export function mapBG(g, w, h) {
  vBands(g, 0, 0, w, h, 0xf6eeda, 0xe8dcbd, 10);
  g.fillStyle(0xd9c9a3, 0.35);
  g.fillEllipse(w * 0.2, h * 0.3, 220, 140);
  g.fillEllipse(w * 0.8, h * 0.62, 260, 180);
  g.fillEllipse(w * 0.45, h * 0.86, 200, 120);
  g.fillStyle(0xc9b68a, 0.25); g.fillCircle(w * 0.7, h * 0.18, 60);
  g.lineStyle(2, 0xc9b68a, 0.5);
  g.lineBetween(w / 3, 0, w / 3, h); g.lineBetween((2 * w) / 3, 0, (2 * w) / 3, h);
  g.lineBetween(0, h / 3, w, h / 3); g.lineBetween(0, (2 * h) / 3, w, (2 * h) / 3);
  g.lineStyle(6, 0x4e342e, 1); g.strokeRect(14, 14, w - 28, h - 28);
  g.lineStyle(2, 0x4e342e, 0.6); g.strokeRect(26, 26, w - 52, h - 52);
  const px = w - 80, py = h - 90;
  g.fillStyle(0x4e342e, 0.9);
  g.fillTriangle(px, py - 34, px - 10, py, px + 10, py);
  g.fillTriangle(px, py + 34, px - 10, py, px + 10, py);
  g.fillTriangle(px - 34, py, px, py - 10, px, py + 10);
  g.fillTriangle(px + 34, py, px, py - 10, px, py + 10);
  g.lineStyle(2, 0x4e342e, 0.8); g.strokeCircle(px, py, 40);
  g.fillStyle(0xfaf3dc, 0.9); g.fillRect(40, h - 130, 190, 92);
  g.lineStyle(3, 0x4e342e, 0.9); g.strokeRect(40, h - 130, 190, 92);
}