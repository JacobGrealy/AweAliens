// Minimal Canvas2D stand-in with the same call surface as Phaser.GameObjects.Graphics,
// so the scene art in art.js can run in a plain browser page for fast iteration.
const css = (col) => (typeof col === 'number' ? '#' + col.toString(16).padStart(6, '0') : col);

export class CGraphics {
  constructor(ctx) {
    this.c = ctx;
    this.fill = 0xffffff;
    this.fa = 1;
    this.line = 0xffffff;
    this.la = 1;
    this.lw = 1;
  }
  fillStyle(col, a = 1) { this.fill = col; this.fa = a; }
  lineStyle(w, col, a = 1) { this.lw = w; this.line = col; this.la = a; }
  fillRect(x, y, w, h) {
    const c = this.c;
    c.globalAlpha = this.fa; c.fillStyle = css(this.fill); c.fillRect(x, y, w, h); c.globalAlpha = 1;
  }
  strokeRect(x, y, w, h) {
    const c = this.c;
    c.globalAlpha = this.la; c.strokeStyle = css(this.line); c.lineWidth = this.lw; c.strokeRect(x, y, w, h); c.globalAlpha = 1;
  }
  fillCircle(x, y, r) {
    const c = this.c;
    c.globalAlpha = this.fa; c.fillStyle = css(this.fill);
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  }
  strokeCircle(x, y, r) {
    const c = this.c;
    c.globalAlpha = this.la; c.strokeStyle = css(this.line); c.lineWidth = this.lw;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  }
  fillEllipse(x, y, w, h) {
    const c = this.c;
    c.globalAlpha = this.fa; c.fillStyle = css(this.fill);
    c.beginPath(); c.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  }
  fillTriangle(x0, y0, x1, y1, x2, y2) {
    const c = this.c;
    c.globalAlpha = this.fa; c.fillStyle = css(this.fill);
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.closePath(); c.fill(); c.globalAlpha = 1;
  }
  lineBetween(x0, y0, x1, y1) {
    const c = this.c;
    c.globalAlpha = this.la; c.strokeStyle = css(this.line); c.lineWidth = this.lw;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.globalAlpha = 1;
  }
  beginPath() { this.c.beginPath(); }
  moveTo(x, y) { this.c.moveTo(x, y); }
  lineTo(x, y) { this.c.lineTo(x, y); }
  arc(x, y, r, s, e) { this.c.arc(x, y, r, s, e); }
  closePath() { this.c.closePath(); }
  fillPath() { this.c.fill(); }
  drawImage(img, x, y, w, h) { this.c.drawImage(img, x, y, w, h); }
  setComposite(op) { this.c.globalCompositeOperation = op; }
  setGlobalAlpha(a) { this.c.globalAlpha = a; }
  strokePath() {
    const c = this.c;
    c.globalAlpha = this.la; c.strokeStyle = css(this.line); c.lineWidth = this.lw; c.stroke(); c.globalAlpha = 1;
  }
  save() { this.c.save(); }
  restore() { this.c.restore(); }
  translateCanvas(x, y) { this.c.translate(x, y); }
}