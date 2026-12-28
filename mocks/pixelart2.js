// True pixel-art renderer, v2: authored on a 360x780 grid (upscaled 2x) so the
// scene can carry reference-level detail while every texel stays a crisp pixel.
// Limited palette, checker dithering, warm glow, 1px outlines, 4x6 bitmap font.

const W = 360, H = 780, SCALE = 2;

const FONT = {
  A: ['.##.', '#..#', '#..#', '####', '#..#', '#..#'],
  B: ['###.', '#..#', '###.', '#..#', '#..#', '###.'],
  C: ['.###', '#...', '#...', '#...', '#...', '.###'],
  D: ['###.', '#..#', '#..#', '#..#', '#..#', '###.'],
  E: ['####', '#...', '###.', '#...', '#...', '####'],
  F: ['####', '#...', '###.', '#...', '#...', '#...'],
  G: ['.###', '#...', '#.##', '#..#', '#..#', '.###'],
  H: ['#..#', '#..#', '####', '#..#', '#..#', '#..#'],
  I: ['####', '..#.', '..#.', '..#.', '..#.', '####'],
  K: ['#..#', '#..#', '###.', '#..#', '#..#', '#..#'],
  L: ['#...', '#...', '#...', '#...', '#...', '####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#', '#..#'],
  O: ['.##.', '#..#', '#..#', '#..#', '#..#', '.##.'],
  P: ['###.', '#..#', '#..#', '###.', '#...', '#...'],
  R: ['###.', '#..#', '#..#', '###.', '#..#', '#..#'],
  S: ['.###', '#...', '.##.', '...#', '#...', '###.'],
  T: ['####', '..#.', '..#.', '..#.', '..#.', '..#.'],
  U: ['#..#', '#..#', '#..#', '#..#', '#..#', '.##.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#', '#...#'],
  Y: ['#..#', '#..#', '.##.', '..#.', '..#.', '..#.'],
  0: ['.##.', '#..#', '#.#.', '#..#', '#..#', '.##.'],
  1: ['..#.', '.##.', '..#.', '..#.', '..#.', '####'],
  2: ['###.', '...#', '.##.', '#...', '#...', '####'],
  5: ['####', '#...', '###.', '...#', '#..#', '.##.'],
  '&': ['.##.', '#..#', '.##.', '#..#', '#..#', '.##.'],
  '[': ['###.', '#...', '#...', '#...', '#...', '###.'],
  ']': ['.###', '...#', '...#', '...#', '...#', '.###'],
  '(': ['.##.', '#...', '#...', '#...', '#...', '.##.'],
  ')': ['.##.', '...#', '...#', '...#', '...#', '.##.'],
  '?': ['.##.', '#..#', '...#', '..#.', '....', '..#.'],
  '-': ['....', '....', '####', '....', '....', '....'],
  '.': ['....', '....', '....', '....', '.##.', '.##.'],
  ' ': ['....', '....', '....', '....', '....', '....'],
};
// M and W are 5-wide; normalize to 5-col advance handled in text().

const P = {
  sky0: '#5a4a7a', sky1: '#8a6a92', sky2: '#c88a98', sky3: '#e8b0a0',
  cloud: '#e8c8d8', star: '#fff6e0',
  grass0: '#3f7f2f', grass1: '#4c8f3f', grass2: '#6fbf44', grass3: '#8ad45e',
  wood0: '#b98a52', wood1: '#96683a', wood2: '#6d4522', wood3: '#3a2712', wood4: '#c9a06a',
  red: '#d8402f', red2: '#b2342a',
  cream: '#fff6e0', cream2: '#f5e6c8', tan: '#e8d8b8',
  teal0: '#2a5a6a', teal1: '#35697a', teal2: '#4a8fa0', teal3: '#cfe8f0',
  gray0: '#c9c9c9', gray1: '#9e9e9e', gray2: '#757575', gray3: '#5f5f5f',
  ink: '#2a1c12', yel: '#ffd23e', yel2: '#ffe98a',
  grn: '#7ec850', blu: '#7ab0ff', pnk: '#ff7ab0', brn: '#b0563a', pur: '#6a4a72',
};

export class PX {
  constructor() { this.buf = new Array(W * H).fill(null); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) this.buf[y * W + x] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  frame(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); }
  line(x0, y0, x1, y1, c) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  ellipse(cx, cy, rx, ry, c) {
    for (let y = -ry; y <= ry; y++) {
      const t = 1 - (y * y) / (ry * ry);
      if (t < 0) continue;
      const hw = Math.round(rx * Math.sqrt(t));
      this.rect(cx - hw, cy + y, hw * 2 + 1, 1, c);
    }
  }
  ellipseOutline(cx, cy, rx, ry, c) {
    let x = rx, y = 0, err = 1 - rx;
    while (x >= y) {
      this.set(cx + x, cy + y, c); this.set(cx + y, cy + x, c);
      this.set(cx - x, cy + y, c); this.set(cx - y, cy + x, c);
      this.set(cx - x, cy - y, c); this.set(cx - y, cy - x, c);
      this.set(cx + x, cy - y, c); this.set(cx + y, cy - x, c);
      y++; if (err < 0) err += 2 * y + 1; else { x--; err += 2 * (y - x + 1); }
    }
  }
  ditherRow(y, cA, cB, x0 = 0, x1 = W) { for (let x = x0; x < x1; x++) this.set(x, y, (x & 1) ? cA : cB); }
  ditherRect(x, y, w, h, c, density = 0.5) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
      if (((i * 7 + j * 13) % 10) / 10 < density) this.set(x + i, y + j, c);
  }
  glow(cx, cy, r, c) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y) / r;
      if (d > 1) continue;
      if (((x * 5 + y * 11) % 7) / 7 < (1 - d) * 0.6) this.set(cx + x, cy + y, c);
    }
  }
  text(str, x, y, c) {
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const g = FONT[ch] || FONT['?'];
      const gw = g[0].length;
      for (let r = 0; r < 6; r++) for (let i = 0; i < gw; i++) if (g[r][i] === '#') this.set(cx + i, y + r, c);
      cx += gw + 1;
    }
  }
  textW(str) { let w = 0; for (const ch of str.toUpperCase()) w += (FONT[ch] || FONT['?'])[0].length + 1; return w - 1; }
  render(ctx) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = this.buf[y * W + x];
      if (c != null) { ctx.fillStyle = c; ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE); }
    }
  }
}

function paw(p, x, y, c) {
  p.set(x, y, c); p.set(x - 2, y + 2, c); p.set(x + 2, y + 2, c); p.set(x - 4, y + 4, c); p.set(x, y + 4, c); p.set(x + 4, y + 4, c);
}
function crate(p, x, y, w, h, c) {
  p.rect(x, y, w, h, c); p.frame(x, y, w, h, P.wood2);
  p.line(x, y, x + w - 1, y + h - 1, P.wood2); p.line(x + w - 1, y, x, y + h - 1, P.wood2);
  p.rect(x + 1, y + 1, w - 2, 2, P.wood4);
}

export function drawShopPixel(p) {
  // ===== dusk sky, dithered bands =====
  p.rect(0, 0, W, 70, P.sky0);
  p.rect(0, 70, W, 70, P.sky1);
  p.rect(0, 140, W, 70, P.sky2);
  p.rect(0, 210, W, 66, P.sky3);
  for (const [b, a, c] of [[69, P.sky0, P.sky1], [139, P.sky1, P.sky2], [209, P.sky2, P.sky3]]) {
    p.ditherRow(b, a, c); p.ditherRow(b + 1, c, a);
  }
  for (const [x, y] of [[24, 14], [120, 8], [230, 18], [330, 10], [180, 34], [70, 40], [300, 44]]) p.set(x, y, P.star);
  p.ellipse(70, 34, 24, 7, P.cloud); p.ellipse(56, 40, 14, 5, P.cloud);
  p.ellipse(280, 26, 20, 6, P.cloud); p.ellipse(296, 32, 12, 4, P.cloud);
  p.ellipse(170, 60, 16, 5, P.cloud);

  // ===== background: trees, fence, ufo, bushes =====
  p.rect(40, 250, 5, 28, P.wood3);
  for (let i = 0; i < 3; i++) p.ellipse(42, 226 + i * 12, 16 - i * 4, 8, P.grass0);
  p.ellipse(322, 236, 26, 22, P.grass1); p.ellipse(310, 246, 16, 14, P.grass0);
  p.rect(319, 254, 6, 24, P.wood3);
  p.ellipse(352, 262, 14, 10, P.grass0);
  p.rect(0, 272, W, 2, P.wood2);
  for (let x = 10; x < W; x += 26) p.rect(x, 266, 3, 10, P.wood2);
  p.ellipse(318, 262, 16, 4, P.gray0); p.ellipse(318, 259, 9, 4, P.teal3);
  p.set(308, 263, P.yel); p.set(318, 265, P.yel); p.set(328, 263, P.yel);

  // ===== grass =====
  p.rect(0, 276, W, 174, P.grass1);
  p.rect(0, 276, W, 12, P.grass0);
  for (let i = 0; i < 140; i++) {
    const x = (i * 53 + 11) % W, y = 282 + ((i * 71) % 160);
    p.set(x, y, (i % 3) ? P.grass2 : P.grass0);
  }

  // ===== hanging sign =====
  p.rect(105, 0, 3, 48, P.wood3); p.rect(252, 0, 3, 48, P.wood3);
  p.rect(78, 45, 204, 105, P.wood1); p.frame(78, 45, 204, 105, P.wood3);
  p.rect(81, 48, 198, 4, P.wood0);
  for (let y = 60; y < 148; y += 14) p.ditherRect(80, y, 200, 2, P.wood2, 0.25); // grain
  paw(p, 96, 66, P.wood3); paw(p, 264, 66, P.wood3);
  p.text('CONCESSION STAND', 180 - p.textW('CONCESSION STAND') / 2, 62, P.cream2);
  p.rect(92, 80, 176, 18, P.tan); p.frame(92, 80, 176, 18, P.wood2);
  p.text('CARDS & UPGRADES', 180 - p.textW('CARDS & UPGRADES') / 2, 86, P.wood2);
  p.text('BOOSTERS - SNACKS', 180 - p.textW('BOOSTERS - SNACKS') / 2, 106, P.cream2);
  p.text('BUY - TRADE - POWER UP', 180 - p.textW('BUY - TRADE - POWER UP') / 2, 120, P.cream2);

  // ===== awning =====
  for (let x = 60; x < 300; x += 12) p.rect(x, 150, 12, 30, ((x - 60) / 12) % 2 ? P.cream : P.red);
  for (let x = 60; x < 300; x += 12) p.rect(x, 180, 12, 6, ((x - 60) / 12) % 2 ? P.red : P.cream);
  p.rect(60, 148, 240, 2, P.ink);

  // ===== stand body =====
  p.rect(84, 186, 192, 136, P.wood3);
  p.rect(66, 186, 18, 136, P.wood1); p.rect(276, 186, 18, 136, P.wood1);
  for (let y = 192; y < 320; y += 12) { p.rect(67, y, 16, 1, P.wood2); p.rect(277, y, 16, 1, P.wood2); }
  // string lights + warm glow
  p.ditherRect(84, 190, 192, 46, P.yel2, 0.10);
  for (let x = 92; x < 270; x += 18) { p.set(x, 194, P.yel2); p.set(x, 195, P.yel); p.glow(x, 195, 3, P.yel2); }
  // left shelves
  p.rect(96, 228, 56, 3, P.wood4); p.rect(96, 258, 56, 3, P.wood4);
  p.rect(98, 216, 10, 12, P.blu); p.rect(110, 216, 10, 12, P.yel); p.rect(122, 216, 10, 12, P.grn); p.rect(134, 216, 10, 12, P.pnk);
  p.rect(98, 246, 10, 12, P.red); p.rect(110, 246, 10, 12, P.wood4); p.rect(122, 246, 10, 12, P.blu); p.rect(134, 246, 10, 12, P.grn);
  // popcorn machine
  p.rect(240, 210, 40, 46, P.red); p.rect(244, 216, 32, 26, P.cream);
  p.ellipse(252, 224, 5, 4, '#fff'); p.ellipse(262, 220, 5, 4, '#fff'); p.ellipse(270, 226, 5, 4, '#fff'); p.ellipse(258, 232, 5, 4, '#fff');
  p.rect(238, 204, 44, 7, P.cream); p.rect(240, 204, 8, 7, P.red); p.rect(256, 204, 8, 7, P.red); p.rect(272, 204, 8, 7, P.red);
  p.rect(252, 256, 16, 8, P.red2);
  p.glow(260, 228, 16, P.yel2);
  // counter gadget
  p.rect(236, 292, 30, 20, P.grass1); p.frame(236, 292, 30, 20, P.ink);
  p.ellipse(251, 302, 7, 7, P.grass3); p.ellipse(251, 302, 3, 3, P.grass0);

  // ===== clerk raccoon =====
  p.line(156, 272, 132, 232, P.ink); p.line(157, 271, 133, 233, P.gray1); p.line(155, 270, 131, 231, P.gray2);
  p.line(204, 272, 228, 232, P.ink); p.line(203, 271, 227, 233, P.gray1); p.line(205, 270, 229, 231, P.gray2);
  p.ellipse(131, 229, 7, 7, P.gray2); p.ellipse(229, 229, 7, 7, P.gray2);
  p.ellipse(180, 284, 32, 26, P.gray1);
  p.ellipse(180, 292, 20, 18, P.cream2);
  paw(p, 180, 288, P.wood2);
  p.ellipse(160, 220, 8, 8, P.gray1); p.ellipse(200, 220, 8, 8, P.gray1);
  p.ellipse(160, 220, 4, 4, P.wood3); p.ellipse(200, 220, 4, 4, P.wood3);
  p.ellipse(180, 240, 26, 22, P.gray1);
  p.rect(160, 232, 40, 12, P.wood3);
  p.ellipse(170, 238, 6, 6, '#fff'); p.ellipse(190, 238, 6, 6, '#fff');
  p.set(171, 239, P.ink); p.set(191, 239, P.ink);
  p.ellipseOutline(170, 238, 8, 8, P.ink); p.ellipseOutline(190, 238, 8, 8, P.ink);
  p.line(178, 238, 182, 238, P.ink);
  p.ellipse(180, 252, 10, 7, P.cream2); p.set(180, 249, P.ink); p.set(179, 250, P.ink);

  // ===== counter + bunting =====
  p.rect(54, 322, 252, 22, P.wood1); p.rect(56, 324, 248, 4, P.wood0);
  p.rect(72, 344, 216, 46, P.wood1);
  p.rect(72, 344, 216, 2, P.wood3);
  for (let x = 84; x < 288; x += 24) p.rect(x, 348, 1, 40, P.wood2);
  const bun = [P.red, P.yel, P.blu, P.grn, P.pnk];
  for (let i = 0, x = 76; x < 284; x += 18, i++) {
    for (let j = 0; j < 8; j++) p.rect(x + j, 348 + j, 18 - j * 2, 1, bun[i % 5]);
  }
  p.rect(72, 344, 216, 2, P.wood3);

  // ===== crates / plant / foreground =====
  crate(p, 24, 300, 40, 38, P.wood4); crate(p, 30, 338, 40, 38, P.wood1); crate(p, 16, 338, 14, 38, P.wood2);
  p.rect(306, 356, 30, 6, P.brn); p.rect(309, 362, 24, 20, P.brn);
  p.ellipse(321, 344, 4, 12, P.grass1); p.ellipse(312, 350, 4, 9, P.grass1); p.ellipse(330, 350, 4, 9, P.grass1);
  p.set(321, 336, P.pnk); p.set(312, 342, P.yel);
  for (let i = 0; i < 40; i++) {
    const x = (i * 31 + 9) % W, y = 396 + ((i * 19) % 48);
    p.set(x, y, P.grass0); p.set(x + 1, y - 2, P.grass2); p.set(x - 1, y - 2, P.grass3);
  }
  for (const [fx, fy, fc] of [[40, 420, P.pnk], [100, 434, P.yel], [220, 424, P.pnk], [280, 436, P.yel], [160, 440, P.blu], [330, 420, P.pnk]]) {
    p.set(fx, fy, fc); p.set(fx - 2, fy + 2, fc); p.set(fx + 2, fy + 2, fc); p.set(fx, fy + 2, P.yel2);
  }

  // ===== SHOP UI PANEL =====
  p.rect(12, 450, 336, 326, P.teal0); p.frame(12, 450, 336, 326, P.ink);
  p.frame(15, 453, 330, 320, P.teal2);
  p.rect(16, 454, 328, 6, P.teal1);
  for (const [rx, ry] of [[20, 458], [340, 458], [20, 768], [340, 768]]) { p.set(rx, ry, P.teal3); p.set(rx + 1, ry, P.teal3); p.set(rx, ry + 1, P.teal3); }
  // banner
  p.rect(105, 458, 150, 30, P.tan); p.frame(105, 458, 150, 30, P.wood2);
  p.text('SELECT CARDS TO BUY', 180 - p.textW('SELECT CARDS TO BUY') / 2, 462, P.wood2);
  p.text('UPGRADE YOUR SQUAD', 180 - p.textW('UPGRADE YOUR SQUAD') / 2, 474, P.wood2);
  // slots
  const prices = ['[100]', '[100]', '[150]', '[200]', '[100]', '[150]', '[200]', '[200]'];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const x = 21 + c * 84, y = 496 + r * 96;
    p.rect(x, y, 72, 84, P.teal1); p.frame(x, y, 72, 84, P.teal0);
    for (let i = 3; i < 69; i += 5) { p.set(x + i, y + 3, P.teal3); p.set(x + i, y + 80, P.teal3); }
    for (let j = 3; j < 81; j += 5) { p.set(x + 3, y + j, P.teal3); p.set(x + 68, y + j, P.teal3); }
    if (r === 1 && c === 1) {
      p.rect(x + 14, y + 8, 30, 42, P.cream2); p.frame(x + 14, y + 8, 30, 42, P.ink);
      p.ellipse(x + 29, y + 20, 8, 8, P.gray1); p.rect(x + 21, y + 32, 16, 3, P.wood2); p.rect(x + 21, y + 38, 16, 3, P.wood2);
      p.rect(x + 40, y + 12, 26, 38, P.cream); p.frame(x + 40, y + 12, 26, 38, P.ink);
      p.ellipse(x + 53, y + 24, 6, 6, P.gray2);
    } else {
      // card-back icon: two offset cards + ?
      p.rect(x + 20, y + 10, 28, 38, P.teal3); p.frame(x + 20, y + 10, 28, 38, P.ink);
      p.rect(x + 24, y + 14, 28, 38, P.cream2); p.frame(x + 24, y + 14, 28, 38, P.ink);
      p.text('?', x + 34, y + 28, P.wood2);
    }
    p.text(prices[r * 4 + c], x + (72 - p.textW(prices[r * 4 + c])) / 2, y + 56, P.yel);
    p.text('TAP TO BUY', x + (72 - p.textW('TAP TO BUY')) / 2, y + 68, P.teal3);
  }
  // buttons
  p.rect(90, 700, 120, 26, P.yel); p.frame(90, 700, 120, 26, '#8a6a1a');
  p.text('REFRESH (20)', 150 - p.textW('REFRESH (20)') / 2, 708, '#5a3d10');
  p.rect(225, 700, 66, 26, P.teal2); p.frame(225, 700, 66, 26, P.teal0);
  p.text('DONE', 258 - p.textW('DONE') / 2, 708, P.teal3);
}

export function renderPixelShop(canvas) {
  const p = new PX();
  drawShopPixel(p);
  canvas.width = W * SCALE; canvas.height = H * SCALE;
  p.render(canvas.getContext('2d'));
}
