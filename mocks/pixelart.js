// Pixel-art proof pipeline: draw at low internal resolution, then
// nearest-neighbor upscale to the display canvas for a true pixel look.
// Internal res 240x520 (3x of 720x1560).

export const IW = 240, IH = 520;

const P = {
  night0: '#06121c', night1: '#14465a', star: '#f5f0e1',
  wood0: '#3e2723', wood1: '#4e342e', wood2: '#5d4037', wood3: '#6d4c41', wood4: '#8d6e63',
  cream: '#f5f0e1', creamSh: '#d9cfae',
  red: '#d8433b', redD: '#9e2f2a', redL: '#e85a50',
  teal: '#9fd8cb', gold: '#ffd700', goldD: '#c9a227',
  ink: '#141414', pave: '#37474f', paveD: '#263238',
  fur: '#9e9e9e', furD: '#757575', mask: '#212121',
};

export class Pix {
  constructor() {
    this.c = document.createElement('canvas');
    this.c.width = IW; this.c.height = IH;
    this.g = this.c.getContext('2d');
  }
  px(x, y, col) { this.g.fillStyle = col; this.g.fillRect(x | 0, y | 0, 1, 1); }
  rect(x, y, w, h, col) { this.g.fillStyle = col; this.g.fillRect(x | 0, y | 0, w | 0, h | 0); }
  disc(cx, cy, r, col) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) this.px(cx + x, cy + y, col);
  }
  ring(cx, cy, r, col) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (d <= r * r && d > (r - 1) * (r - 1)) this.px(cx + x, cy + y, col);
    }
  }
  // checkerboard dither between two colors by t (0..1)
  dither(x, y, w, h, a, b, t) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const on = ((xx + yy) & 1) === 0;
      this.px(xx, yy, on ? (t > 0.5 ? a : b) : (t > 0.5 ? b : a));
    }
  }
  // vertical gradient with dithered band boundary
  vgrad(x, y, w, h, top, bot, bands = 4) {
    const bh = h / bands;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const col = i < bands - 1 ? mix(top, bot, t) : bot;
      this.rect(x, y + i * bh, w, Math.ceil(bh), col);
      if (i < bands - 1) {
        const nt = (i + 1) / (bands - 1);
        const ncol = mix(top, bot, nt);
        for (let xx = x; xx < x + w; xx++) {
          if (((xx + i) & 1) === 0) this.px(xx, y + (i + 1) * bh - 1, ncol);
          if (((xx + i + 1) & 1) === 0) this.px(xx, y + (i + 1) * bh - 2, ncol);
        }
      }
    }
  }
}

function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(c1, c2, t) {
  const a = hex(c1), b = hex(c2);
  const r = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return '#' + r.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// --- pixel shop scene ---
function drawShop(p) {
  // sky
  p.vgrad(0, 0, IW, 70, P.night0, P.night1, 4);
  for (let i = 0; i < 26; i++) p.px((i * 37) % IW, 4 + ((i * 23) % 50), P.star);
  // moon
  p.disc(206, 24, 8, P.cream); p.disc(203, 21, 2, P.creamSh);
  // back wall
  p.rect(0, 60, IW, IH - 60, P.wood2);
  for (let y = 74; y < IH; y += 18) p.hlineSafe(p, 0, y, IW, P.wood1);
  for (let i = 0; i < 8; i++) p.px(20 + ((i * 61) % (IW - 40)), 80 + ((i * 47) % 300), P.wood1);
  // dither shadow low on wall
  for (let y = 300; y < 400; y++) for (let x = 0; x < IW; x++) if (((x + y) & 3) === 0) p.px(x, y, P.wood1);
  // awning stripes + scallop
  for (let x = 0; x < IW; x += 20) {
    const col = (x / 20) % 2 ? P.cream : P.red;
    p.rect(x, 0, 20, 34, col);
    p.rect(x + 15, 0, 5, 34, col === P.red ? P.redD : P.creamSh);
    for (let s = 0; s < 10; s++) p.rect(x + s, 34 + (9 - Math.abs(s - 5) * 2 > 0 ? 0 : 0) + 0, 1, 0);
    // scallop triangle
    for (let row = 0; row < 6; row++) {
      const wHalf = 10 - row;
      p.rect(x + 10 - wHalf, 34 + row, wHalf * 2, 1, col);
    }
  }
  p.hlineSafe(p, 0, 34, IW, P.ink);
  p.rect(0, 40, IW, 4, 'rgba(0,0,0,0.35)');
  // string lights
  for (let x = 8; x < IW; x += 22) {
    const y = 44 + Math.round(Math.sin(x / 30) * 2);
    p.px(x, y, P.gold); p.px(x - 1, y, P.goldD); p.px(x + 1, y, P.goldD); p.px(x, y - 1, P.goldD); p.px(x, y + 1, P.goldD);
  }
  // shelf + jars
  p.rect(10, 100, IW - 20, 3, P.wood1);
  p.rect(10, 103, IW - 20, 2, 'rgba(0,0,0,0.3)');
  const jar = (jx, r, body) => {
    p.disc(jx, 100 - r, r, body); p.ring(jx, 100 - r, r, P.ink);
    p.rect(jx - r + 1, 100 - r * 2 - 1, r * 2 - 2, 2, P.wood1);
    p.px(jx - 1, 100 - r - 2, P.cream);
  };
  jar(30, 5, P.gold); jar(48, 4, P.teal); jar(64, 5, P.red);
  // popcorn machine
  p.rect(176, 78, 30, 20, P.red); p.rect(179, 81, 24, 11, P.teal);
  p.ring(179, 81, 0, P.ink);
  for (let i = 0; i < 5; i++) p.px(182 + i * 4, 86 - (i % 2) * 3, P.cream);
  p.rect(176, 98, 30, 2, P.ink);
  // menu board
  p.rect(14, 78, 30, 20, P.paveD);
  for (let i = 0; i < 3; i++) p.rect(17, 82 + i * 5, 22 - (i % 2) * 6, 1, P.cream);
  // counter
  p.rect(0, 400, IW, 4, P.wood4);
  p.hlineSafe(p, 0, 400, IW, P.ink);
  p.rect(0, 404, IW, 40, P.wood3);
  for (let x = 8; x < IW; x += 26) { p.rect(x, 408, 20, 30, P.wood2); p.ringRect(p, x, 408, 20, 30); }
  // counter props
  p.rect(196, 386, 10, 14, P.teal);
  for (let i = 0; i < 4; i++) p.px(180 + i * 3, 396 - (i % 2) * 3, P.cream);
  p.rect(178, 396, 12, 4, P.red);
  // Rascal
  p.disc(32, 386, 10, P.fur);
  p.rect(24, 382, 16, 5, P.mask);
  p.px(28, 384, P.gold); p.px(36, 384, P.gold);
  p.rect(26, 372, 12, 4, P.cream);
  p.disc(24, 396, 3, P.furD); p.disc(40, 396, 3, P.furD);
  // floor
  p.vgrad(0, 444, IW, IH - 444, P.paveD, P.pave, 3);
  for (let y = 452; y < IH; y += 10) p.hlineSafe(p, 0, y, IW, P.paveD);
  // foreground rail
  p.rect(0, IH - 34, IW, 34, P.wood2);
  p.rect(0, IH - 34, IW, 3, P.wood4);
  p.hlineSafe(p, 0, IH - 34, IW, P.ink);
  for (let x = 10; x < IW; x += 30) p.rect(x, IH - 31, 2, 31, P.wood1);
}

// helpers that need the pix object
Pix.prototype.hlineSafe = function (p, x, y, w, col) { this.rect(x, y, w, 1, col); };
Pix.prototype.ringRect = function (p, x, y, w, h) {
  this.rect(x, y, w, 1, P.ink); this.rect(x, y + h - 1, w, 1, P.ink);
  this.rect(x, y, 1, h, P.ink); this.rect(x + w - 1, y, 1, h, P.ink);
};

/** Render the pixel shop into a display canvas (720x1560) with nearest upscale. */
export function renderShop(target) {
  const p = new Pix();
  drawShop(p);
  const g = target.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, target.width, target.height);
  g.drawImage(p.c, 0, 0, target.width, target.height);
}
// --- pixel rest / locker / lost&found / map ---
function drawRest(p) {
  p.rect(0, 0, IW, IH, P.wood1);
  for (let y = 20; y < IH; y += 24) p.rect(0, y, IW, 1, P.wood0);
  for (let i = 0; i < 10; i++) p.rect(10 + ((i * 53) % (IW - 30)), 10 + ((i * 71) % 300), 26, 1, P.wood0);
  // window + moon
  p.rect(160, 30, 46, 36, P.night0);
  p.vgradRect(p, 160, 30, 46, 36);
  p.disc(192, 42, 5, P.cream);
  p.rect(160, 30, 46, 2, P.ink); p.rect(160, 64, 46, 2, P.ink);
  p.rect(160, 30, 2, 36, P.ink); p.rect(204, 30, 2, 36, P.ink);
  p.rect(182, 30, 2, 36, P.ink); p.rect(160, 47, 46, 2, P.ink);
  // caged lamp + pool
  p.rect(120, 0, 2, 30, P.ink);
  p.rect(114, 30, 12, 16, P.gold);
  for (let a = 0; a < 4; a++) p.rect(113 + a * 4, 28, 1, 20, P.ink);
  p.disc(120, 38, 2, '#fff2cc');
  for (let y = 60; y < 150; y++) for (let x = 90; x < 150; x++) if (((x + y) & 3) === 0 && (y - 60) > Math.abs(x - 120)) p.px(x, y, 'rgba(255,215,0,0.10)');
  p.disc(120, 150, 26, 'rgba(255,215,0,0.10)');
  // pegboard + tools
  p.rect(16, 80, 60, 46, P.wood2); p.ringRect2(p, 16, 80, 60, 46);
  p.rect(28, 86, 2, 32, P.fur); p.disc(29, 88, 3, P.furD);
  p.rect(46, 86, 2, 24, P.fur); p.rect(42, 86, 10, 2, P.fur);
  p.rect(62, 86, 2, 30, P.fur); p.disc(63, 116, 4, P.furD);
  // poster
  p.rect(196, 84, 36, 46, P.cream); p.ringRect2(p, 196, 84, 36, 46);
  for (let r = 0; r < 6; r++) p.rect(202 + r, 92 + r, 22 - r * 2, 1, P.red);
  p.rect(200, 116, 28, 1, P.mask); p.rect(200, 122, 28, 1, P.mask);
  // bench
  p.rect(60, 330, 120, 12, P.wood3); p.ringRect2(p, 60, 330, 120, 12);
  p.rect(66, 342, 10, 22, P.wood1); p.rect(164, 342, 10, 22, P.wood1);
  p.rect(96, 320, 8, 10, P.teal);
  p.rect(140, 318, 22, 12, P.red); p.ringRect2(p, 140, 318, 22, 12);
  // cot
  p.rect(176, 356, 56, 16, P.pave); p.ringRect2(p, 176, 356, 56, 16);
  p.rect(176, 356, 20, 16, P.teal);
  // floor + rail
  p.vgrad(0, 380, IW, IH - 380, P.wood0, P.wood1, 3);
  for (let y = 388; y < IH; y += 12) p.rect(0, y, IW, 1, P.wood0);
  p.rect(0, IH - 26, IW, 26, P.wood2); p.rect(0, IH - 26, IW, 2, P.wood4);
  p.rect(0, IH - 26, IW, 1, P.ink);
  for (let x = 8; x < IW; x += 26) p.rect(x, IH - 24, 2, 24, P.wood1);
}
function drawLocker(p) {
  p.vgrad(0, 0, IW, IH, '#1b262c', '#37474f', 5);
  for (let x = 40; x < IW; x += 40) p.rect(x, 0, 1, IH, '#263238');
  for (let y = 20; y < IH; y += 32) for (let x = 20; x < IW; x += 40) p.px(x, y, '#455a64');
  // overhead light + pool
  p.rect(104, 8, 32, 5, '#455a64'); p.disc(120, 14, 3, '#fff2cc');
  for (let y = 20; y < 150; y++) for (let x = 80; x < 160; x++) if (((x + y) & 3) === 0 && (y - 20) > Math.abs(x - 120) * 0.8) p.px(x, y, 'rgba(255,242,204,0.10)');
  // three lockers
  const cw = 62, gap = 8;
  const x0 = 120 - ((3 * cw + 2 * gap) / 2);
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    const open = i === 1;
    p.rect(x - 2, 142, cw + 4, 88, open ? '#10181c' : '#37474f');
    p.rect(x - 2, 142, cw + 4, 3, '#455a64');
    p.ringRect2(p, x - 2, 142, cw + 4, 88);
    if (open) {
      p.disc(x + cw / 2, 186, 20, 'rgba(255,215,0,0.12)');
      p.rect(x + 18, 146, 2, 22, P.wood3); p.disc(x + 19, 170, 3, P.wood3);
    } else {
      for (let v = 0; v < 3; v++) p.rect(x + 16, 150 + v * 6, 30, 2, P.ink);
      for (let y = 142; y < 230; y++) for (let x2 = x - 2; x2 < x + 8; x2++) if (((x2 + y) & 3) === 0) p.px(x2, y, 'rgba(0,0,0,0.3)');
      if (i === 2) { p.rect(x + 40, 156, 14, 10, P.cream); p.rect(x + 42, 159, 10, 1, P.mask); p.rect(x + 42, 162, 10, 1, P.mask); }
    }
    p.rect(x + cw - 8, 182, 3, 9, P.gold);
    p.rect(x + 18, 216, 16, 7, P.cream); p.ringRect2(p, x + 18, 216, 16, 7);
  }
  // floor + bench + rail
  p.vgrad(0, 236, IW, IH - 236, P.wood0, P.wood2, 3);
  for (let y = 244; y < IH; y += 12) p.rect(0, y, IW, 1, P.wood0);
  p.rect(20, 360, 22, 5, P.wood4);
  p.rect(0, IH - 30, IW, 30, P.wood2); p.rect(0, IH - 30, IW, 2, P.wood3);
  p.rect(0, IH - 30, IW, 1, P.ink);
  for (let x = 10; x < IW; x += 30) p.rect(x, IH - 28, 2, 28, P.wood1);
}
function drawLostFound(p) {
  p.vgrad(0, 0, IW, IH, '#263238', '#455a64', 5);
  for (let y = 16; y < IH; y += 18) p.rect(0, y, IW, 1, '#1f2329');
  // shelves + crates/canisters
  for (const sy of [86, 122]) {
    p.rect(8, sy, IW - 16, 3, P.wood1); p.rect(8, sy + 3, IW - 16, 2, 'rgba(0,0,0,0.3)');
    for (let i = 0; i < 5; i++) {
      const bx = 14 + i * 44;
      if (i % 2) { p.rect(bx, sy - 16, 18, 16, '#8a8f98'); p.rect(bx, sy - 10, 18, 3, P.teal); p.rect(bx + 3, sy - 19, 12, 3, '#6b6f76'); }
      else { p.rect(bx, sy - 15, 26, 15, P.wood3); p.ringRect2(p, bx, sy - 15, 26, 15); p.rect(bx + 10, sy - 11, 7, 3, P.cream); }
    }
  }
  // hanging sign + bulb
  p.rect(78, 0, 2, 18, P.ink); p.rect(160, 0, 2, 18, P.ink);
  p.rect(66, 18, 108, 15, P.cream); p.ringRect2(p, 66, 18, 108, 15);
  p.rect(206, 0, 2, 26, P.ink); p.disc(207, 30, 3, P.gold);
  for (let a = 0; a < 3; a++) p.rect(203 + a * 3, 26, 1, 8, P.ink);
  // floor loot
  p.vgrad(0, 300, IW, IH - 300, P.paveD, P.pave, 3);
  for (let y = 308; y < IH; y += 10) p.rect(0, y, IW, 1, P.paveD);
  p.rect(14, 300, 44, 34, P.wood3); p.ringRect2(p, 14, 300, 44, 34);
  p.rect(20, 308, 14, 5, P.cream);
  p.disc(80, 322, 8, P.red); p.ring(80, 322, 8, P.ink); p.px(77, 319, '#fff');
  p.rect(96, 306, 2, 22, P.wood1); p.disc(104, 302, 6, P.paveD);
  for (let i = 0; i < 12; i++) p.px((i * 41) % IW, 150 + ((i * 67) % 140), 'rgba(255,255,255,0.12)');
  // foreground crate
  p.rect(-6, IH - 60, 70, 60, P.wood3); p.ringRect2(p, -6, IH - 60, 70, 60);
  p.rect(10, IH - 50, 16, 6, P.cream);
  p.rect(0, IH - 12, IW, 12, P.paveD);
}
function drawMap(p) {
  p.vgrad(0, 0, IW, IH, '#f6eeda', '#e8dcbd', 5);
  for (let i = 0; i < 6; i++) p.disc(40 + ((i * 71) % 160), 60 + ((i * 97) % 380), 12 + (i % 3) * 6, 'rgba(201,182,138,0.25)');
  p.rect(6, 6, IW - 12, IH - 12, 'rgba(0,0,0,0)');
  p.ringRect2(p, 6, 6, IW - 12, IH - 12);
  p.ringRect2(p, 10, 10, IW - 20, IH - 20);
  // trail + nodes
  const pts = [[120, 470], [90, 420], [150, 420], [120, 370], [80, 320], [160, 320], [120, 270], [90, 220], [150, 220], [120, 170], [120, 90]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    for (let t = 0; t <= 1; t += 0.06) p.px(ax + (bx - ax) * t, ay + (by - ay) * t, '#6d4c41');
  }
  for (const [x, y] of pts) { p.disc(x, y, 6, P.cream); p.ring(x, y, 6, '#4e342e'); }
  p.disc(120, 470, 8, 'rgba(0,0,0,0)'); p.ring(120, 470, 8, '#2e7d32');
  // compass + legend
  p.ring(206, 470, 12, '#4e342e');
  p.rect(205, 460, 2, 20, '#4e342e'); p.rect(196, 469, 20, 2, '#4e342e');
  p.rect(16, 452, 60, 30, '#faf3dc'); p.ringRect2(p, 16, 452, 60, 30);
  for (let i = 0; i < 3; i++) p.rect(22, 458 + i * 8, 26, 2, '#6d4c41');
}
Pix.prototype.vgradRect = function (p, x, y, w, h) { this.vgrad(x, y, w, h, P.night0, P.night1, 3); };
Pix.prototype.ringRect2 = function (p, x, y, w, h) { this.ringRect(p, x, y, w, h); };

export function renderRest(target) { ups(target, drawRest); }
export function renderLocker(target) { ups(target, drawLocker); }
export function renderLostFound(target) { ups(target, drawLostFound); }
export function renderMap(target) { ups(target, drawMap); }
function ups(target, fn) {
  const p = new Pix(); fn(p);
  const g = target.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, target.width, target.height);
  g.drawImage(p.c, 0, 0, target.width, target.height);
}
