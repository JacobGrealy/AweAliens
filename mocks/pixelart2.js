// True pixel-art renderer: author directly on a coarse grid with a limited
// palette, 1px outlines, checker dithering and a 4x6 bitmap font. No vectors,
// no downsampling — every texel is placed by hand (procedurally, but at
// pixel granularity). Grid 240x520 upscaled 3x -> 720x1560.

const W = 240, H = 520, SCALE = 3;

// 4x6 bitmap font (rows of 4 chars, '#' = on)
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
  L: ['#...', '#...', '#...', '#...', '#...', '####'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#', '#..#'],
  O: ['.##.', '#..#', '#..#', '#..#', '#..#', '.##.'],
  P: ['###.', '#..#', '#..#', '###.', '#...', '#...'],
  R: ['###.', '#..#', '#..#', '###.', '#..#', '#..#'],
  S: ['.###', '#...', '.##.', '...#', '#...', '###.'],
  T: ['####', '..#.', '..#.', '..#.', '..#.', '..#.'],
  U: ['#..#', '#..#', '#..#', '#..#', '#..#', '.##.'],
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
  ' ': ['....', '....', '....', '....', '....', '....'],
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
  text(str, x, y, c) {
    let cx = x;
    for (const ch of str.toUpperCase()) {
      const g = FONT[ch] || FONT['?'];
      for (let r = 0; r < 6; r++) for (let i = 0; i < 4; i++) if (g[r][i] === '#') this.set(cx + i, y + r, c);
      cx += 5;
    }
  }
  textW(str) { return str.length * 5; }
  render(ctx) {
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = this.buf[y * W + x];
      if (c != null) { ctx.fillStyle = c; ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE); }
    }
  }
}

// palette
const P = {
  sky0: '#5a4a7a', sky1: '#8a6a92', sky2: '#c88a98', sky3: '#e8b0a0',
  cloud: '#e8c8d8', star: '#fff6e0',
  grass0: '#3f7f2f', grass1: '#4c8f3f', grass2: '#6fbf44',
  wood0: '#b98a52', wood1: '#96683a', wood2: '#6d4522', wood3: '#3a2712', wood4: '#c9a06a',
  red: '#d8402f', red2: '#b2342a',
  cream: '#fff6e0', cream2: '#f5e6c8', tan: '#e8d8b8',
  teal0: '#2a5a6a', teal1: '#35697a', teal2: '#4a8fa0', teal3: '#cfe8f0',
  gray0: '#c9c9c9', gray1: '#9e9e9e', gray2: '#757575', gray3: '#5f5f5f',
  ink: '#2a1c12', yel: '#ffd23e', yel2: '#ffe98a',
  grn: '#7ec850', blu: '#7ab0ff', pnk: '#ff7ab0', brn: '#b0563a',
};

export function drawShopPixel(p) {
  // ---- dusk sky with dithered bands ----
  p.rect(0, 0, W, 60, P.sky0);
  p.rect(0, 60, W, 50, P.sky1);
  p.rect(0, 110, W, 40, P.sky2);
  p.rect(0, 150, W, 34, P.sky3);
  p.ditherRow(59, P.sky0, P.sky1); p.ditherRow(60, P.sky1, P.sky0);
  p.ditherRow(109, P.sky1, P.sky2); p.ditherRow(110, P.sky2, P.sky1);
  p.ditherRow(149, P.sky2, P.sky3); p.ditherRow(150, P.sky3, P.sky2);
  // stars + clouds
  for (const [x, y] of [[20, 12], [90, 8], [160, 16], [220, 10], [130, 30]]) p.set(x, y, P.star);
  p.ellipse(50, 26, 16, 5, P.cloud); p.ellipse(40, 30, 10, 4, P.cloud);
  p.ellipse(190, 20, 13, 4, P.cloud);
  // ---- background trees / fence / ufo ----
  p.line(24, 184, 24, 150, P.wood3); // pine trunk
  for (let i = 0; i < 3; i++) { const yy = 150 + i * 10; p.ellipse(24, yy, 12 - i * 3, 6, P.grass0); }
  p.ellipse(216, 160, 14, 12, P.grass1); p.rect(214, 170, 4, 14, P.wood3);
  p.rect(0, 182, W, 2, P.wood2);
  for (let x = 8; x < W; x += 24) p.rect(x, 176, 2, 8, P.wood2);
  p.ellipse(212, 172, 12, 3, P.gray0); p.ellipse(212, 170, 7, 3, P.teal3);
  // ---- grass ----
  p.rect(0, 184, W, 116, P.grass1);
  p.rect(0, 184, W, 10, P.grass0);
  for (let i = 0; i < 60; i++) { const x = (i * 37) % W, y = 190 + ((i * 53) % 100); p.set(x, y, P.grass2); p.set(x + 1, y, P.grass0); }

  // ---- hanging sign ----
  p.rect(70, 0, 2, 32, P.wood3); p.rect(168, 0, 2, 32, P.wood3);
  p.rect(52, 30, 136, 68, P.wood1); p.frame(52, 30, 136, 68, P.wood3);
  p.rect(54, 32, 132, 3, P.wood0);
  p.text('CONCESSION', 52 + (136 - p.textW('CONCESSION')) / 2, 40, P.cream2);
  p.text('STAND', 52 + (136 - p.textW('STAND')) / 2, 50, P.cream2);
  p.rect(62, 62, 116, 14, P.tan); p.frame(62, 62, 116, 14, P.wood2);
  p.text('CARDS & UPGRADES', 62 + (116 - p.textW('CARDS & UPGRADES')) / 2, 66, P.wood2);
  p.text('BUY - TRADE', 52 + (136 - p.textW('BUY - TRADE')) / 2, 84, P.cream2);

  // ---- awning ----
  for (let x = 40; x < 200; x += 8) p.rect(x, 100, 8, 24, ((x - 40) / 8) % 2 ? P.cream : P.red);
  for (let x = 40; x < 200; x += 8) p.rect(x, 124, 8, 4, ((x - 40) / 8) % 2 ? P.red : P.cream);
  p.rect(40, 98, 160, 2, P.ink);

  // ---- stand body ----
  p.rect(48, 128, 144, 86, P.wood3);
  p.rect(40, 128, 8, 86, P.wood1); p.rect(192, 128, 8, 86, P.wood1);
  // string lights
  for (let x = 52; x < 188; x += 12) { p.set(x, 132, P.yel2); p.set(x, 133, P.yel); }
  // left shelves
  p.rect(56, 152, 40, 2, P.wood4); p.rect(56, 172, 40, 2, P.wood4);
  p.rect(58, 144, 8, 8, P.blu); p.rect(68, 144, 8, 8, P.yel); p.rect(78, 144, 8, 8, P.grn);
  p.rect(58, 164, 8, 8, P.pnk); p.rect(68, 164, 8, 8, P.red); p.rect(78, 164, 8, 8, P.wood4);
  // popcorn machine
  p.rect(160, 142, 26, 30, P.red); p.rect(163, 146, 20, 18, P.cream);
  p.ellipse(168, 152, 4, 3, '#fff'); p.ellipse(176, 150, 4, 3, '#fff'); p.ellipse(172, 158, 4, 3, '#fff');
  p.rect(158, 138, 30, 5, P.cream); p.rect(160, 138, 6, 5, P.red); p.rect(172, 138, 6, 5, P.red); p.rect(184, 138, 4, 5, P.red);
  p.rect(168, 172, 10, 6, P.red2);
  // ---- clerk raccoon ----
  // arms up
  p.line(108, 178, 96, 158, P.ink); p.line(108, 177, 97, 159, P.gray1);
  p.line(132, 178, 144, 158, P.ink); p.line(132, 177, 143, 159, P.gray1);
  p.ellipse(96, 156, 4, 4, P.gray2); p.ellipse(144, 156, 4, 4, P.gray2);
  // body + apron
  p.ellipse(120, 186, 20, 16, P.gray1);
  p.ellipse(120, 190, 12, 11, P.cream2);
  p.set(120, 188, P.wood2); p.set(118, 186, P.wood2); p.set(122, 186, P.wood2);
  // head
  p.ellipse(110, 146, 5, 5, P.gray1); p.ellipse(130, 146, 5, 5, P.gray1);
  p.ellipse(110, 146, 2, 2, P.wood3); p.ellipse(130, 146, 2, 2, P.wood3);
  p.ellipse(120, 158, 16, 14, P.gray1);
  p.rect(106, 154, 28, 7, P.wood3); // mask band
  p.ellipse(112, 157, 4, 4, '#fff'); p.ellipse(128, 157, 4, 4, '#fff');
  p.set(113, 158, P.ink); p.set(129, 158, P.ink);
  p.ellipseOutline(112, 157, 5, 5, P.ink); p.ellipseOutline(128, 157, 5, 5, P.ink); // glasses
  p.line(117, 157, 123, 157, P.ink);
  p.ellipse(120, 166, 6, 4, P.cream2); p.set(120, 164, P.ink);

  // ---- counter + bunting ----
  p.rect(36, 214, 168, 18, P.wood1); p.rect(38, 216, 164, 3, P.wood0);
  p.rect(48, 232, 144, 30, P.wood1);
  p.rect(48, 232, 144, 2, P.wood3);
  for (let x = 56; x < 192; x += 24) p.rect(x, 236, 1, 24, P.wood2); // plank seams
  const bun = [P.red, P.yel, P.blu, P.grn, P.pnk];
  for (let i = 0, x = 44; x < 196; x += 14, i++) {
    for (let j = 0; j < 6; j++) p.rect(x + j, 236 + j, 14 - j * 2, 1, bun[i % 5]);
  }
  p.rect(48, 232, 144, 2, P.wood3);
  // crates left
  p.rect(16, 200, 28, 26, P.wood4); p.frame(16, 200, 28, 26, P.wood2); p.line(16, 200, 44, 226, P.wood2); p.line(44, 200, 16, 226, P.wood2);
  p.rect(20, 226, 28, 26, P.wood1); p.frame(20, 226, 28, 26, P.wood2);
  // plant right
  p.rect(204, 240, 20, 4, P.brn); p.rect(206, 244, 16, 14, P.brn);
  p.ellipse(214, 232, 3, 8, P.grass1); p.ellipse(208, 236, 3, 6, P.grass1); p.ellipse(220, 236, 3, 6, P.grass1);
  p.set(214, 226, P.pnk);
  // foreground grass tufts + flowers
  for (let i = 0; i < 26; i++) {
    const x = (i * 29 + 7) % W, y = 266 + ((i * 17) % 30);
    p.set(x, y, P.grass0); p.set(x + 1, y - 1, P.grass2); p.set(x - 1, y - 1, P.grass2);
  }
  for (const [fx, fy, fc] of [[30, 280, P.pnk], [70, 292, P.yel], [150, 284, P.pnk], [186, 294, P.yel], [110, 296, P.blu]]) {
    p.set(fx, fy, fc); p.set(fx - 1, fy + 1, fc); p.set(fx + 1, fy + 1, fc); p.set(fx, fy + 1, P.yel2);
  }

  // ================= SHOP UI PANEL =================
  p.rect(8, 300, 224, 216, P.teal0); p.frame(8, 300, 224, 216, P.ink);
  p.frame(10, 302, 220, 212, P.teal2);
  p.set(14, 306, P.teal3); p.set(225, 306, P.teal3); p.set(14, 510, P.teal3); p.set(225, 510, P.teal3);
  // banner
  p.rect(70, 306, 100, 22, P.tan); p.frame(70, 306, 100, 22, P.wood2);
  p.text('SELECT CARDS', 70 + (100 - p.textW('SELECT CARDS')) / 2, 309, P.wood2);
  p.text('TO UPGRADE', 70 + (100 - p.textW('TO UPGRADE')) / 2, 318, P.wood2);
  // slots 4x2
  const prices = ['[100]', '[100]', '[150]', '[200]', '[100]', '[150]', '[200]', '[200]'];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const x = 14 + c * 52, y = 334 + r * 62;
    p.rect(x, y, 48, 56, P.teal1); p.frame(x, y, 48, 56, P.teal0);
    // dashed inner border
    for (let i = 2; i < 46; i += 4) { p.set(x + i, y + 2, P.teal3); p.set(x + i, y + 53, P.teal3); }
    for (let j = 2; j < 54; j += 4) { p.set(x + 2, y + j, P.teal3); p.set(x + 45, y + j, P.teal3); }
    if (r === 1 && c === 1) {
      // revealed card
      p.rect(x + 8, y + 6, 32, 40, P.cream2); p.frame(x + 8, y + 6, 32, 40, P.ink);
      p.ellipse(x + 24, y + 18, 8, 8, P.gray1); p.rect(x + 16, y + 30, 16, 3, P.wood2); p.rect(x + 16, y + 36, 16, 3, P.wood2);
    } else {
      p.text('?', x + 21, y + 14, P.teal3);
    }
    p.text(prices[r * 4 + c], x + (48 - p.textW(prices[r * 4 + c])) / 2, y + 40, P.yel);
  }
  // buttons
  p.rect(60, 470, 80, 20, P.yel); p.frame(60, 470, 80, 20, '#8a6a1a');
  p.text('REFRESH (20)', 60 + (80 - p.textW('REFRESH (20)')) / 2, 477, '#5a3d10');
  p.rect(150, 470, 50, 20, P.teal2); p.frame(150, 470, 50, 20, P.teal0);
  p.text('DONE', 150 + (50 - p.textW('DONE')) / 2, 477, P.teal3);
}

export function renderPixelShop(canvas) {
  const p = new PX();
  drawShopPixel(p);
  canvas.width = W * SCALE; canvas.height = H * SCALE;
  p.render(canvas.getContext('2d'));
}
