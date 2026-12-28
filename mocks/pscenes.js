// Painterly scene compositions v2 — built on mocks/paint.js v2.
// Fixes from review: enlarged focal subjects on thirds, contact/cast shadows,
// opaque painted materials, dappled canopy, atmospheric haze, broken seams,
// finished props, and a legible zoo map. Each fn: (P: Paint, w, h).

import { mixc, rgba } from './paint.js?v=5';

const OL = 0x2a1c12;
const HORIZON = 400;

function trap(P, poly, col, o = {}) {
  const g = P.g;
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  g.save();
  g.beginPath();
  g.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0], poly[i][1]);
  g.closePath();
  g.clip();
  P.area(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), col, o);
  g.restore();
}

function sky(P, w) {
  const g = P.g;
  // opaque vertical sky so the page bg never muddies it
  const sg = g.createLinearGradient(0, 0, 0, HORIZON);
  sg.addColorStop(0, '#3f9be0');
  sg.addColorStop(0.55, '#8fd0f2');
  sg.addColorStop(1, '#d8f0fb');
  g.fillStyle = sg; g.fillRect(0, 0, w, HORIZON);
  P.light(96, 96, 150, 0xfff2a0, 0.35);
  P.disc(96, 96, 26, 0xfff6c0, { alpha: 0.95, spacing: 6 });
  for (const [cx, cy, s] of [[320, 84, 26], [580, 140, 19], [180, 170, 15]]) {
    for (let i = 0; i < 4; i++) P.disc(cx + (i - 1.5) * s * 0.7, cy + (i % 2) * 4, s * (0.8 - Math.abs(i - 1.5) * 0.15), 0xffffff, { alpha: 0.85, spacing: 6 });
  }
  P.haze(w, HORIZON - 90, HORIZON, 0xe8f4fb, 0.25);
}

function groundAndPath(P, w, h, focalX) {
  const g = P.g;
  // opaque lawn base: cool horizon -> warm sunlit foreground
  const bg = g.createLinearGradient(0, HORIZON, 0, h);
  bg.addColorStop(0, '#57a33a');
  bg.addColorStop(0.5, '#6fbf44');
  bg.addColorStop(1, '#8ad45e');
  g.fillStyle = bg; g.fillRect(0, HORIZON, w, h - HORIZON);
  // mow bands as SOFT alpha stripes (no hard vector edges)
  let y = HORIZON, flip = false;
  while (y < h) {
    const t = (y - HORIZON) / (h - HORIZON);
    const bh = 16 + t * 64;
    const bc = flip ? 0x8ad45e : 0x6fbf44;
    const bgr = g.createLinearGradient(0, y, 0, y + bh);
    bgr.addColorStop(0, rgba(bc, 0));
    bgr.addColorStop(0.5, rgba(bc, 0.3));
    bgr.addColorStop(1, rgba(bc, 0));
    g.fillStyle = bgr; g.fillRect(0, y, w, bh);
    flip = !flip;
    y += bh;
  }
  // scattered grass blades for texture
  for (let i = 0; i < 220; i++) {
    const bx = P.rand() * w, by = HORIZON + 20 + P.rand() * (h - HORIZON - 20);
    const s = 4 + P.rand() * 8;
    P.stroke(bx, by, bx + (P.rand() - 0.5) * 4, by - s, 2, P.rand() > 0.5 ? 0x4c8f2f : 0x9ade6a, 0.5);
  }
  // dirt path with pebble texture
  g.save();
  g.beginPath();
  g.moveTo(focalX - 45, HORIZON + 40); g.lineTo(focalX + 45, HORIZON + 40);
  g.lineTo(focalX + 210, h); g.lineTo(focalX - 210, h);
  g.closePath(); g.clip();
  const pg = g.createLinearGradient(0, HORIZON, 0, h);
  pg.addColorStop(0, '#c9a877'); pg.addColorStop(1, '#e0c49a');
  g.fillStyle = pg; g.fillRect(0, HORIZON, w, h - HORIZON);
  for (let i = 0; i < 60; i++) {
    const t = P.rand();
    const px = focalX + (P.rand() - 0.5) * 2 * (45 + 165 * t);
    const py = HORIZON + 40 + (h - HORIZON - 40) * t;
    g.fillStyle = rgba(P.rand() > 0.5 ? 0xb08d5e : 0xf0dcb8, 0.5);
    g.beginPath(); g.ellipse(px, py, 3 + P.rand() * 5, 2 + P.rand() * 3, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // grass blades bleeding over both path edges
  for (let i = 0; i < 30; i++) {
    const t = i / 30;
    const yy = HORIZON + 40 + (h - HORIZON - 40) * t;
    const half = 45 + (210 - 45) * t;
    P.stroke(focalX - half, yy, focalX - half - 14, yy + 8, 5, 0x6fbf44, 0.7);
    P.stroke(focalX + half, yy, focalX + half + 14, yy + 8, 5, 0x6fbf44, 0.7);
    if (i % 3 === 0) {
      P.stroke(focalX - half - 6, yy + 4, focalX - half - 10, yy - 12, 3, 0x4c8f2f, 0.8);
      P.stroke(focalX + half + 6, yy + 4, focalX + half + 10, yy - 12, 3, 0x4c8f2f, 0.8);
    }
  }
  // value structure + horizon haze
  const gg = g.createLinearGradient(0, HORIZON, 0, h);
  gg.addColorStop(0, 'rgba(42,36,64,0.20)');
  gg.addColorStop(0.45, 'rgba(0,0,0,0)');
  gg.addColorStop(1, 'rgba(255,242,160,0.12)');
  g.fillStyle = gg;
  g.fillRect(0, HORIZON, w, h - HORIZON);
  P.haze(w, HORIZON - 40, HORIZON + 30, 0xdfeef7, 0.18);
}

function bushes(P, w) {
  for (const [bx, r] of [[36, 62], [92, 40], [w - 36, 62], [w - 92, 40]]) {
    P.disc(bx, HORIZON - 20, r, 0x3f8f2f, { alpha: 0.6 });
    P.disc(bx - r * 0.3, HORIZON - 20 - r * 0.3, r * 0.5, 0x5aa338, { alpha: 0.4 });
  }
  for (let x = -30; x < w + 30; x += 34) P.disc(x, HORIZON - 4, 30, 0x357f27, { alpha: 0.55, spacing: 7 });
  P.area(0, HORIZON - 4, w, 40, 0x2f6f22, { dir: 'h', spacing: 9, jit: 0.16, alpha: 0.5, width: 10 });
  P.haze(w, HORIZON - 60, HORIZON - 10, 0xdfeef7, 0.12);
}

function flower(P, x, y, petal, s) {
  for (let a = 0; a < 5; a++) {
    const ang = (a / 5) * Math.PI * 2;
    P.disc(x + Math.cos(ang) * s, y + Math.sin(ang) * s, s * 0.7, petal, { alpha: 0.7, spacing: 4 });
  }
  P.disc(x, y, s * 0.6, 0xffd23e, { alpha: 0.8, spacing: 4 });
  P.inkCircle(x, y, s * 0.6, OL, 0.3);
}
function tuft(P, x, y, s = 20, col = 0x4c8f2f) {
  for (let i = -1; i <= 1; i++) P.stroke(x + i * s * 0.5, y, x + i * s * 0.5 + i * 3, y - s * (1 - Math.abs(i) * 0.3), 4, col, 0.6);
}

export function paintShop(P, w, h) {
  // --- soft painterly background ---
  sky(P, w);
  bushes(P, w);
  groundAndPath(P, w, h, 450);
  P.light(450, 800, 340, 0xfff2a0, 0.1);
  // --- carved wooden sign (diegetic title) ---
  P.plaque(90, 84, 540, 74, "RASCAL'S ROADSIDE STAND");
  // --- diegetic open-front stall, enlarged + dropped for portrait ---
  const SX = 200, SW = 500;
  P.contact(SX + SW / 2, 1132, SW + 60, 50, 0.3);
  let ai = 0;
  for (let x = SX - 16; x < SX + SW + 16; x += 64, ai++) {
    const col = ai % 2 ? 0xfff6e0 : 0xd8402f;
    P.area(x, 420, 64, 66, col, { dir: 'v', spacing: 8, jit: 0.14, alpha: 0.85, width: 9 });
    trap(P, [[x, 486], [x + 64, 486], [x + 32, 514]], col, { dir: 'v', spacing: 7, jit: 0.14, alpha: 0.85, width: 8 });
  }
  P.inkLine(SX - 16, 420, SX + SW + 16, 420, OL, 0.55, 5);
  P.celBox(SX, 480, SW, 640, 0xa9743f, 12, OL, 5);
  P.celBox(SX + 24, 530, SW - 48, 480, 0x3a2a1a, 8, OL, 4); // dark interior
  P.light(SX + SW / 2, 620, 140, 0xffd700, 0.08);
  // shelves
  P.celBox(SX + 32, 700, SW - 64, 20, 0xc9a06a, 6, OL, 3);
  P.celBox(SX + 32, 880, SW - 64, 20, 0xc9a06a, 6, OL, 3);
  // top-shelf goods + price tags (scaled up for portrait)
  const goods = [[280, 0xe04a3a], [360, 0xffd23e], [440, 0x7ec850], [520, 0x7ab0ff], [600, 0xff7ab0]];
  goods.forEach(([gx, gc], i) => {
    P.contact(gx, 692, 56, 12, 0.22);
    P.cel(gx, 660, 30, gc, OL, 4);
    P.celBox(gx - 26, 706, 52, 24, 0xf5f0e1, 5, OL, 2.5);
    P.text('$' + (5 + i * 5), gx, 718, 14, 0x2a1c12);
  });
  // second-shelf crates + tags
  const crates = [[270, 0xc9a06a], [370, 0x8a5a33], [470, 0xc96f3f], [570, 0x6d8f3f]];
  crates.forEach(([cx, cc], i) => {
    P.celBox(cx, 800, 70, 76, cc, 6, OL, 4);
    P.celBox(cx + 10, 886, 50, 20, 0xf5f0e1, 5, OL, 2.5);
    P.text('$' + (20 + i * 10), cx + 35, 896, 12, 0x2a1c12);
  });
  // counter front
  P.celBox(SX - 12, 1040, SW + 24, 80, 0x8a5a33, 10, OL, 5);
  P.cel(SX + 4, 1080, 7, 0x5a4636, OL, 2);
  P.cel(SX + SW - 4, 1080, 7, 0x5a4636, OL, 2);
  // --- Rascal: bottom-left foreground anchor, full anatomy ---
  P.contact(170, 1480, 300, 50, 0.3);
  P.celEllipse(120, 1400, 42, 64, 0x8d8d8d, OL, 4);  // left leg
  P.celEllipse(220, 1400, 42, 64, 0x8d8d8d, OL, 4);  // right leg
  P.celEllipse(116, 1462, 50, 26, 0x757575, OL, 4);  // left foot
  P.celEllipse(224, 1462, 50, 26, 0x757575, OL, 4);  // right foot
  // striped tail (behind body)
  [[96, 1352], [64, 1318], [40, 1272], [28, 1224]].forEach(([tx, ty], i) =>
    P.cel(tx, ty, 34 - i * 3, i % 2 ? 0x6f6f6f : 0x9e9e9e, OL, 3.5));
  P.cel(170, 1240, 140, 0x8d8d8d, OL, 5);            // torso (overlaps head)
  P.celEllipse(170, 1280, 100, 110, 0xf5f0e1);       // apron
  P.cel(170, 1040, 110, 0x9e9e9e, OL, 5);            // head (connected to torso)
  P.celEllipse(170, 1026, 80, 36, 0x33241a);         // mask band
  P.cel(138, 1030, 24, 0xffffff, OL, 3.5);
  P.cel(204, 1030, 24, 0xffffff, OL, 3.5);
  P.cel(141, 1034, 10, 0x222222, OL, 2.5);
  P.cel(207, 1034, 10, 0x222222, OL, 2.5);
  P.cel(170, 1098, 40, 0xf5e6c8, OL, 4);             // muzzle
  P.cel(170, 1086, 13, 0x2a1c12, OL, 2.5);           // nose
  P.celEllipse(170, 930, 74, 32, 0xd8402f);          // cap crown
  P.celEllipse(170, 950, 88, 20, 0xb2342a);          // brim
  // arms as tapering limb chains (not sticks)
  P.cel(100, 1180, 26, 0x8d8d8d, OL, 4);
  P.cel(70, 1230, 22, 0x8d8d8d, OL, 4);
  P.cel(56, 1270, 18, 0x8d8d8d, OL, 4);
  P.cel(52, 1284, 16, 0x757575, OL, 3.5);            // left hand
  P.cel(296, 1160, 26, 0x8d8d8d, OL, 4);
  P.cel(326, 1115, 22, 0x8d8d8d, OL, 4);
  P.cel(342, 1078, 18, 0x8d8d8d, OL, 4);
  P.cel(342, 1052, 26, 0x757575, OL, 4);             // paw resting on counter
  // --- comic speech bubble (points at Rascal) ---
  P.bubble(30, 830, 214, 92, 150, 950, 'FRESH SNACKS!!');
  // --- foreground framing ---
  P.celBox(560, 1400, 200, 160, 0xa9743f, 10, OL, 4.5);
  for (let x = 10; x < w; x += 64) tuft(P, x, h - 20, 26);
  flower(P, 50, h - 60, 0xff7ab0, 14); flower(P, w - 250, h - 50, 0xffd23e, 14);
  P.tooth(w, h, 0.04);
}

export function paintRest(P, w, h) {
  sky(P, w);
  // canopy with internal variation + dark core + dappled lower edge
  for (const [cx, cy, r] of [[70, 30, 92], [240, 10, 112], [440, 30, 96], [630, 10, 100]]) {
    P.disc(cx, cy, r, 0x2f6f22, { alpha: 0.65 });
    P.disc(cx - r * 0.25, cy - r * 0.25, r * 0.6, 0x3f8f2f, { alpha: 0.5 });
    P.disc(cx + r * 0.2, cy - r * 0.3, r * 0.4, 0x5aa338, { alpha: 0.45 });
    for (let d = 0; d < 5; d++) P.disc(cx + (d - 2) * r * 0.3, cy + r * 0.7, r * 0.16, 0x8ad45e, { alpha: 0.35, spacing: 4 });
  }
  for (let x = 0; x < w; x += 34) P.area(x, HORIZON - 40, 22, 46, 0xf3e6c8, { dir: 'v', spacing: 7, jit: 0.14, alpha: 0.5, width: 8 });
  groundAndPath(P, w, h, w * 0.42);
  P.light(w * 0.42, 640, 260, 0xfff2a0, 0.12);
  // dappled light falling through the canopy
  for (const [dx, dy, dr] of [[180, 620, 40], [330, 660, 34], [480, 620, 38], [260, 720, 30], [560, 680, 32]])
    P.light(dx, dy, dr, 0xfff2a0, 0.16);
  const bx = w * 0.42;
  // bench with contact shadow + dark underside
  P.contact(bx, 690, 340, 40, 0.32);
  P.surface(bx - 170, 560, 340, 38, 0xa9743f, { dir: 'h', spacing: 8, jit: 0.18, alpha: 0.7, width: 9 });
  P.surface(bx - 170, 496, 340, 28, 0xa9743f, { dir: 'h', spacing: 8, jit: 0.18, alpha: 0.7, width: 9 });
  P.surface(bx - 150, 598, 28, 66, 0x6d4c41, { dir: 'v', spacing: 6, jit: 0.16, alpha: 0.7, width: 7 });
  P.surface(bx + 122, 598, 28, 66, 0x6d4c41, { dir: 'v', spacing: 6, jit: 0.16, alpha: 0.7, width: 7 });
  P.inkLine(bx - 170, 560, bx + 170, 560, OL, 0.45, 3);
  // lantern (small highlight, not a blowout)
  P.surface(w - 130, 440, 12, 170, 0x8a5a33, { dir: 'v', spacing: 6, jit: 0.14, alpha: 0.7, width: 7 });
  P.light(w - 124, 442, 40, 0xffd700, 0.2);
  P.surface(w - 142, 420, 36, 44, 0xffd23e, { dir: 'v', spacing: 6, jit: 0.1, alpha: 0.75, width: 8 });
  P.inkCircle(w - 124, 442, 20, OL, 0.35);
  for (let x = 60; x < 280; x += 44) flower(P, x, 720, x % 88 ? 0xff7ab0 : 0xffd23e, 10);
  P.surface(56, 740, 230, 30, 0x8a5a33, { dir: 'h', spacing: 8, jit: 0.18, alpha: 0.7, width: 9 });
  P.contact(470, 768, 70, 16, 0.3);
  P.disc(470, 740, 26, 0x7ab0ff, { alpha: 0.7 });
  P.stroke(492, 728, 530, 724, 8, 0x7ab0ff, 0.7);
  P.inkCircle(470, 740, 26, OL, 0.35);
  P.disc(320, 470, 8, 0xffd23e, { alpha: 0.7, spacing: 4 });
  P.disc(334, 470, 8, 0xffd23e, { alpha: 0.7, spacing: 4 });
  P.disc(520, 510, 7, 0xff7ab0, { alpha: 0.7, spacing: 4 });
  for (let x = 10; x < w; x += 64) tuft(P, x, h - 20, 26);
  flower(P, 60, h - 60, 0xffd23e, 14); flower(P, w - 70, h - 50, 0xff7ab0, 14);
  P.tooth(w, h, 0.05);
}

export function paintLocker(P, w, h) {
  sky(P, w);
  bushes(P, w);
  groundAndPath(P, w, h, w * 0.5);
  const cw = 170, gap = 26;
  const x0 = w / 2 - ((3 * cw + 2 * gap) / 2);
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    const open = i === 1;
    P.contact(x + cw / 2, 690, cw + 20, 34, 0.32);
    const base = open ? 0x24564f : 0x4aa79a;
    // opaque painted metal: form-following vertical strokes + rim light
    P.surface(x, 420, cw, 260, base, { dir: 'v', spacing: 8, jit: 0.14, alpha: 0.85, width: 10 });
    P.area(x + 8, 428, 14, 244, mixc(base, 0xffffff, 0.5), { dir: 'v', spacing: 6, jit: 0.1, alpha: 0.4, width: 7 }); // rim light
    if (open) {
      P.light(x + cw / 2, 540, 40, 0xffd700, 0.1); // subtle interior warmth, not a blowout
      P.surface(x + cw / 2 - 4, 440, 8, 60, 0x8a5a33, { dir: 'v', spacing: 5, jit: 0.12, alpha: 0.7, width: 6 });
    } else {
      for (let v = 0; v < 3; v++) P.inkLine(x + 40, 460 + v * 16, x + cw - 40, 460 + v * 16, OL, 0.45, 3);
      P.disc(x + cw - 30, 550, 10, 0xffd23e, { alpha: 0.85, spacing: 4 });
      P.inkCircle(x + cw - 30, 550, 10, OL, 0.4);
    }
    // cool occluded right side (top-left key) + warm top-left rim
    P.area(x + cw * 0.62, 420, cw * 0.38, 260, mixc(base, 0x2a2440, 0.4), { dir: 'v', spacing: 9, jit: 0.12, alpha: 0.3, width: 9 });
    P.area(x + 4, 424, 16, 250, mixc(base, 0xfff2a0, 0.45), { dir: 'v', spacing: 7, jit: 0.1, alpha: 0.35, width: 7 });
    P.surface(x + cw / 2 - 26, 640, 52, 24, 0xfff6e0, { dir: 'h', spacing: 6, jit: 0.1, alpha: 0.7, width: 6 });
    P.disc(x + 30, 410, 14, 0x5aa338, { alpha: 0.65 });
    P.disc(x + 44, 404, 12, 0x7ec850, { alpha: 0.65 });
  }
  flower(P, 80, 740, 0xff7ab0, 10); flower(P, w - 80, 750, 0xffd23e, 10);
  P.surface(w / 2 - 120, 770, 240, 26, 0xa9743f, { dir: 'h', spacing: 8, jit: 0.18, alpha: 0.7, width: 9 });
  for (let x = 10; x < w; x += 64) tuft(P, x, h - 20, 26);
  P.tooth(w, h, 0.05);
}

export function paintLostFound(P, w, h) {
  sky(P, w);
  bushes(P, w);
  groundAndPath(P, w, h, w * 0.4);
  // shelves WITH bracket supports
  for (const sy of [430, 520]) {
    P.surface(50, sy, w - 100, 20, 0x8a5a33, { dir: 'h', spacing: 7, jit: 0.18, alpha: 0.7, width: 8 });
    for (const bx0 of [70, w / 2 - 10, w - 90]) P.surface(bx0, sy + 20, 12, 40, 0x6d4c41, { dir: 'v', spacing: 5, jit: 0.14, alpha: 0.7, width: 6 });
    for (let i = 0; i < 5; i++) {
      const bx = 70 + i * ((w - 160) / 5);
      if (i % 2) {
        P.contact(bx + 24, sy - 2, 50, 10, 0.3);
        P.disc(bx + 24, sy - 24, 22, 0xc96f3f, { alpha: 0.7 });
        P.disc(bx + 24, sy - 40, 12, 0x5aa338, { alpha: 0.65 });
        P.inkCircle(bx + 24, sy - 24, 22, OL, 0.35);
      } else {
        P.contact(bx + 26, sy - 2, 56, 10, 0.3);
        P.surface(bx, sy - 48, 52, 48, 0xa9743f, { dir: 'v', spacing: 7, jit: 0.16, alpha: 0.7, width: 8 });
        P.inkLine(bx, sy - 24, bx + 52, sy - 24, OL, 0.35, 2);
      }
    }
  }
  // hanging sign
  P.inkLine(w / 2 - 100, 320, w / 2 - 100, 356, OL, 0.55, 3);
  P.inkLine(w / 2 + 100, 320, w / 2 + 100, 356, OL, 0.55, 3);
  P.celBox(w / 2 - 130, 356, 260, 44, 0xfff6e0, 8, OL, 4);
  P.text('LOST & FOUND', w / 2 + 1.5, 379.5, 22, 0x2a1c12);
  P.text('LOST & FOUND', w / 2, 378, 22, 0x8a5a33);
  // loot (finished, no halo)
  const lx = w * 0.4;
  P.contact(lx, 766, 140, 22, 0.32);
  P.surface(lx - 60, 680, 120, 84, 0xc9a06a, { dir: 'v', spacing: 8, jit: 0.18, alpha: 0.7, width: 9 });
  P.inkLine(lx - 60, 722, lx + 60, 722, OL, 0.4, 3);
  P.contact(lx + 90, 772, 56, 12, 0.3);
  P.disc(lx + 90, 746, 24, 0xe04a3a, { alpha: 0.75 });
  P.inkCircle(lx + 90, 746, 24, OL, 0.45);
  P.disc(lx + 82, 738, 7, 0xffffff, { alpha: 0.5, spacing: 3 });
  // umbrella prop (fan canopy, not a lollipop)
  P.stroke(lx + 170, 772, lx + 206, 676, 5, 0x8a5a33, 0.75);
  for (let s = -2; s <= 2; s++) {
    trap(P, [[lx + 206, 676], [lx + 206 + s * 22, 690 + Math.abs(s) * 6], [lx + 206 + s * 11, 700 + Math.abs(s) * 6]], s % 2 ? 0x7ab0ff : 0x5a90e0, { dir: 'v', spacing: 5, jit: 0.12, alpha: 0.7, width: 6 });
  }
  // finished foreground crate (intentional crop)
  P.surface(-30, h - 200, 200, 200, 0xa9743f, { dir: 'v', spacing: 9, jit: 0.18, alpha: 0.75, width: 10 });
  P.inkLine(-30, h - 200, 170, h - 200, OL, 0.5, 4);
  P.inkLine(-30, h - 120, 170, h - 120, OL, 0.4, 3);
  P.surface(20, h - 170, 60, 26, 0xf5f0e1, { dir: 'h', spacing: 6, jit: 0.1, alpha: 0.7, width: 7 });
  for (let x = 220; x < w; x += 64) tuft(P, x, h - 20, 26);
  flower(P, w - 60, h - 60, 0xffd23e, 14);
  P.tooth(w, h, 0.05);
}

export function paintMap(P, w, h) {
  // OPAQUE warm paper stock first so the page background never shows through
  P.g.fillStyle = 'rgba(242,232,213,1)';
  P.g.fillRect(0, 0, w, h);
  P.area(0, 0, w, h, 0xf2e8d5, { dir: 'd', spacing: 16, jit: 0.05, alpha: 0.22, width: 16 });
  for (let i = 0; i < 600; i++) {
    const x = P.rand() * w, y = P.rand() * h;
    P.stroke(x, y, x + 6 + P.rand() * 10, y + (P.rand() - 0.5) * 2, 1, 0xd9c9a3, 0.22);
  }
  // stains as soft washes
  for (const [ex, ey, rw] of [[w * 0.2, h * 0.3, 110], [w * 0.8, h * 0.62, 130], [w * 0.45, h * 0.86, 100]])
    P.wash(ex, ey, rw, 0xc9b68a, 0.1);
  // zoo zones as soft-edged painterly washes (broken colour, no banding)
  P.wash(w * 0.3, h * 0.24, 95, 0x8ad45e, 0.42);
  P.wash(w * 0.72, h * 0.4, 85, 0x7ab0ff, 0.38);
  P.wash(w * 0.36, h * 0.6, 88, 0xffd23e, 0.36);
  P.wash(w * 0.66, h * 0.76, 80, 0xff7ab0, 0.34);
  // dashed ink trail + node icons
  const pts = [[w * 0.5, h * 0.9], [w * 0.36, h * 0.78], [w * 0.64, h * 0.78], [w * 0.5, h * 0.66], [w * 0.3, h * 0.54], [w * 0.7, h * 0.54], [w * 0.5, h * 0.42], [w * 0.5, h * 0.2]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    for (let t = 0; t < 1; t += 0.07) {
      if ((Math.floor(t / 0.07)) % 2) continue;
      P.stroke(ax + (bx - ax) * t, ay + (by - ay) * t, ax + (bx - ax) * (t + 0.04), ay + (by - ay) * (t + 0.04), 4, 0x6d4c41, 0.7);
    }
  }
  for (const [x, y] of pts) { P.disc(x, y, 14, 0xfff6e0, { alpha: 0.9, spacing: 5 }); P.inkCircle(x, y, 14, 0x4e342e, 0.7); }
  P.inkCircle(w * 0.5, h * 0.9, 20, 0x2e7d32, 0.8);
  // printed-sheet edge shading + border
  P.g.fillStyle = 'rgba(42,36,64,0.10)';
  P.g.fillRect(0, 0, w, 26); P.g.fillRect(0, h - 26, w, 26);
  P.g.fillRect(0, 0, 26, h); P.g.fillRect(w - 26, 0, 26, h);
  P.inkLine(14, 14, w - 14, 14, 0x4e342e, 0.7, 5);
  P.inkLine(14, h - 14, w - 14, h - 14, 0x4e342e, 0.7, 5);
  P.inkLine(14, 14, 14, h - 14, 0x4e342e, 0.7, 5);
  P.inkLine(w - 14, 14, w - 14, h - 14, 0x4e342e, 0.7, 5);
  const px = w - 90, py = h - 110;
  P.inkCircle(px, py, 36, 0x4e342e, 0.7);
  P.inkLine(px, py - 30, px, py + 30, 0x4e342e, 0.6, 3);
  P.inkLine(px - 30, py, px + 30, py, 0x4e342e, 0.6, 3);
  P.tooth(w, h, 0.03);
}