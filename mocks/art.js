// Scene backdrop art for the standalone mocks — SMOOTH LUSH CARTOON (PvZ spirit)
// with deliberate COMPOSITION: a receding ground plane + converging path for
// perspective, one clear focal subject per scene (framed + leading lines),
// foreground framing for depth, and balanced vertical spacing (sky / horizon /
// midground subject / foreground). Each fn: (g, w, h) on 720x1560.

const OL = 0x33241a;
const SKY_T = 0x7ec8f7, SKY_B = 0xcdeafc;
const HORIZON = 400; // shared horizon so ground planes read consistently

const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t) {
  const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
  const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
  return ((lerp(r1, r2, t) << 16) | (lerp(g1, g2, t) << 8) | lerp(b1, b2, t)) | 0;
}

// --- kit ---
export function vBands(g, x, y, w, h, top, bottom, n = 8) {
  const bh = h / n;
  for (let i = 0; i < n; i++) { g.fillStyle(mix(top, bottom, i / (n - 1)), 1); g.fillRect(x, y + i * bh, w, bh + 1); }
}
export function glow(g, x, y, r, color, alpha = 0.22) { g.fillStyle(color, alpha); g.fillCircle(x, y, r); }
export function shadow(g, x, y, w, h, alpha = 0.25) { g.fillStyle(0x2f6f22, alpha); g.fillEllipse(x, y, w, h); }

// --- painterly kit: organic edges, hand-inked outlines, color jitter, grain ---
let noiseC = null;
function noiseTex() {
  if (noiseC) return noiseC;
  noiseC = document.createElement('canvas');
  noiseC.width = 128; noiseC.height = 128;
  const ng = noiseC.getContext('2d');
  const id = ng.createImageData(128, 128);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 112 + Math.random() * 32; // neutral around 128 for 'overlay'
    id.data[i] = v; id.data[i + 1] = v; id.data[i + 2] = v; id.data[i + 3] = 255;
  }
  ng.putImageData(id, 0, 0);
  return noiseC;
}
/** Paper/canvas tooth over the whole scene. */
export function grain(g, w, h, alpha = 0.07) {
  g.setComposite('overlay');
  g.setGlobalAlpha(alpha);
  const n = noiseTex();
  for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 128) g.drawImage(n, x, y, 128, 128);
  g.setGlobalAlpha(1);
  g.setComposite('source-over');
}
/** Stable per-position jittered radius list (organic silhouette). */
function wob(x, y, r) {
  const n = 14;
  const pts = [];
  let s = (Math.floor(x * 7 + y * 13) | 0) + 1;
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const rr = r * (0.88 + 0.24 * (((s >> 7) % 100) / 100));
    const a = (i / n) * Math.PI * 2;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  return pts;
}
function tracePts(g, pts, off) {
  g.beginPath();
  g.moveTo(pts[0][0] + off, pts[0][1] + off);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] + off, pts[i][1] + off);
  g.closePath();
}
/** Hand-inked double-stroke outline (waxy, uneven). */
export function brushCircle(g, x, y, r) {
  const p = wob(x, y, r);
  g.lineStyle(3, OL, 0.7); tracePts(g, p, 0); g.strokePath();
  g.lineStyle(2, OL, 0.3); tracePts(g, p, 1.6); g.strokePath();
}
/** Slight per-shape lightness variation so nothing is a flat uniform fill. */
function tint(col) {
  const s = (col * 2654435761) % 997;
  const t = (((s % 100) / 100) - 0.5) * 0.14;
  return t > 0 ? mix(col, 0xffffff, t) : mix(col, 0x000000, -t);
}
export function blob(g, x, y, r, col, outlined = true) {
  const j = tint(col);
  g.fillStyle(j, 1);
  tracePts(g, wob(x, y, r), 0); g.fillPath();
  // layered soft light + shade (gouache build-up, not one flat highlight)
  g.fillStyle(mix(j, 0xffffff, 0.4), 0.4); g.fillEllipse(x - r * 0.3, y - r * 0.4, r * 0.9, r * 0.6);
  g.fillStyle(mix(j, 0x000000, 0.22), 0.3); g.fillEllipse(x + r * 0.25, y + r * 0.35, r * 0.8, r * 0.5);
  if (outlined) brushCircle(g, x, y, r);
}
export function rrect(g, x, y, w, h, col, r = 10) {
  g.fillStyle(col, 1);
  if (g.fillRoundedRect) g.fillRoundedRect(x, y, w, h, r); else g.fillRect(x, y, w, h);
  g.fillStyle(mix(col, 0xffffff, 0.3), 0.4); g.fillRect(x + 3, y + 3, w - 6, h * 0.3);
  g.lineStyle(3, OL, 0.9);
  if (g.strokeRoundedRect) g.strokeRoundedRect(x, y, w, h, r); else g.strokeRect(x, y, w, h);
}
export function cloud(g, x, y, s) {
  g.fillStyle(0xffffff, 0.95);
  g.fillCircle(x, y, s); g.fillCircle(x + s * 0.9, y + s * 0.2, s * 0.8); g.fillCircle(x - s * 0.9, y + s * 0.25, s * 0.7);
}
export function flower(g, x, y, petal, s = 8) {
  for (let a = 0; a < 5; a++) {
    const ang = (a / 5) * Math.PI * 2;
    g.fillStyle(petal, 1); g.fillCircle(x + Math.cos(ang) * s, y + Math.sin(ang) * s, s * 0.7);
  }
  g.fillStyle(0xffd23e, 1); g.fillCircle(x, y, s * 0.6);
  g.lineStyle(2, OL, 0.6); g.strokeCircle(x, y, s * 0.6);
}
export function grassTuft(g, x, y, col = 0x5aa338, s = 14) {
  g.fillStyle(col, 1);
  g.fillTriangle(x - s, y, x - s * 0.4, y, x - s * 0.7, y - s);
  g.fillTriangle(x - s * 0.3, y, x + s * 0.3, y, x, y - s * 1.2);
  g.fillTriangle(x + s * 0.4, y, x + s, y, x + s * 0.7, y - s);
}
export function hedgeRow(g, y, w, bump = 34) {
  g.fillStyle(0x3f8f2f, 1);
  for (let x = -bump; x < w + bump; x += bump) g.fillCircle(x, y, bump);
  g.fillRect(0, y, w, 60);
  g.fillStyle(0x2f6f22, 0.6); g.fillRect(0, y + 30, w, 30);
  g.lineStyle(3, OL, 0.5);
  for (let x = -bump; x < w + bump; x += bump) g.strokeCircle(x, y, bump);
}
export function fence(g, y, w, h = 70) {
  g.fillStyle(0xf3e6c8, 1);
  for (let x = 0; x < w; x += 34) {
    g.fillRect(x, y, 22, h);
    g.fillTriangle(x, y, x + 22, y, x + 11, y - 12);
    g.lineStyle(2, OL, 0.5); g.strokeRect(x, y, 22, h);
  }
  g.fillStyle(0xe0d0ac, 1); g.fillRect(0, y + h * 0.3, w, 8); g.fillRect(0, y + h * 0.7, w, 8);
}
export function cuteFace(g, x, y, s = 1) {
  g.fillStyle(0xffffff, 1);
  g.fillEllipse(x - 8 * s, y, 10 * s, 12 * s);
  g.fillEllipse(x + 8 * s, y, 10 * s, 12 * s);
  g.fillStyle(0x222222, 1);
  g.fillCircle(x - 7 * s, y + 1 * s, 3.4 * s);
  g.fillCircle(x + 9 * s, y + 1 * s, 3.4 * s);
  g.lineStyle(2.5 * s, OL, 0.9);
  g.beginPath(); g.arc(x, y + 8 * s, 7 * s, 0.15 * Math.PI, 0.85 * Math.PI); g.strokePath();
}

// --- composition helpers ---
/** Receding ground plane: darker far, lighter near, converging mow stripes. */
export function groundPlane(g, w, h, horizon, vpx) {
  // PvZ-style mow bands: alternating light/dark, tightening toward horizon
  let y = horizon;
  let flip = false;
  while (y < h) {
    const t = (y - horizon) / (h - horizon);
    const bandH = 16 + t * 64;
    g.fillStyle(flip ? 0x8ad45e : 0x6fbf44, 1);
    g.fillRect(0, y, w, bandH);
    flip = !flip;
    y += bandH;
  }
  g.lineStyle(3, 0x9ade6a, 0.22);
  for (let i = -3; i <= 3; i++) g.lineBetween(vpx + i * (w / 5), h, vpx + i * (w / 26), horizon);
  g.fillStyle(0x9ade6a, 0.5);
  for (let i = 0; i < 30; i++) g.fillCircle((i * 83) % w, horizon + 20 + ((i * 47) % (h - horizon - 40)), 3);
}
/** Dirt path trapezoid converging to the focal point. */
export function path(g, horizon, focalX, topW, botW, col = 0xd9b98a) {
  g.fillStyle(col, 1);
  g.fillTriangle(focalX - topW / 2, horizon, focalX + topW / 2, horizon, focalX + botW / 2, 1560);
  g.fillTriangle(focalX - topW / 2, horizon, focalX + botW / 2, 1560, focalX - botW / 2, 1560);
  g.lineStyle(3, 0xb99767, 0.6);
  g.lineBetween(focalX - topW / 2, horizon, focalX - botW / 2, 1560);
  g.lineBetween(focalX + topW / 2, horizon, focalX + botW / 2, 1560);
}
/** Soft focal glow + edge darkening to pull the eye to the subject. */
export function focal(g, x, y, r) {
  // layered soft glows (no hard disc edge) + edge darkening
  glow(g, x, y, r, 0xfff2a0, 0.08);
  glow(g, x, y, r * 0.7, 0xfff2a0, 0.08);
  glow(g, x, y, r * 0.45, 0xfff2a0, 0.08);
  for (let i = 0; i < 5; i++) {
    const a = 0.05 * ((5 - i) / 5);
    const t = i * 22;
    g.fillStyle(0x1d3a12, a);
    g.fillRect(0, 0, t, 1560); g.fillRect(720 - t, 0, t, 1560);
  }
}

// --- scenes ---
export function shopBG(g, w, h) {
  vBands(g, 0, 0, w, HORIZON, SKY_T, SKY_B, 8);
  glow(g, 96, 96, 58, 0xfff2a0, 0.5); g.fillStyle(0xfff2a0, 1); g.fillCircle(96, 96, 32);
  g.lineStyle(3, OL, 0.5); g.strokeCircle(96, 96, 32);
  cloud(g, 320, 84, 24); cloud(g, 580, 140, 18);
  // side trees/bushes framing the horizon
  blob(g, 36, HORIZON - 34, 62, 0x3f8f2f); blob(g, 92, HORIZON - 12, 40, 0x5aa338);
  blob(g, w - 36, HORIZON - 34, 62, 0x3f8f2f); blob(g, w - 92, HORIZON - 12, 40, 0x5aa338);
  fence(g, HORIZON - 40, w, 46);
  hedgeRow(g, HORIZON - 6, w, 34);
  groundPlane(g, w, h, HORIZON, w * 0.5);
  path(g, HORIZON + 40, w * 0.5, 90, 420);
  focal(g, w * 0.5, 600, 260);
  // kiosk body
  rrect(g, 150, 430, w - 300, 250, 0xa9743f, 14);
  // Rascal peeking behind the counter (drawn before counter so he's behind it)
  blob(g, 240, 520, 42, 0x9e9e9e);
  g.fillStyle(0x33241a, 1); g.fillEllipse(240, 510, 58, 20);
  cuteFace(g, 240, 524, 1.2);
  g.fillStyle(0xe04a3a, 1); g.fillEllipse(240, 476, 54, 18); g.fillEllipse(240, 468, 36, 16);
  g.lineStyle(3, OL, 0.7); g.strokeCircle(240, 520, 42);
  // awning attached to kiosk top, scallops hang over
  for (let x = 130; x < w - 130; x += 56) {
    const col = ((x - 130) / 56) % 2 ? 0xfff6e0 : 0xe04a3a;
    g.fillStyle(col, 1); g.fillRect(x, 372, 56, 60);
    g.fillTriangle(x, 432, x + 56, 432, x + 28, 458);
    g.lineStyle(3, OL, 0.7); g.strokeRect(x, 372, 56, 60);
  }
  g.lineStyle(4, OL, 0.9); g.lineBetween(130, 372, w - 130, 372);
  // counter + produce + menu
  rrect(g, 130, 560, w - 260, 30, 0x8a5a33, 8);
  blob(g, 320, 540, 20, 0xe04a3a); blob(g, 376, 542, 18, 0xffd23e); blob(g, 434, 540, 20, 0x7ec850);
  rrect(g, 470, 450, 140, 92, 0x3a2a1a, 8);
  g.lineStyle(3, 0xfff6e0, 0.9);
  for (let i = 0; i < 3; i++) g.lineBetween(486, 472 + i * 20, 590 - (i % 2) * 28, 472 + i * 20);
  // paws hooked on the counter
  blob(g, 200, 560, 12, 0x757575); blob(g, 280, 560, 12, 0x757575);
  // flower boxes flanking the path
  rrect(g, 60, 690, 120, 40, 0x8a5a33, 6);
  flower(g, 90, 686, 0xff7ab0, 9); flower(g, 140, 684, 0xffd23e, 9);
  rrect(g, w - 180, 690, 120, 40, 0x8a5a33, 6);
  flower(g, w - 150, 686, 0x7ab0ff, 9); flower(g, w - 100, 684, 0xff7ab0, 9);
  // foreground framing
  for (let x = 10; x < w; x += 64) grassTuft(g, x, h - 20, 0x4c8f2f, 26);
  flower(g, 50, h - 60, 0xff7ab0, 14); flower(g, w - 60, h - 50, 0xffd23e, 14);
  flower(g, w / 2 - 150, h - 40, 0x7ab0ff, 12);
  grain(g, w, h);
}

export function restBG(g, w, h) {
  vBands(g, 0, 0, w, HORIZON, SKY_T, SKY_B, 8);
  cloud(g, 220, 90, 20); cloud(g, 520, 140, 16);
  // tree canopy frames the top
  g.fillStyle(0x3f8f2f, 1);
  for (const [cx, cy, r] of [[70, 30, 92], [240, 10, 112], [440, 30, 96], [630, 10, 100]]) g.fillCircle(cx, cy, r);
  g.fillStyle(0x5aa338, 0.6);
  for (const [cx, cy, r] of [[50, 10, 50], [220, -10, 60], [420, 10, 50], [610, -10, 55]]) g.fillCircle(cx, cy, r);
  g.lineStyle(3, OL, 0.4);
  for (const [cx, cy, r] of [[70, 30, 92], [240, 10, 112], [440, 30, 96], [630, 10, 100]]) g.strokeCircle(cx, cy, r);
  fence(g, HORIZON - 40, w, 46);
  groundPlane(g, w, h, HORIZON, w * 0.42);
  // path leads to the bench (focal at left-third under the tree)
  path(g, HORIZON + 40, w * 0.42, 80, 380);
  focal(g, w * 0.42, 620, 250);
  // bench focal
  shadow(g, w * 0.42, 660, 320, 22, 0.3);
  rrect(g, w * 0.42 - 160, 580, 320, 34, 0xa9743f, 10);
  g.fillStyle(0x8a5a33, 1); g.fillRect(w * 0.42 - 140, 614, 26, 60); g.fillRect(w * 0.42 + 114, 614, 26, 60);
  g.lineStyle(3, OL, 0.6); g.strokeRect(w * 0.42 - 140, 614, 26, 60); g.strokeRect(w * 0.42 + 114, 614, 26, 60);
  rrect(g, w * 0.42 - 160, 520, 320, 26, 0xa9743f, 8);
  // lantern post = secondary focal right
  g.fillStyle(0x8a5a33, 1); g.fillRect(w - 130, 440, 12, 170);
  g.lineStyle(3, OL, 0.6); g.strokeRect(w - 130, 440, 12, 170);
  glow(g, w - 124, 440, 44, 0xffd700, 0.3);
  rrect(g, w - 142, 420, 36, 44, 0xffd23e, 8);
  g.lineStyle(3, OL, 0.7); g.strokeRect(w - 142, 420, 36, 44);
  // flower bed leading in from left
  for (let x = 60; x < 280; x += 44) flower(g, x, 720, x % 88 ? 0xff7ab0 : 0xffd23e, 10);
  rrect(g, 56, 740, 230, 30, 0x8a5a33, 6);
  // watering can
  blob(g, 470, 740, 26, 0x7ab0ff);
  g.fillStyle(0x7ab0ff, 1); g.fillRect(490, 726, 40, 10);
  g.lineStyle(3, OL, 0.6); g.strokeCircle(470, 740, 26);
  // butterflies
  g.fillStyle(0xffd23e, 1); g.fillEllipse(320, 470, 14, 10); g.fillEllipse(334, 470, 14, 10);
  g.fillStyle(0xff7ab0, 1); g.fillEllipse(520, 510, 12, 9); g.fillEllipse(532, 510, 12, 9);
  // foreground framing
  for (let x = 10; x < w; x += 64) grassTuft(g, x, h - 20, 0x4c8f2f, 26);
  flower(g, 60, h - 60, 0xffd23e, 14); flower(g, w - 70, h - 50, 0xff7ab0, 14);
  grain(g, w, h);
}

export function lockerBG(g, w, h) {
  vBands(g, 0, 0, w, HORIZON, SKY_T, SKY_B, 8);
  cloud(g, 240, 90, 18); cloud(g, 540, 130, 14);
  hedgeRow(g, HORIZON - 6, w, 34);
  groundPlane(g, w, h, HORIZON, w * 0.5);
  // path converges straight to the OPEN middle locker = focal
  path(g, HORIZON + 40, w * 0.5, 80, 360);
  focal(g, w * 0.5, 560, 240);
  const cw = 170, gap = 26;
  const x0 = w / 2 - ((3 * cw + 2 * gap) / 2);
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (cw + gap);
    const open = i === 1;
    g.fillStyle(open ? 0x2f6f66 : 0x59b7a8, 1);
    if (g.fillRoundedRect) g.fillRoundedRect(x, 420, cw, 260, { tl: 40, tr: 40 }); else g.fillRect(x, 420, cw, 260);
    g.fillStyle(mix(open ? 0x2f6f66 : 0x59b7a8, 0xffffff, 0.3), 0.4);
    g.fillRect(x + 6, 426, cw - 12, 60);
    g.lineStyle(4, OL, 0.9);
    if (g.strokeRoundedRect) g.strokeRoundedRect(x, 420, cw, 260, { tl: 40, tr: 40 }); else g.strokeRect(x, 420, cw, 260);
    if (open) {
      glow(g, x + cw / 2, 550, 84, 0xffd700, 0.28);
      g.fillStyle(0x8a5a33, 1); g.fillRect(x + cw / 2 - 4, 440, 8, 60);
      g.lineStyle(3, OL, 0.7); g.strokeCircle(x + cw / 2, 508, 10);
    } else {
      g.lineStyle(3, OL, 0.6);
      for (let v = 0; v < 3; v++) g.lineBetween(x + 40, 460 + v * 16, x + cw - 40, 460 + v * 16);
      g.fillStyle(0xffd23e, 1); g.fillCircle(x + cw - 30, 550, 10);
      g.lineStyle(3, OL, 0.7); g.strokeCircle(x + cw - 30, 550, 10);
      if (i === 2) { rrect(g, x + 30, 470, 60, 40, 0xfff6e0, 6); g.lineStyle(2, OL, 0.6); g.lineBetween(x + 38, 484, x + 82, 484); g.lineBetween(x + 38, 496, x + 82, 496); }
    }
    rrect(g, x + cw / 2 - 26, 640, 52, 24, 0xfff6e0, 6);
    blob(g, x + 30, 410, 14, 0x5aa338); blob(g, x + 44, 404, 12, 0x7ec850);
  }
  flower(g, 80, 740, 0xff7ab0, 10); flower(g, w - 80, 750, 0xffd23e, 10);
  rrect(g, w / 2 - 120, 770, 240, 26, 0xa9743f, 8);
  for (let x = 10; x < w; x += 64) grassTuft(g, x, h - 20, 0x4c8f2f, 26);
  grain(g, w, h);
}

export function lostFoundBG(g, w, h) {
  vBands(g, 0, 0, w, HORIZON, SKY_T, SKY_B, 8);
  cloud(g, 200, 80, 18); cloud(g, 520, 120, 14);
  hedgeRow(g, HORIZON - 6, w, 34);
  groundPlane(g, w, h, HORIZON, w * 0.4);
  // shelves at midground left/right framing a central path to the loot focal
  path(g, HORIZON + 40, w * 0.4, 80, 340);
  focal(g, w * 0.4, 700, 220);
  rrect(g, 40, 430, 250, 20, 0x8a5a33, 6);
  for (let i = 0; i < 3; i++) {
    const bx = 60 + i * 80;
    if (i % 2) { blob(g, bx + 24, 406, 20, 0xc96f3f); g.lineStyle(3, OL, 0.6); g.strokeCircle(bx + 24, 406, 20); blob(g, bx + 24, 392, 11, 0x5aa338); }
    else { rrect(g, bx, 380, 48, 48, 0xa9743f, 6); g.lineStyle(2, OL, 0.6); g.lineBetween(bx, 404, bx + 48, 404); }
  }
  rrect(g, w - 290, 430, 250, 20, 0x8a5a33, 6);
  for (let i = 0; i < 3; i++) {
    const bx = w - 270 + i * 80;
    if (i % 2) { rrect(g, bx, 384, 48, 44, 0xc9a06a, 6); g.lineStyle(2, OL, 0.6); g.lineBetween(bx + 24, 384, bx + 24, 428); }
    else { blob(g, bx + 24, 406, 20, 0x7ab0ff); g.lineStyle(3, OL, 0.6); g.strokeCircle(bx + 24, 406, 20); }
  }
  // hanging sign focal-top
  g.lineStyle(3, OL, 0.8); g.lineBetween(w / 2 - 100, 320, w / 2 - 100, 356); g.lineBetween(w / 2 + 100, 320, w / 2 + 100, 356);
  rrect(g, w / 2 - 130, 356, 260, 44, 0xfff6e0, 10);
  // loot pile focal (center-left on the path)
  shadow(g, w * 0.4, 760, 130, 18, 0.3);
  rrect(g, w * 0.4 - 60, 680, 120, 84, 0xc9a06a, 8);
  g.lineStyle(3, OL, 0.6); g.lineBetween(w * 0.4 - 60, 722, w * 0.4 + 60, 722);
  shadow(g, w * 0.4 + 90, 770, 60, 14, 0.3);
  g.fillStyle(0xe04a3a, 1); g.fillCircle(w * 0.4 + 90, 746, 24);
  g.lineStyle(3, OL, 0.7); g.strokeCircle(w * 0.4 + 90, 746, 24);
  g.fillStyle(0xffffff, 0.5); g.fillEllipse(w * 0.4 + 82, 738, 12, 8);
  g.lineStyle(4, 0x8a5a33, 1); g.lineBetween(w * 0.4 + 170, 770, w * 0.4 + 210, 680);
  g.fillStyle(0x7ab0ff, 1); g.fillEllipse(w * 0.4 + 210, 676, 60, 22);
  // foreground crate corner (large, cropped) = depth
  rrect(g, -30, h - 200, 200, 200, 0xa9743f, 10);
  g.lineStyle(3, OL, 0.6); g.lineBetween(-30, h - 120, 170, h - 120);
  for (let x = 220; x < w; x += 64) grassTuft(g, x, h - 20, 0x4c8f2f, 26);
  flower(g, w - 60, h - 60, 0xffd23e, 14);
  grain(g, w, h);
}

// printed zoo-guide map (warm paper, cute doodles)
export function mapBG(g, w, h) {
  vBands(g, 0, 0, w, h, 0xf6eeda, 0xe8dcbd, 10);
  g.fillStyle(0xd9c9a3, 0.35);
  g.fillEllipse(w * 0.2, h * 0.3, 220, 140);
  g.fillEllipse(w * 0.8, h * 0.62, 260, 180);
  g.fillStyle(0xc9b68a, 0.25); g.fillCircle(w * 0.7, h * 0.18, 60);
  g.lineStyle(6, 0x4e342e, 1); g.strokeRect(14, 14, w - 28, h - 28);
  g.lineStyle(2, 0x4e342e, 0.6); g.strokeRect(26, 26, w - 52, h - 52);
  flower(g, 70, 70, 0xff7ab0, 10); flower(g, w - 70, 70, 0xffd23e, 10);
  grassTuft(g, 70, h - 60, 0x5aa338, 16); grassTuft(g, w - 70, h - 60, 0x5aa338, 16);
  const px = w - 90, py = h - 110;
  g.fillStyle(0x4e342e, 0.9);
  g.fillTriangle(px, py - 30, px - 9, py, px + 9, py);
  g.fillTriangle(px, py + 30, px - 9, py, px + 9, py);
  g.fillTriangle(px - 30, py, px, py - 9, px, py + 9);
  g.fillTriangle(px + 30, py, px, py - 9, px, py + 9);
  g.lineStyle(2, 0x4e342e, 0.8); g.strokeCircle(px, py, 36);
  grain(g, w, h, 0.08);
}