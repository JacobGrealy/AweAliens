// Tiny WebAudio synth SFX — no audio assets; unlocked on first user gesture.
let ctx: AudioContext | null = null;

export function unlockAudio(): void {
  if (!ctx) {
    const AC: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

function env(g: GainNode, t: number, dur: number, vol: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
  env(g, t, dur, vol);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 900;
  const g = ctx.createGain();
  env(g, t, dur, vol);
  src.connect(filt).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  ui: (): void => tone(620, 0.06, 'sine', 0.12),
  place: (): void => tone(160, 0.12, 'square', 0.2, 110),
  merge: (): void => {
    tone(520, 0.1, 'triangle', 0.18, 780);
    tone(780, 0.12, 'triangle', 0.12, 1040);
  },
  key: (): void => tone(880, 0.08, 'sine', 0.16, 1320),
  boom: (): void => {
    noise(0.3, 0.3);
    tone(90, 0.3, 'sine', 0.25, 40);
  },
  gas: (): void => noise(0.35, 0.16),
  leak: (): void => tone(200, 0.3, 'sawtooth', 0.22, 90),
  pop: (): void => tone(420, 0.08, 'triangle', 0.16, 120),
  won: (): void => {
    tone(523, 0.12, 'square', 0.16);
    tone(659, 0.12, 'square', 0.16);
    tone(784, 0.2, 'square', 0.16);
  },
  lost: (): void => tone(300, 0.3, 'sawtooth', 0.2, 120),
};