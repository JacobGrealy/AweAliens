// Scene backdrop art for the standalone mocks — 80s ANALOGUE sci-fi pass:
// chunky beige/gray plastic + riveted metal, CRTs with scanlines, physical
// buttons/switches/gauges, indicator lamps, caged lamps, portholes, grated
// floors, and a scanline+vignette grade over everything.
// Each fn takes a Graphics-like object + design size (720x1560).

const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t) {
  const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
  const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
  return ((lerp(r1, r2, t) << 16) | (lerp(g1, g2, t) << 8) | lerp(b1, b2, t)) | 0;
}

export function vBands(g, x, y, w, h, top, bottom, n = 10) {
  const bh = h / n;
  for (let i = 0; i < n; i++) { g.fillStyle(mix(top, bottom, i / (n - 1)), 1); g.fillRect(x, y + i * bh, w, bh + 1); }
}
export function glow(g, x, y, r, color, alpha = 0.22) { g.fillStyle(color, alpha); g.fillCircle(x, y, r); }
export function shadow(g, x, y, w, h, alpha = 0.3) { g.fillStyle(0x000000, alpha); g.fillEllipse(x, y, w, h); }

// --- analogue-sci-fi kit ---
export function scanlines(g, w, h) {
  g.fillStyle(0x000000, 0.1);
  for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
}
export function vignette(g, w, h) {
  for (let i = 0; i < 6; i++) {
    const a = 0.06 * ((6 - i) / 6);
    const t = i * 16;
    g.fillStyle(0x000000, a);
    g.fillRect(0, 0, t, h); g.fillRect(w - t, 0, t, h);
    g.fillRect(0, 0, w, t); g.fillRect(0, h - t, w, t);
  }
}
export function panel(g, x, y, w, h, base) {
  g.fillStyle(base, 1); g.fillRect(x, y, w, h);
  g.fillStyle(0xffffff, 0.12); g.fillRect(x, y, w, 4);
  g.fillStyle(0x000000, 0.25); g.fillRect(x, y + h - 4, w, 4);
  g.fillStyle(0x000000, 0.4);
  g.fillCircle(x + 9, y + 9, 3); g.fillCircle(x + w - 9, y + 9, 3);
  g.fillCircle(x + 9, y + h - 9, 3); g.fillCircle(x + w - 9, y + h - 9, 3);
}
export function crt(g, x, y, w, h, phos) {
  g.fillStyle(0x2a2a2e, 1); g.fillRect(x - 10, y - 10, w + 20, h + 20);
  g.fillStyle(0x101418, 1); g.fillRect(x, y, w, h);
  g.fillStyle(phos, 0.85);
  for (let i = 0; i < 4; i++) g.fillRect(x + 12, y + 12 + i * (h / 5), w * 0.5 - (i % 2) * 24, 5);
  g.fillStyle(0x000000, 0.25);
  for (let yy = y; yy < y + h; yy += 4) g.fillRect(x, yy, w, 2);
  glow(g, x + w / 2, y + h / 2, w * 0.8, phos, 0.1);
}
export function lampStrip(g, x, y, n, colors) {
  g.fillStyle(0x2a2a2e, 1); g.fillRect(x - 8, y - 8, n * 24 + 16, 24);
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length];
    glow(g, x + i * 24 + 8, y + 4, 11, c, 0.35);
    g.fillStyle(c, 1); g.fillCircle(x + i * 24 + 8, y + 4, 5);
  }
}
export function gauge(g, x, y, r) {
  g.fillStyle(0xd8cdb8, 1); g.fillCircle(x, y, r);
  g.fillStyle(0x101418, 1); g.fillCircle(x, y, r - 4);
  g.lineStyle(3, 0xffb000, 1); g.lineBetween(x, y, x + r - 8, y - r + 8);
  g.fillStyle(0xffb000, 1); g.fillCircle(x, y, 3);
}
export function buttons(g, x, y, n, on) {
  for (let i = 0; i < n; i++) {
    const lit = on.includes(i);
    g.fillStyle(0x2a2a2e, 1); g.fillRect(x + i * 26 - 3, y - 3, 22, 22);
    g.fillStyle(lit ? 0xffb000 : 0x8a8f98, 1); g.fillRect(x + i * 26, y, 16, 16);
    if (lit) glow(g, x + i * 26 + 8, y + 8, 14, 0xffb000, 0.3);
  }
}
export function porthole(g, x, y, r) {
  g.fillStyle(0x8a8f98, 1); g.fillCircle(x, y, r + 8);
  g.fillStyle(0x5b6068, 1); g.fillCircle(x, y, r + 4);
  g.fillStyle(0x06121c, 1); g.fillCircle(x, y, r);
  g.fillStyle(0xffffff, 0.85);
  for (let i = 0; i < 10; i++) g.fillCircle(x + ((i * 53) % (2 * r)) - r, y + ((i * 37) % (2 * r)) - r, 1.5);
  g.fillStyle(0xd8433b, 1); g.fillCircle(x + r * 0.3, y - r * 0.2, r * 0.35);
  g.lineStyle(3, 0xffb000, 0.8); g.strokeCircle(x + r * 0.3, y - r * 0.2, r * 0.5);
  g.lineStyle(4, 0x8a8f98, 1); g.strokeCircle(x, y, r);
}
export function grateFloor(g, w, h, yTop, base) {
  vBands(g, 0, yTop, w, h - yTop, mix(base, 0x000000, 0.4), base, 6);
  g.lineStyle(2, 0x000000, 0.5);
  for (let y = yTop + 14; y < h; y += 18) g.lineBetween(0, y, w, y);
  g.lineStyle(2, mix(base, 0xffffff, 0.2), 0.4);
  for (let x = 0; x < w; x += 60) g.lineBetween(x, yTop, x - 30, h);
}
export function pipeTop(g, w) {
  g.fillStyle(0x6b6f76, 1); g.fillRect(0, 0, w, 44);
  g.fillStyle(0xffffff, 0.12); g.fillRect(0, 0, w, 6);
  g.fillStyle(0x000000, 0.3); g.fillRect(0, 40, w, 6);
  g.lineStyle(3, 0x4a4e55, 1);
  for (let x = 40; x < w; x += 120) g.lineBetween(x, 0, x, 44);
}

// --- scenes ---
export function shopBG(g, w, h) {
  vBands(g, 0, 0, w, h, 0x0a1220, 0x16324a, 8);
  // beige plastic wall panels with seams + screws
  g.fillStyle(0xcfc4ae, 1); g.fillRect(0, 120, w, h - 120);
  g.lineStyle(3, 0xa89b82, 1);
  for (let x = 160; x < w; x += 160) g.lineBetween(x, 120, x, h);
  for (let y = 240; y < h; y += 140) g.lineBetween(0, y, w, y);
  g.fillStyle(0x8a8f98, 1);
  for (let x = 80; x < w; x += 160) for (let y = 180; y < h; y += 140) g.fillCircle(x, y, 4);
  porthole(g, w - 110, 190, 60);
  crt(g, 60, 200, 240, 130, 0xffb000);
  lampStrip(g, 60, 360, 8, [0xff4040, 0xffb000, 0x35e0c8]);
  // snack-o-matic: glass box + reels + amber glow
  glow(g, 150, 520, 90, 0xffb000, 0.15);
  g.fillStyle(0x2a2a2e, 1); g.fillRect(90, 450, 130, 130);
  g.fillStyle(0x35e0c8, 0.25); g.fillRect(100, 460, 110, 80);
  g.fillStyle(0xd8cdb8, 1); g.fillCircle(130, 500, 22); g.fillCircle(180, 500, 22);
  g.fillStyle(0x2a2a2e, 1); g.fillCircle(130, 500, 6); g.fillCircle(180, 500, 6);
  // console counter: metal top + plastic front with buttons/switches/gauge
  g.fillStyle(0x9aa0a8, 1); g.fillRect(0, h - 420, w, 16);
  panel(g, 0, h - 404, w, 264, 0xcfc4ae);
  buttons(g, 60, h - 360, 6, [0, 2, 5]);
  gauge(g, w - 110, h - 340, 34);
  g.fillStyle(0x2a2a2e, 1); g.fillRect(60, h - 300, 220, 40);
  g.fillStyle(0x8a8f98, 1);
  for (let i = 0; i < 4; i++) { g.fillRect(80 + i * 52, h - 292, 10, 24); g.fillStyle(0xd8cdb8, 1); g.fillCircle(85 + i * 52, h - 292 + (i % 2 ? 6 : 18), 6); g.fillStyle(0x8a8f98, 1); }
  glow(g, w / 2, h - 404, 220, 0xffb000, 0.08);
  // vendor (raccoon) in a bubble helmet
  g.fillStyle(0x9e9e9e, 1); g.fillCircle(96, h - 470, 30);
  g.fillStyle(0x212121, 1); g.fillRect(76, h - 480, 40, 14);
  g.fillStyle(0xffd700, 1); g.fillCircle(86, h - 474, 4); g.fillCircle(106, h - 474, 4);
  g.fillStyle(0x35e0c8, 0.18); g.fillCircle(96, h - 470, 44);
  g.lineStyle(3, 0x8a8f98, 1); g.strokeCircle(96, h - 470, 44);
  grateFloor(g, w, h, h - 140, 0x5b6068);
  // near field: console lip + overhead pipe
  pipeTop(g, w);
  panel(g, 0, h - 130, w, 130, 0xb8ad97);
  buttons(g, 40, h - 90, 10, [1, 4, 7, 9]);
  scanlines(g, w, h);
  vignette(g, w, h);
}

export function restBG(g, w, h) {
  g.fillStyle(0xb8b2a6, 1); g.fillRect(0, 0, w, h);
  g.lineStyle(3, 0x948e82, 1);
  for (let y = 160; y < h; y += 150) g.lineBetween(0, y, w, y);
  g.fillStyle(0x8a8f98, 1);
  for (let x = 90; x < w; x += 180) g.fillCircle(x, 80, 4);
  porthole(g, 130, 220, 70);
  crt(g, w - 260, 180, 200, 120, 0x35e0c8);
  gauge(g, 120, 420, 30); gauge(g, 190, 420, 30);
  // caged hanging lamp + warm pool
  g.lineStyle(3, 0x2a2a2e, 1); g.lineBetween(w / 2, 0, w / 2, 90);
  glow(g, w / 2, 130, 90, 0xffb000, 0.25);
  g.fillStyle(0xffb000, 1); g.fillCircle(w / 2, 130, 16);
  g.lineStyle(2, 0x2a2a2e, 0.9);
  for (let a = 0; a < 6; a++) g.lineBetween(w / 2 - 24 + a * 10, 100, w / 2 - 24 + a * 10, 160);
  g.fillStyle(0xffb000, 0.08); g.fillEllipse(w / 2, 460, 300, 70);
  // tool rack (magnetic strip)
  panel(g, 60, 560, 220, 120, 0x8a8f98);
  g.lineStyle(5, 0xd8cdb8, 0.95);
  g.lineBetween(100, 580, 100, 660); g.strokeCircle(100, 580, 9);
  g.lineBetween(150, 580, 150, 640); g.lineBetween(138, 580, 162, 580);
  g.lineBetween(210, 580, 210, 650); g.strokeCircle(210, 650, 11);
  // metal bench + cot
  panel(g, w / 2 - 180, h - 320, 360, 40, 0x9aa0a8);
  g.fillStyle(0x6b6f76, 1); g.fillRect(w / 2 - 160, h - 280, 26, 70); g.fillRect(w / 2 + 134, h - 280, 26, 70);
  panel(g, w - 220, h - 240, 180, 60, 0x6b6f76);
  g.fillStyle(0x35e0c8, 0.5); g.fillRect(w - 220, h - 240, 70, 60);
  grateFloor(g, w, h, h - 160, 0x5b6068);
  pipeTop(g, w);
  panel(g, 0, h - 130, w, 130, 0xa8a296);
  buttons(g, 500, h - 90, 6, [2, 5]);
  scanlines(g, w, h);
  vignette(g, w, h);
}

export function lockerBG(g, w, h) {
  vBands(g, 0, 0, w, h, 0x3a3f46, 0x565c64, 8);
  g.lineStyle(3, 0x2a2e34, 1);
  for (let x = 120; x < w; x += 120) g.lineBetween(x, 0, x, h);
  g.fillStyle(0x6b6f76, 1);
  for (let y = 60; y < h; y += 120) for (let x = 60; x < w; x += 120) g.fillCircle(x, y, 4);
  // overhead strip light + pool
  g.fillStyle(0xd8cdb8, 1); g.fillRect(w / 2 - 120, 30, 240, 16);
  glow(g, w / 2, 60, 120, 0xfff2cc, 0.25);
  g.fillStyle(0xfff2cc, 0.08); g.fillEllipse(w / 2, 470, 340, 80);
  const cw = 190, gap = 25;
  const x0 = w / 2 - ((3 * cw + 2 * gap) / 2) + cw / 2;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    const open = i === 1;
    panel(g, x - cw / 2 - 8, 430, cw + 16, 260, open ? 0x2a2e34 : 0xcfc4ae);
    // slot vents
    g.fillStyle(0x2a2a2e, 0.8);
    if (!open) for (let v = 0; v < 4; v++) g.fillRect(x - 34, 460 + v * 16, 68, 6);
    else { glow(g, x, 560, 95, 0x35e0c8, 0.2); g.lineStyle(3, 0x8a8f98, 1); g.lineBetween(x - 20, 450, x - 20, 510); g.strokeCircle(x - 20, 518, 8); }
    // wheel handle + indicator + plate
    g.lineStyle(5, 0x8a8f98, 1); g.strokeCircle(x + cw / 2 - 30, 560, 16);
    g.lineBetween(x + cw / 2 - 46, 560, x + cw / 2 - 14, 560);
    const lampC = open ? 0x35e0c8 : 0xff4040;
    glow(g, x - cw / 2 + 26, 470, 12, lampC, 0.4);
    g.fillStyle(lampC, 1); g.fillCircle(x - cw / 2 + 26, 470, 5);
    g.fillStyle(0x2a2a2e, 1); g.fillRect(x - 26, 650, 52, 22);
    g.fillStyle(0xffb000, 0.9); g.fillRect(x - 20, 656, 40, 10);
  }
  grateFloor(g, w, h, h - 140, 0x565c64);
  pipeTop(g, w);
  panel(g, 0, h - 120, w, 120, 0x8a8f98);
  g.lineStyle(3, 0x6b6f76, 1);
  for (let x = 0; x < w; x += 90) g.lineBetween(x, h - 120, x, h);
  scanlines(g, w, h);
  vignette(g, w, h);
}

export function lostFoundBG(g, w, h) {
  vBands(g, 0, 0, w, h, 0x2a2e34, 0x4a505a, 8);
  g.lineStyle(3, 0x1f2329, 1);
  for (let y = 60; y < h; y += 90) g.lineBetween(0, y, w, y);
  glow(g, w / 2 + 190, 200, 200, 0xffb000, 0.07);
  // steel racks with canisters + hex crates
  for (const sy of [300, 420]) {
    g.fillStyle(0x6b6f76, 1); g.fillRect(26, sy, w - 52, 12);
    g.fillStyle(0x000000, 0.3); g.fillRect(26, sy + 12, w - 52, 6);
    for (let i = 0; i < 5; i++) {
      const bx = 46 + i * ((w - 110) / 5);
      if (i % 2) {
        g.fillStyle(0x8a8f98, 1); g.fillRect(bx, sy - 60, 50, 60);
        g.fillStyle(0x35e0c8, 0.7); g.fillRect(bx, sy - 44, 50, 8);
        g.fillStyle(0x6b6f76, 1); g.fillRect(bx + 8, sy - 66, 34, 8);
      } else {
        g.fillStyle(0xb8ad97, 1);
        g.beginPath();
        g.moveTo(bx + 12, sy - 52); g.lineTo(bx + 52, sy - 52); g.lineTo(bx + 62, sy - 26);
        g.lineTo(bx + 52, sy); g.lineTo(bx + 12, sy); g.lineTo(bx + 2, sy - 26);
        g.closePath(); g.fill();
        g.lineStyle(2, 0x2a2a2e, 0.6); g.strokePath();
        g.fillStyle(0xffb000, 0.9); g.fillRect(bx + 22, sy - 34, 20, 10);
      }
    }
  }
  // hanging sign + caged bulb
  g.lineStyle(3, 0x2a2a2e, 1);
  g.lineBetween(w / 2 - 120, 0, w / 2 - 120, 60); g.lineBetween(w / 2 + 120, 0, w / 2 + 120, 60);
  panel(g, w / 2 - 160, 60, 320, 52, 0xcfc4ae);
  g.lineStyle(2, 0x2a2a2e, 1); g.lineBetween(w / 2 + 190, 0, w / 2 + 190, 80);
  glow(g, w / 2 + 190, 96, 30, 0xffb000, 0.35);
  g.fillStyle(0xffb000, 1); g.fillCircle(w / 2 + 190, 96, 9);
  g.lineStyle(2, 0x2a2a2e, 0.9);
  for (let a = 0; a < 5; a++) g.lineBetween(w / 2 + 178 + a * 6, 82, w / 2 + 178 + a * 6, 110);
  grateFloor(g, w, h, h - 180, 0x4a505a);
  // cargo pile
  panel(g, 40, h - 200, 150, 120, 0xb8ad97);
  g.fillStyle(0x8a8f98, 1); g.fillRect(210, h - 150, 70, 70);
  g.fillStyle(0x35e0c8, 0.7); g.fillRect(210, h - 130, 70, 8);
  g.fillStyle(0xffffff, 0.1);
  for (let i = 0; i < 14; i++) g.fillCircle(((i * 61) % w), 220 + ((i * 97) % (h - 320)), 2);
  pipeTop(g, w);
  panel(g, -20, h - 150, 220, 150, 0x9aa0a8);
  buttons(g, 20, h - 100, 5, [0, 3]);
  scanlines(g, w, h);
  vignette(g, w, h);
}

// printed zoo-guide map (unchanged theme)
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
}