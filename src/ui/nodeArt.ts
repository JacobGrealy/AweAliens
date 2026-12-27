import Phaser from 'phaser';

/** Shared pulp vector-art helpers for diegetic node/map backdrops.
 *  Layered the way a point-and-click scene is: graded backdrop, midground
 *  props with contact shadows, light pools, and a dark foreground frame. */

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function mix(c1: number, c2: number, t: number): number {
  const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
  const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
  return ((lerp(r1, r2, t) << 16) | (lerp(g1, g2, t) << 8) | lerp(b1, b2, t)) | 0;
}

/** Vertical gradient fake via bands (safe across Phaser versions). */
export function vBands(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, top: number, bottom: number, n = 10): void {
  const bh = h / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle(mix(top, bottom, i / (n - 1)), 1);
    g.fillRect(x, y + i * bh, w, bh + 1);
  }
}

export function glow(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, color: number, alpha = 0.22): void {
  g.fillStyle(color, alpha);
  g.fillCircle(x, y, r);
}

/** Soft contact shadow under a prop. */
export function shadow(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, alpha = 0.3): void {
  g.fillStyle(0x000000, alpha);
  g.fillEllipse(x, y, w, h);
}

/** Receding floor: trapezoid + converging seams. */
export function perspFloor(g: Phaser.GameObjects.Graphics, w: number, h: number, yTop: number, base: number, seam: number): void {
  vBands(g, 0, yTop, w, h - yTop, mix(base, 0x000000, 0.35), base, 6);
  g.lineStyle(2, seam, 0.7);
  const vpx = w / 2;
  for (let i = -3; i <= 3; i++) g.lineBetween(vpx + i * (w / 6), h, vpx + i * (w / 24), yTop);
  for (let k = 1; k <= 3; k++) {
    const t = k / 4;
    const y = yTop + (h - yTop) * t * t;
    g.lineBetween(lerp(0, w, t * 0.4), y, lerp(w, 0, t * 0.4) , y);
  }
}

/** Dark foreground framing bands (doorframe / post silhouettes). */
export function frameSilhouettes(g: Phaser.GameObjects.Graphics, w: number, h: number): void {
  g.fillStyle(0x0d0d10, 0.9);
  g.fillRect(0, 0, 26, h);
  g.fillRect(w - 26, 0, 26, h);
  g.fillTriangle(0, 0, 90, 0, 0, 120);
  g.fillTriangle(w, 0, w - 90, 0, w, 120);
}

export function stars(g: Phaser.GameObjects.Graphics, w: number, hTop: number, n: number): void {
  g.fillStyle(0xffffff, 0.85);
  for (let i = 0; i < n; i++) g.fillCircle((i * 97) % w, 14 + ((i * 53) % hTop), 1.6);
}

export function plankWall(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, base: number, line: number, step = 56): void {
  vBands(g, x, y, w, h, mix(base, 0x000000, 0.3), base, 8);
  g.lineStyle(2, line, 0.7);
  for (let yy = y + step; yy < y + h; yy += step) g.lineBetween(x, yy, x + w, yy);
  g.lineStyle(1, line, 0.4);
  for (let i = 0; i < 14; i++) {
    const yy = y + (((i * 89) % h) + 6);
    const xx = x + ((i * 137) % (w - 120));
    g.lineBetween(xx, yy, xx + 90, yy);
  }
  g.fillStyle(line, 0.9);
  for (let i = 0; i < 6; i++) g.fillCircle(x + ((i * 137) % w), y + ((i * 211) % h), 4);
}

export function crate(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(0xffffff, 0.08);
  g.fillRect(x, y, w, h * 0.3);
  g.lineStyle(2, 0x1b1b1b, 0.65);
  g.strokeRect(x, y, w, h);
  g.lineBetween(x, y + h / 2, x + w, y + h / 2);
  g.lineBetween(x + w / 2, y, x + w / 2, y + h);
  g.fillStyle(0xf5f0e1, 0.9);
  g.fillRect(x + w / 2 - 11, y + 6, 22, 9);
}

export function jar(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, body: number): void {
  g.fillStyle(body, 0.92);
  g.fillCircle(x, y, r);
  g.fillStyle(0x4e342e, 1);
  g.fillRect(x - r * 0.7, y - r - 4, r * 1.4, 5);
  g.fillStyle(0xffffff, 0.5);
  g.fillCircle(x - r * 0.3, y - r * 0.3, r * 0.3);
}

/** Rascal the raccoon: head + mask + cap + paws hooked over the counter. */
export function rascal(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  glow(g, x, y, 46, 0xffd700, 0.12);
  shadow(g, x, y + 34, 70, 16, 0.35);
  g.fillStyle(0x9e9e9e, 1);
  g.fillCircle(x, y, 30);
  g.fillTriangle(x - 22, y - 20, x - 8, y - 36, x, y - 14);
  g.fillTriangle(x + 22, y - 20, x + 8, y - 36, x, y - 14);
  g.fillStyle(0x212121, 1);
  g.fillRect(x - 20, y - 10, 40, 14);
  g.fillStyle(0xffd700, 1);
  g.fillCircle(x - 10, y - 4, 4);
  g.fillCircle(x + 10, y - 4, 4);
  g.fillStyle(0x212121, 1);
  g.fillCircle(x, y + 8, 4);
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(x - 16, y - 46, 32, 12);
  g.fillTriangle(x - 16, y - 46, x + 16, y - 46, x, y - 62);
  g.fillStyle(0x757575, 1);
  g.fillCircle(x - 26, y + 26, 9);
  g.fillCircle(x + 26, y + 26, 9);
}

/** Rascal's outdoor concession stall. */
export function shopBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  // graded night sky
  vBands(g, 0, 0, w, 200, 0x06121c, 0x14465a, 8);
  stars(g, w, 150, 40);
  glow(g, w - 70, 70, 46, 0xf5f0e1, 0.3);
  g.fillStyle(0xf5f0e1, 1);
  g.fillCircle(w - 70, 70, 24);
  g.fillStyle(0xd9cfae, 0.5);
  g.fillCircle(w - 78, 64, 6);
  g.fillCircle(w - 62, 78, 4);
  g.lineStyle(2, 0xf5f0e1, 0.5);
  g.strokeCircle(w - 70, 70, 33);

  // back wall, graded + planks
  plankWall(g, 0, 170, w, h - 170, 0x5d4037, 0x4e342e, 56);
  // warm light pool on the wall from the string lights
  glow(g, w / 2, 300, 220, 0xffb74d, 0.1);

  // awning + cast shadow on wall
  g.fillStyle(0x000000, 0.35);
  g.fillRect(0, 132, w, 26);
  for (let x = 0; x < w; x += 60) {
    const col = (x / 60) % 2 ? 0xf5f0e1 : 0xd8433b;
    g.fillStyle(col, 1);
    g.fillRect(x, 0, 60, 100);
    g.fillStyle(0x000000, 0.12);
    g.fillRect(x + 44, 0, 16, 100);
    g.fillTriangle(x, 100, x + 60, 100, x + 30, 132);
  }
  g.lineStyle(3, 0x1b1b1b, 0.8);
  g.lineBetween(0, 100, w, 100);

  // string lights with halos + droop
  g.lineStyle(2, 0x1b1b1b, 0.9);
  g.beginPath();
  g.moveTo(0, 146);
  for (let x = 0; x <= w; x += 32) g.lineTo(x, 150 + Math.sin(x / 90) * 6);
  g.strokePath();
  for (let x = 24; x < w; x += 64) {
    const y = 152 + Math.sin(x / 90) * 6;
    glow(g, x, y, 12, 0xffd700, 0.3);
    g.fillStyle(0xffd700, 1);
    g.fillCircle(x, y, 5);
  }

  // shelf with contact shadows: jars, popcorn machine, menu board
  shadow(g, w / 2, 316, w - 80, 12, 0.3);
  g.fillStyle(0x4e342e, 1);
  g.fillRect(36, 300, w - 72, 10);
  jar(g, 90, 282, 14, 0xffd700);
  jar(g, 140, 284, 12, 0x9fd8cb);
  jar(g, 185, 282, 14, 0xd8433b);
  shadow(g, w - 105, 302, 96, 10, 0.3);
  g.fillStyle(0xd8433b, 1);
  g.fillRect(w - 150, 240, 90, 60);
  g.fillStyle(0x9fd8cb, 0.45);
  g.fillRect(w - 142, 248, 74, 36);
  g.fillStyle(0xfff8e1, 1);
  for (let i = 0; i < 8; i++) g.fillCircle(w - 134 + (i % 4) * 18, 262 + Math.floor(i / 4) * 12, 5);
  shadow(g, 85, 296, 96, 8, 0.3);
  g.fillStyle(0x263238, 1);
  g.fillRect(40, 236, 90, 58);
  g.lineStyle(2, 0xf5f0e1, 0.7);
  for (let i = 0; i < 3; i++) g.lineBetween(50, 250 + i * 14, 120, 250 + i * 14);

  // counter: top surface + graded front + inset panels + light pool
  g.fillStyle(0x8d6e63, 1);
  g.fillRect(0, h - 258, w, 12);
  vBands(g, 0, h - 246, w, 118, 0x6d4c41, 0x4e342e, 6);
  glow(g, w / 2, h - 250, 180, 0xffb74d, 0.12);
  g.lineStyle(2, 0x4e342e, 0.6);
  for (let x = 40; x < w; x += 80) g.strokeRect(x, h - 240, 60, 100);
  shadow(g, w - 100, h - 256, 60, 8, 0.3);
  g.fillStyle(0xd8433b, 1);
  g.fillTriangle(w - 120, h - 258, w - 80, h - 258, w - 88, h - 300);
  g.fillStyle(0xfff8e1, 1);
  for (let i = 0; i < 5; i++) g.fillCircle(w - 112 + i * 7, h - 302 - (i % 2) * 6, 6);
  shadow(g, w - 47, h - 256, 34, 6, 0.3);
  g.fillStyle(0x9fd8cb, 1);
  g.fillRect(w - 60, h - 296, 26, 38);

  rascal(g, 96, h - 286);

  // perspective pavement + foreground frame
  perspFloor(g, w, h, h - 120, 0x37474f, 0x263238);
  frameSilhouettes(g, w, h);
  // near field: counter edge right under the camera + awning valance
  const f = s.add.graphics().setDepth(6);
  vBands(f, 0, h - 150, w, 150, 0x4e342e, 0x2e1d15, 5);
  f.fillStyle(0x8d6e63, 1);
  f.fillRect(0, h - 156, w, 8);
  f.lineStyle(2, 0x2e1d15, 0.8);
  for (let x = 0; x < w; x += 90) f.lineBetween(x, h - 150, x, h);
  for (let x = 0; x < w; x += 80) {
    f.fillStyle((x / 80) % 2 ? 0x8e2f2a : 0xd9d2c0, 1);
    f.fillRect(x, 0, 80, 44);
    f.fillTriangle(x, 44, x + 80, 44, x + 40, 66);
  }
}

/** Keeper's break room. */
export function restBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  plankWall(g, 0, 0, w, h, 0x3e2723, 0x4e342e, 64);
  // warm light pool from lantern
  glow(g, w / 2, 300, 260, 0xffb74d, 0.12);

  // window: graded night + moon + mullions + sill shadow
  vBands(g, w - 190, 90, 140, 110, 0x06121c, 0x14465a, 5);
  g.fillStyle(0xf5f0e1, 1);
  g.fillCircle(w - 90, 120, 14);
  glow(g, w - 90, 120, 26, 0xf5f0e1, 0.25);
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(w - 160, 110, 2);
  g.fillCircle(w - 150, 170, 2);
  g.lineStyle(4, 0x1b1b1b, 1);
  g.strokeRect(w - 190, 90, 140, 110);
  g.lineBetween(w - 120, 90, w - 120, 200);
  g.lineBetween(w - 190, 145, w - 50, 145);
  shadow(g, w - 120, 204, 150, 8, 0.3);

  // hanging lantern + cone + pool on floor
  g.lineStyle(3, 0x1b1b1b, 1);
  g.lineBetween(w / 2, 0, w / 2, 96);
  shadow(g, w / 2, 420, 260, 40, 0.25);
  g.fillStyle(0xffd700, 0.13);
  g.fillTriangle(w / 2 - 16, 140, w / 2 + 16, 140, w / 2 + 130, 420);
  g.fillTriangle(w / 2 - 16, 140, w / 2 + 16, 140, w / 2 - 130, 420);
  g.fillStyle(0xff8a3d, 1);
  g.fillRect(w / 2 - 16, 96, 32, 44);
  g.fillStyle(0xffd700, 0.9);
  g.fillRect(w / 2 - 8, 104, 16, 28);
  glow(g, w / 2, 118, 60, 0xffd700, 0.22);

  // pegboard with tools + shadow
  shadow(g, 136, 384, 190, 10, 0.3);
  g.fillStyle(0x5d4037, 1);
  g.fillRect(46, 240, 180, 140);
  g.lineStyle(3, 0x1b1b1b, 0.6);
  g.strokeRect(46, 240, 180, 140);
  g.lineStyle(5, 0x9e9e9e, 0.95);
  g.lineBetween(76, 262, 76, 350);
  g.strokeCircle(76, 262, 10);
  g.lineBetween(120, 262, 120, 320);
  g.lineBetween(108, 262, 132, 262);
  g.lineBetween(165, 262, 165, 340);
  g.strokeCircle(165, 340, 12);

  // poster + shadow
  shadow(g, w - 115, 394, 120, 8, 0.3);
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(w - 170, 250, 110, 140);
  g.lineStyle(3, 0x1b1b1b, 0.8);
  g.strokeRect(w - 170, 250, 110, 140);
  g.fillStyle(0xd8433b, 1);
  g.fillTriangle(w - 115, 270, w - 95, 320, w - 135, 320);
  g.lineStyle(2, 0x263238, 0.8);
  g.lineBetween(w - 158, 340, w - 72, 340);
  g.lineBetween(w - 158, 356, w - 72, 356);

  // bench: seat + slats + legs + shadow + props
  shadow(g, w / 2, h - 158, 350, 14, 0.35);
  vBands(g, w / 2 - 170, h - 200, 340, 34, 0x7a5a4a, 0x6d4c41, 3);
  g.lineStyle(2, 0x4e342e, 0.8);
  g.lineBetween(w / 2 - 170, h - 186, w / 2 + 170, h - 186);
  g.fillStyle(0x4e342e, 1);
  g.fillRect(w / 2 - 150, h - 166, 26, 60);
  g.fillRect(w / 2 + 124, h - 166, 26, 60);
  shadow(g, w / 2 - 30, h - 200, 26, 6, 0.3);
  g.fillStyle(0x9fd8cb, 1);
  g.fillRect(w / 2 - 40, h - 222, 20, 22);
  shadow(g, w / 2 + 90, h - 200, 66, 6, 0.3);
  g.fillStyle(0xd8433b, 1);
  g.fillRect(w / 2 + 60, h - 226, 60, 26);
  g.lineStyle(3, 0x1b1b1b, 0.8);
  g.strokeRect(w / 2 + 60, h - 226, 60, 26);

  // cot + folded blanket + shadow
  shadow(g, w - 120, h - 104, 170, 12, 0.35);
  g.fillStyle(0x37474f, 1);
  g.fillRect(w - 200, h - 150, 160, 44);
  g.fillStyle(0x9fd8cb, 0.8);
  g.fillRect(w - 200, h - 150, 60, 44);

  // perspective floor + foreground frame
  perspFloor(g, w, h, h - 90, 0x4e342e, 0x3e2723);
  frameSilhouettes(g, w, h);
  // near field: lantern by the camera + bench edge under the camera
  const f = s.add.graphics().setDepth(6);
  glow(f, 90, 90, 90, 0xffd700, 0.3);
  f.lineStyle(3, 0x1b1b1b, 1);
  f.lineBetween(90, 0, 90, 60);
  f.fillStyle(0xff8a3d, 1);
  f.fillRect(74, 60, 32, 44);
  f.fillStyle(0xffd700, 0.9);
  f.fillRect(82, 68, 16, 28);
  vBands(f, 0, h - 130, w, 130, 0x6d4c41, 0x3e2723, 5);
  f.lineStyle(3, 0x3e2723, 0.9);
  f.lineBetween(0, h - 100, w, h - 100);
  f.lineBetween(0, h - 60, w, h - 60);
  f.fillStyle(0x9fd8cb, 1);
  f.fillRect(w - 120, h - 160, 26, 30);
}

/** Keeper locker bank. */
export function lockerBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  vBands(g, 0, 0, w, h, 0x1b262c, 0x37474f, 8);
  g.lineStyle(2, 0x1b1b1b, 0.6);
  for (let y = 40; y < h; y += 48) g.lineBetween(0, y, w, y);
  g.fillStyle(0x455a64, 1);
  for (let y = 60; y < h; y += 96) for (let x = 30; x < w; x += 120) g.fillCircle(x, y, 3);

  // overhead light + cone + floor pool
  g.fillStyle(0xffd700, 0.12);
  g.fillTriangle(w / 2 - 20, 40, w / 2 + 20, 40, w / 2 + 200, 430);
  g.fillTriangle(w / 2 - 20, 40, w / 2 + 20, 40, w / 2 - 200, 430);
  shadow(g, w / 2, 470, 300, 30, 0.25);
  g.fillStyle(0x455a64, 1);
  g.fillRect(w / 2 - 26, 28, 52, 14);
  glow(g, w / 2, 46, 44, 0xffd700, 0.28);

  const cw = 190;
  const gap = 25;
  const x0 = w / 2 - ((3 * cw + 2 * gap) / 2) + cw / 2;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    const open = i === 1;
    // door side shade for volume
    g.fillStyle(0x1b262c, 1);
    g.fillRect(x - cw / 2 - 8, 430, 10, 260);
    g.fillStyle(open ? 0x10181c : 0x37474f, 1);
    g.fillRect(x - cw / 2 + 2, 430, cw + 6, 260);
    g.lineStyle(4, 0x1b1b1b, 1);
    g.strokeRect(x - cw / 2 - 8, 430, cw + 16, 260);
    if (open) {
      glow(g, x, 560, 95, 0xffd700, 0.2);
      g.lineStyle(3, 0x8d6e63, 1);
      g.lineBetween(x - 20, 440, x - 20, 500);
      g.strokeCircle(x - 20, 508, 8);
    } else {
      g.lineStyle(3, 0x1b1b1b, 0.8);
      for (let v = 0; v < 3; v++) g.lineBetween(x - 30, 450 + v * 14, x + 30, 450 + v * 14);
      if (i === 2) {
        shadow(g, x + 28, 502, 46, 6, 0.25);
        g.fillStyle(0xf5f0e1, 0.95);
        g.fillRect(x + 8, 470, 40, 30);
        g.lineStyle(2, 0x263238, 0.7);
        g.lineBetween(x + 14, 480, x + 42, 480);
        g.lineBetween(x + 14, 490, x + 42, 490);
      }
    }
    g.fillStyle(0xffd700, 1);
    g.fillRect(x + cw / 2 - 6, 550, 10, 26);
    g.fillStyle(0xf5f0e1, 1);
    g.fillRect(x - 24, 660, 48, 20);
  }

  // perspective floor + bench edge + clipboard + foreground frame
  perspFloor(g, w, h, h - 120, 0x5d4037, 0x3e2723);
  shadow(g, 90, h - 74, 70, 8, 0.3);
  g.fillStyle(0x8d6e63, 1);
  g.fillRect(60, h - 90, 60, 14);
  g.fillStyle(0xf5f0e1, 0.9);
  g.fillRect(66, h - 88, 48, 10);
  frameSilhouettes(g, w, h);
  // near field: neighboring locker sides + bench under the camera
  const f = s.add.graphics().setDepth(6);
  f.fillStyle(0x10181c, 0.95);
  f.fillRect(0, 0, 40, h);
  f.fillRect(w - 40, 0, 40, h);
  vBands(f, 0, h - 110, w, 110, 0x5d4037, 0x33231a, 4);
  f.lineStyle(3, 0x33231a, 0.9);
  f.lineBetween(0, h - 80, w, h - 80);
}

/** Lost & found storeroom. */
export function lostFoundBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  vBands(g, 0, 0, w, h, 0x263238, 0x455a64, 8);
  g.lineStyle(2, 0x263238, 0.8);
  for (let y = 50; y < h; y += 52) g.lineBetween(0, y, w, y);
  // bulb light pool
  glow(g, w / 2 + 190, 200, 200, 0xffd700, 0.08);

  for (const sy of [250, 350]) {
    shadow(g, w / 2, sy + 14, w - 60, 10, 0.3);
    g.fillStyle(0x4e342e, 1);
    g.fillRect(26, sy, w - 52, 10);
    for (let i = 0; i < 5; i++) {
      const bw = 56 + ((i * 37) % 44);
      const col = i % 2 ? 0x8d6e63 : 0x6d4c41;
      shadow(g, 46 + i * ((w - 110) / 5) + bw / 2, sy + 2, bw, 6, 0.3);
      crate(g, 46 + i * ((w - 110) / 5), sy - 44, bw, 44, col);
      g.lineStyle(2, 0xf5f0e1, 0.7);
      g.lineBetween(46 + i * ((w - 110) / 5) + bw / 2, sy - 44, 46 + i * ((w - 110) / 5) + bw / 2 + 10, sy - 58);
      g.fillStyle(0xf5f0e1, 0.9);
      g.fillRect(46 + i * ((w - 110) / 5) + bw / 2 + 8, sy - 62, 14, 8);
    }
  }

  // hanging board + bulb
  g.lineStyle(3, 0x1b1b1b, 1);
  g.lineBetween(w / 2 - 120, 0, w / 2 - 120, 56);
  g.lineBetween(w / 2 + 120, 0, w / 2 + 120, 56);
  shadow(g, w / 2, 104, 310, 8, 0.3);
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(w / 2 - 150, 56, 300, 44);
  g.lineStyle(3, 0x1b1b1b, 1);
  g.strokeRect(w / 2 - 150, 56, 300, 44);
  g.lineStyle(2, 0x1b1b1b, 1);
  g.lineBetween(w / 2 + 190, 0, w / 2 + 190, 82);
  glow(g, w / 2 + 190, 90, 30, 0xffd700, 0.35);
  g.fillStyle(0xffd700, 1);
  g.fillCircle(w / 2 + 190, 90, 8);

  // floor loot with shadows
  perspFloor(g, w, h, h - 170, 0x37474f, 0x263238);
  shadow(g, 100, h - 68, 130, 12, 0.35);
  crate(g, 40, h - 160, 120, 90, 0x8d6e63);
  shadow(g, 210, h - 66, 50, 8, 0.35);
  g.fillStyle(0xd8433b, 1);
  g.fillCircle(210, h - 90, 22);
  g.fillStyle(0xffffff, 0.25);
  g.fillCircle(203, h - 97, 7);
  shadow(g, 275, h - 58, 80, 8, 0.3);
  g.lineStyle(4, 0x4e342e, 1);
  g.lineBetween(250, h - 60, 300, h - 150);
  g.fillStyle(0x263238, 1);
  g.fillEllipse(300, h - 150, 44, 12);
  g.fillEllipse(300, h - 158, 26, 16);
  // dust motes in the light
  g.fillStyle(0xffffff, 0.12);
  for (let i = 0; i < 14; i++) g.fillCircle(((i * 61) % w), 200 + ((i * 97) % (h - 300)), 2);
  frameSilhouettes(g, w, h);
  // near field: crate at the camera + bulb overhead
  const f = s.add.graphics().setDepth(6);
  crate(f, -20, h - 240, 200, 240, 0x8d6e63);
  f.lineStyle(3, 0x1b1b1b, 1);
  f.lineBetween(w - 70, 0, w - 70, 70);
  glow(f, w - 70, 90, 60, 0xffd700, 0.35);
  f.fillStyle(0xffd700, 1);
  f.fillCircle(w - 70, 90, 14);
}

/** The zoo-guide map surface: aged paper, stains, folds, border, compass, legend. */
export function mapBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  vBands(g, 0, 0, w, h, 0xf6eeda, 0xe8dcbd, 10);
  g.fillStyle(0xd9c9a3, 0.35);
  g.fillEllipse(w * 0.2, h * 0.3, 220, 140);
  g.fillEllipse(w * 0.8, h * 0.62, 260, 180);
  g.fillEllipse(w * 0.45, h * 0.86, 200, 120);
  g.fillStyle(0xc9b68a, 0.25);
  g.fillCircle(w * 0.7, h * 0.18, 60);
  g.lineStyle(2, 0xc9b68a, 0.5);
  g.lineBetween(w / 3, 0, w / 3, h);
  g.lineBetween((2 * w) / 3, 0, (2 * w) / 3, h);
  g.lineBetween(0, h / 3, w, h / 3);
  g.lineBetween(0, (2 * h) / 3, w, (2 * h) / 3);
  g.lineStyle(6, 0x4e342e, 1);
  g.strokeRect(14, 14, w - 28, h - 28);
  g.lineStyle(2, 0x4e342e, 0.6);
  g.strokeRect(26, 26, w - 52, h - 52);
  g.lineStyle(3, 0x4e342e, 0.8);
  for (const [cx, cy] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]] as const) {
    g.lineBetween(cx - 10, cy, cx + 10, cy);
    g.lineBetween(cx, cy - 10, cx, cy + 10);
  }
  const px = w - 80;
  const py = h - 90;
  g.fillStyle(0x4e342e, 0.9);
  g.fillTriangle(px, py - 34, px - 10, py, px + 10, py);
  g.fillTriangle(px, py + 34, px - 10, py, px + 10, py);
  g.fillTriangle(px - 34, py, px, py - 10, px, py + 10);
  g.fillTriangle(px + 34, py, px, py - 10, px, py + 10);
  g.lineStyle(2, 0x4e342e, 0.8);
  g.strokeCircle(px, py, 40);
  g.fillStyle(0xfaf3dc, 0.9);
  g.fillRect(40, h - 130, 190, 92);
  g.lineStyle(3, 0x4e342e, 0.9);
  g.strokeRect(40, h - 130, 190, 92);
  g.lineStyle(2, 0x6d4c41, 0.9);
  g.lineBetween(56, h - 106, 96, h - 106);
  g.lineBetween(56, h - 82, 96, h - 82);
  g.lineBetween(56, h - 58, 96, h - 58);
}