import Phaser from 'phaser';

/** Shared pulp vector-art helpers for diegetic node/map backdrops. */

export function glow(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, color: number, alpha = 0.22): void {
  g.fillStyle(color, alpha);
  g.fillCircle(x, y, r);
}

export function stars(g: Phaser.GameObjects.Graphics, w: number, hTop: number, n: number): void {
  g.fillStyle(0xffffff, 0.85);
  for (let i = 0; i < n; i++) g.fillCircle((i * 97) % w, 14 + ((i * 53) % hTop), 1.6);
}

export function plankWall(g: Phaser.GameObjects.Graphics, w: number, h: number, base: number, line: number, step = 56): void {
  g.fillStyle(base, 1);
  g.fillRect(0, 0, w, h);
  g.lineStyle(2, line, 0.7);
  for (let y = step; y < h; y += step) g.lineBetween(0, y, w, y);
  // grain + knots
  g.lineStyle(1, line, 0.4);
  for (let i = 0; i < 14; i++) {
    const y = ((i * 89) % h) + 6;
    const x = (i * 137) % (w - 120);
    g.lineBetween(x, y, x + 90, y);
  }
  g.fillStyle(line, 0.9);
  for (let i = 0; i < 6; i++) g.fillCircle(((i * 137) % w), ((i * 211) % h), 4);
}

export function crate(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, color: number): void {
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, h);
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
  // paper-hat vendor cap
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(x - 16, y - 46, 32, 12);
  g.fillTriangle(x - 16, y - 46, x + 16, y - 46, x, y - 62);
  // paws on the counter
  g.fillStyle(0x757575, 1);
  g.fillCircle(x - 26, y + 26, 9);
  g.fillCircle(x + 26, y + 26, 9);
}

/** Rascal's outdoor concession stall: sky, awning, lights, shelf, counter, pavement. */
export function shopBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0x0b2733, 1);
  g.fillRect(0, 0, w, h);
  stars(g, w, 150, 40);
  glow(g, w - 70, 70, 40, 0xf5f0e1, 0.25);
  g.fillStyle(0xf5f0e1, 1);
  g.fillCircle(w - 70, 70, 24);
  g.lineStyle(2, 0xf5f0e1, 0.5);
  g.strokeCircle(w - 70, 70, 33);

  g.save();
  g.translateCanvas(0, 170);
  plankWall(g, w, h - 170, 0x5d4037, 0x4e342e, 56);
  g.restore();

  // awning + shadow
  g.fillStyle(0x000000, 0.25);
  g.fillRect(0, 132, w, 14);
  for (let x = 0; x < w; x += 60) {
    const col = (x / 60) % 2 ? 0xf5f0e1 : 0xd8433b;
    g.fillStyle(col, 1);
    g.fillRect(x, 0, 60, 100);
    g.fillTriangle(x, 100, x + 60, 100, x + 30, 132);
  }
  g.lineStyle(3, 0x1b1b1b, 0.8);
  g.lineBetween(0, 100, w, 100);

  // string lights with halos
  g.lineStyle(2, 0x1b1b1b, 0.9);
  g.lineBetween(0, 146, w, 150);
  for (let x = 24; x < w; x += 64) {
    glow(g, x, 152, 11, 0xffd700, 0.25);
    g.fillStyle(0xffd700, 1);
    g.fillCircle(x, 152, 5);
  }

  // shelf: jars + popcorn machine + menu board
  g.fillStyle(0x4e342e, 1);
  g.fillRect(36, 300, w - 72, 10);
  g.fillStyle(0x000000, 0.2);
  g.fillRect(36, 310, w - 72, 6);
  jar(g, 90, 282, 14, 0xffd700);
  jar(g, 140, 284, 12, 0x9fd8cb);
  jar(g, 185, 282, 14, 0xd8433b);
  // popcorn machine
  g.fillStyle(0xd8433b, 1);
  g.fillRect(w - 150, 240, 90, 60);
  g.fillStyle(0x9fd8cb, 0.45);
  g.fillRect(w - 142, 248, 74, 36);
  g.fillStyle(0xfff8e1, 1);
  for (let i = 0; i < 8; i++) g.fillCircle(w - 134 + (i % 4) * 18, 262 + Math.floor(i / 4) * 12, 5);
  // menu board
  g.fillStyle(0x263238, 1);
  g.fillRect(40, 236, 90, 58);
  g.lineStyle(2, 0xf5f0e1, 0.7);
  for (let i = 0; i < 3; i++) g.lineBetween(50, 250 + i * 14, 120, 250 + i * 14);

  // counter with inset panels + items on top
  g.fillStyle(0x6d4c41, 1);
  g.fillRect(0, h - 250, w, 130);
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(0, h - 258, w, 10);
  g.lineStyle(2, 0x4e342e, 0.6);
  for (let x = 40; x < w; x += 80) g.strokeRect(x, h - 240, 60, 100);
  // popcorn box + cup on the counter
  g.fillStyle(0xd8433b, 1);
  g.fillTriangle(w - 120, h - 258, w - 80, h - 258, w - 88, h - 300);
  g.fillTriangle(w - 120, h - 258, w - 80, h - 258, w - 100, h - 306);
  g.fillStyle(0x9fd8cb, 1);
  g.fillRect(w - 60, h - 296, 26, 38);

  rascal(g, 96, h - 286);

  // pavement tiles
  g.fillStyle(0x37474f, 1);
  g.fillRect(0, h - 120, w, 120);
  g.lineStyle(2, 0x263238, 0.8);
  for (let x = 0; x < w; x += 70) g.lineBetween(x, h - 120, x - 30, h);
  g.lineBetween(0, h - 60, w, h - 60);
}

/** Keeper's break room: plank wall, window, lantern, pegboard, bench, cot, toolbox. */
export function restBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  plankWall(g, w, h, 0x3e2723, 0x4e342e, 64);

  // window with night sky + moon
  g.fillStyle(0x0b2733, 1);
  g.fillRect(w - 190, 90, 140, 110);
  g.lineStyle(4, 0x1b1b1b, 1);
  g.strokeRect(w - 190, 90, 140, 110);
  g.lineBetween(w - 120, 90, w - 120, 200);
  g.lineBetween(w - 190, 145, w - 50, 145);
  g.fillStyle(0xf5f0e1, 1);
  g.fillCircle(w - 90, 120, 14);
  g.fillStyle(0xffffff, 0.8);
  g.fillCircle(w - 160, 110, 2);
  g.fillCircle(w - 150, 170, 2);

  // hanging lantern + light cone
  g.lineStyle(3, 0x1b1b1b, 1);
  g.lineBetween(w / 2, 0, w / 2, 96);
  g.fillStyle(0xff8a3d, 1);
  g.fillRect(w / 2 - 16, 96, 32, 44);
  g.fillStyle(0xffd700, 0.9);
  g.fillRect(w / 2 - 8, 104, 16, 28);
  g.fillStyle(0xffd700, 0.14);
  g.fillTriangle(w / 2 - 16, 140, w / 2 + 16, 140, w / 2 + 130, 420);
  g.fillTriangle(w / 2 - 16, 140, w / 2 + 16, 140, w / 2 - 130, 420);
  glow(g, w / 2, 118, 60, 0xffd700, 0.2);

  // pegboard with distinct tools
  g.fillStyle(0x5d4037, 1);
  g.fillRect(46, 240, 180, 140);
  g.lineStyle(3, 0x1b1b1b, 0.6);
  g.strokeRect(46, 240, 180, 140);
  g.lineStyle(5, 0x9e9e9e, 0.95);
  g.lineBetween(76, 262, 76, 350); // wrench shaft
  g.strokeCircle(76, 262, 10);
  g.lineBetween(120, 262, 120, 320); // hammer
  g.lineBetween(108, 262, 132, 262);
  g.lineBetween(165, 262, 165, 340);
  g.strokeCircle(165, 340, 12);

  // wall poster (pulp star)
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(w - 170, 250, 110, 140);
  g.lineStyle(3, 0x1b1b1b, 0.8);
  g.strokeRect(w - 170, 250, 110, 140);
  g.fillStyle(0xd8433b, 1);
  g.fillTriangle(w - 115, 270, w - 95, 320, w - 135, 320);
  g.fillStyle(0x263238, 0.8);
  g.lineStyle(2, 0x263238, 0.8);
  g.lineBetween(w - 158, 340, w - 72, 340);
  g.lineBetween(w - 158, 356, w - 72, 356);

  // bench with slats + shadow
  g.fillStyle(0x000000, 0.25);
  g.fillRect(w / 2 - 170, h - 160, 340, 12);
  g.fillStyle(0x6d4c41, 1);
  g.fillRect(w / 2 - 170, h - 200, 340, 34);
  g.lineStyle(2, 0x4e342e, 0.8);
  g.lineBetween(w / 2 - 170, h - 186, w / 2 + 170, h - 186);
  g.fillStyle(0x4e342e, 1);
  g.fillRect(w / 2 - 150, h - 166, 26, 60);
  g.fillRect(w / 2 + 124, h - 166, 26, 60);
  // mug + toolbox on the bench
  g.fillStyle(0x9fd8cb, 1);
  g.fillRect(w / 2 - 40, h - 222, 20, 22);
  g.fillStyle(0xd8433b, 1);
  g.fillRect(w / 2 + 60, h - 226, 60, 26);
  g.lineStyle(3, 0x1b1b1b, 0.8);
  g.strokeRect(w / 2 + 60, h - 226, 60, 26);

  // cot with folded blanket
  g.fillStyle(0x37474f, 1);
  g.fillRect(w - 200, h - 150, 160, 44);
  g.fillStyle(0x9fd8cb, 0.8);
  g.fillRect(w - 200, h - 150, 60, 44);

  // floor boards
  g.fillStyle(0x4e342e, 1);
  g.fillRect(0, h - 90, w, 90);
  g.lineStyle(2, 0x3e2723, 0.9);
  for (let x = 0; x < w; x += 90) g.lineBetween(x, h - 90, x, h);
}

/** Keeper locker bank: riveted wall, open middle locker, bench, scattered gear. */
export function lockerBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0x263238, 1);
  g.fillRect(0, 0, w, h);
  g.lineStyle(2, 0x1b1b1b, 0.6);
  for (let y = 40; y < h; y += 48) g.lineBetween(0, y, w, y);
  // rivets
  g.fillStyle(0x455a64, 1);
  for (let y = 60; y < h; y += 96) for (let x = 30; x < w; x += 120) g.fillCircle(x, y, 3);

  // overhead light + cone
  g.fillStyle(0xffd700, 0.12);
  g.fillTriangle(w / 2 - 20, 40, w / 2 + 20, 40, w / 2 + 200, 430);
  g.fillTriangle(w / 2 - 20, 40, w / 2 + 20, 40, w / 2 - 200, 430);
  g.fillStyle(0x455a64, 1);
  g.fillRect(w / 2 - 26, 28, 52, 14);
  glow(g, w / 2, 46, 40, 0xffd700, 0.25);

  const cw = 190;
  const gap = 25;
  const x0 = w / 2 - ((3 * cw + 2 * gap) / 2) + cw / 2;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    const open = i === 1;
    g.fillStyle(open ? 0x1b262c : 0x37474f, 1);
    g.fillRect(x - cw / 2 - 8, 430, cw + 16, 260);
    g.lineStyle(4, 0x1b1b1b, 1);
    g.strokeRect(x - cw / 2 - 8, 430, cw + 16, 260);
    if (open) {
      // inner glow + hanging strap
      glow(g, x, 560, 90, 0xffd700, 0.18);
      g.lineStyle(3, 0x8d6e63, 1);
      g.lineBetween(x - 20, 440, x - 20, 500);
      g.strokeCircle(x - 20, 508, 8);
    } else {
      g.lineStyle(3, 0x1b1b1b, 0.8);
      for (let v = 0; v < 3; v++) g.lineBetween(x - 30, 450 + v * 14, x + 30, 450 + v * 14);
      // taped note on one door
      if (i === 2) {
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

  // bench + dropped clipboard + floor tiles
  g.fillStyle(0x5d4037, 1);
  g.fillRect(0, h - 120, w, 120);
  g.lineStyle(2, 0x3e2723, 0.9);
  for (let x = 0; x < w; x += 80) g.lineBetween(x, h - 120, x, h);
  g.fillStyle(0x8d6e63, 1);
  g.fillRect(60, h - 90, 60, 14);
  g.fillStyle(0xf5f0e1, 0.9);
  g.fillRect(66, h - 88, 48, 10);
}

/** Lost & found storeroom: shelved crates, hanging sign + bulb, scattered loot. */
export function lostFoundBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0x37474f, 1);
  g.fillRect(0, 0, w, h);
  g.lineStyle(2, 0x263238, 0.8);
  for (let y = 50; y < h; y += 52) g.lineBetween(0, y, w, y);

  // shelving units with varied crates + tags on string
  for (const sy of [250, 350]) {
    g.fillStyle(0x4e342e, 1);
    g.fillRect(26, sy, w - 52, 10);
    g.fillStyle(0x000000, 0.2);
    g.fillRect(26, sy + 10, w - 52, 6);
    for (let i = 0; i < 5; i++) {
      const bw = 56 + ((i * 37) % 44);
      const col = i % 2 ? 0x8d6e63 : 0x6d4c41;
      crate(g, 46 + i * ((w - 110) / 5), sy - 44, bw, 44, col);
      g.lineStyle(2, 0xf5f0e1, 0.7);
      g.lineBetween(46 + i * ((w - 110) / 5) + bw / 2, sy - 44, 46 + i * ((w - 110) / 5) + bw / 2 + 10, sy - 58);
      g.fillStyle(0xf5f0e1, 0.9);
      g.fillRect(46 + i * ((w - 110) / 5) + bw / 2 + 8, sy - 62, 14, 8);
    }
  }

  // hanging LOST & FOUND board + bulb
  g.lineStyle(3, 0x1b1b1b, 1);
  g.lineBetween(w / 2 - 120, 0, w / 2 - 120, 56);
  g.lineBetween(w / 2 + 120, 0, w / 2 + 120, 56);
  g.fillStyle(0xf5f0e1, 1);
  g.fillRect(w / 2 - 150, 56, 300, 44);
  g.lineStyle(3, 0x1b1b1b, 1);
  g.strokeRect(w / 2 - 150, 56, 300, 44);
  glow(g, w / 2 + 190, 90, 26, 0xffd700, 0.3);
  g.fillStyle(0xffd700, 1);
  g.fillCircle(w / 2 + 190, 90, 8);
  g.lineStyle(2, 0x1b1b1b, 1);
  g.lineBetween(w / 2 + 190, 0, w / 2 + 190, 82);

  // scattered loot on the floor: box, ball, umbrella, hat
  g.fillStyle(0x8d6e63, 1);
  g.fillRect(40, h - 160, 120, 90);
  g.lineStyle(2, 0x1b1b1b, 0.6);
  g.strokeRect(40, h - 160, 120, 90);
  g.fillStyle(0xd8433b, 1);
  g.fillCircle(210, h - 90, 22);
  g.lineStyle(3, 0xf5f0e1, 0.8);
  g.lineBetween(196, h - 100, 224, -80 + h - 20);
  g.lineStyle(4, 0x4e342e, 1);
  g.lineBetween(250, h - 60, 300, h - 150);
  g.fillStyle(0x263238, 1);
  g.fillEllipse(300, h - 150, 44, 12);
  g.fillEllipse(300, h - 158, 26, 16);
  // dust motes
  g.fillStyle(0xffffff, 0.12);
  for (let i = 0; i < 12; i++) g.fillCircle(((i * 61) % w), 200 + ((i * 97) % (h - 300)), 2);
}

/** The zoo-guide map surface: aged paper, stains, fold lines, border, compass, legend. */
export function mapBG(s: Phaser.Scene, w: number, h: number): void {
  const g = s.add.graphics().setDepth(0);
  g.fillStyle(0xf2e8d5, 1);
  g.fillRect(0, 0, w, h);
  // age stains
  g.fillStyle(0xd9c9a3, 0.35);
  g.fillEllipse(w * 0.2, h * 0.3, 220, 140);
  g.fillEllipse(w * 0.8, h * 0.62, 260, 180);
  g.fillEllipse(w * 0.45, h * 0.86, 200, 120);
  g.fillStyle(0xc9b68a, 0.25);
  g.fillCircle(w * 0.7, h * 0.18, 60);
  // fold lines
  g.lineStyle(2, 0xc9b68a, 0.5);
  g.lineBetween(w / 3, 0, w / 3, h);
  g.lineBetween((2 * w) / 3, 0, (2 * w) / 3, h);
  g.lineBetween(0, h / 3, w, h / 3);
  g.lineBetween(0, (2 * h) / 3, w, (2 * h) / 3);
  // double border + corner ticks
  g.lineStyle(6, 0x4e342e, 1);
  g.strokeRect(14, 14, w - 28, h - 28);
  g.lineStyle(2, 0x4e342e, 0.6);
  g.strokeRect(26, 26, w - 52, h - 52);
  g.lineStyle(3, 0x4e342e, 0.8);
  for (const [cx, cy] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]] as const) {
    g.lineBetween(cx - 10, cy, cx + 10, cy);
    g.lineBetween(cx, cy - 10, cx, cy + 10);
  }
  // compass rose bottom-right
  const px = w - 80;
  const py = h - 90;
  g.fillStyle(0x4e342e, 0.9);
  g.fillTriangle(px, py - 34, px - 10, py, px + 10, py);
  g.fillTriangle(px, py + 34, px - 10, py, px + 10, py);
  g.fillTriangle(px - 34, py, px, py - 10, px, py + 10);
  g.fillTriangle(px + 34, py, px, py - 10, px, py + 10);
  g.lineStyle(2, 0x4e342e, 0.8);
  g.strokeCircle(px, py, 40);
  // legend box bottom-left
  g.fillStyle(0xfaf3dc, 0.9);
  g.fillRect(40, h - 130, 190, 92);
  g.lineStyle(3, 0x4e342e, 0.9);
  g.strokeRect(40, h - 130, 190, 92);
  g.lineStyle(2, 0x6d4c41, 0.9);
  g.lineBetween(56, h - 106, 96, h - 106);
  g.lineBetween(56, h - 82, 96, h - 82);
  g.lineBetween(56, h - 58, 96, h - 58);
}