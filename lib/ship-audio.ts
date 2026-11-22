"use client";
/**
 * Tiny synthesized ship sounds (Web Audio, no audio files to download).
 * Nothing plays until the visitor clicks, and everything respects the mute toggle.
 */
const KEY = "adief-ship-muted";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let hum: { stop: () => void } | null = null;

export function isMuted() { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } }
export function setMuted(muted: boolean) {
  try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch { /* optional */ }
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.05);
}

/** Must be called from a click/key handler (browsers only allow audio after a gesture). */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = isMuted() ? 0 : 0.5; master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
}

function noiseBuffer(seconds: number) {
  const c = ctx!; const buffer = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buffer.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
function envelope(gain: GainNode, at: number, peak: number, attack: number, release: number) {
  gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(peak, at + attack); gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
}

/** Heavy toggle switch. */
export function playSwitch() {
  if (!ctx || !master) return; const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(0.08);
  const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 1800; band.Q.value = 1.4;
  const g = ctx.createGain(); envelope(g, t, 0.9, 0.002, 0.06);
  src.connect(band).connect(g).connect(master); src.start(t);
  const thump = ctx.createOscillator(); thump.frequency.setValueAtTime(140, t); thump.frequency.exponentialRampToValueAtTime(50, t + 0.12);
  const tg = ctx.createGain(); envelope(tg, t, 0.6, 0.004, 0.14); thump.connect(tg).connect(master); thump.start(t); thump.stop(t + 0.2);
}

/** Low CRT / life-support hum that keeps running quietly until stopped. */
export function startHum() {
  if (!ctx || !master || hum) return; const t = ctx.currentTime;
  const out = ctx.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.05, t + 1.2); out.connect(master);
  const a = ctx.createOscillator(); a.frequency.value = 55; const b = ctx.createOscillator(); b.type = "triangle"; b.frequency.value = 110.4;
  const bg = ctx.createGain(); bg.gain.value = 0.35;
  a.connect(out); b.connect(bg).connect(out); a.start(); b.start();
  hum = { stop: () => { if (!ctx) return; const n = ctx.currentTime; out.gain.setTargetAtTime(0, n, 0.4); a.stop(n + 2); b.stop(n + 2); hum = null; } };
}
export function stopHum() { hum?.stop(); }

/** One terminal key tick. */
export function playTick() {
  if (!ctx || !master) return; const t = ctx.currentTime;
  const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = 1900 + Math.random() * 500;
  const g = ctx.createGain(); envelope(g, t, 0.035, 0.001, 0.025); o.connect(g).connect(master); o.start(t); o.stop(t + 0.04);
}

/** Shutters / hull rumble: filtered noise swelling and settling. */
export function playRumble(seconds = 2.2) {
  if (!ctx || !master) return; const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(seconds);
  const low = ctx.createBiquadFilter(); low.type = "lowpass"; low.frequency.setValueAtTime(120, t); low.frequency.linearRampToValueAtTime(420, t + seconds * .6);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + seconds * .35); g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(low).connect(g).connect(master); src.start(t);
}

/** Jump: rising whoosh. */
export function playJump() {
  if (!ctx || !master) return; const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(1.1);
  const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.Q.value = 2; band.frequency.setValueAtTime(300, t); band.frequency.exponentialRampToValueAtTime(3200, t + .7);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.45, t + .45); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
  src.connect(band).connect(g).connect(master); src.start(t);
}
