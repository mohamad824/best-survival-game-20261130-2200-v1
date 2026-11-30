// Tiny synthesized sounds: WebAudio oscillators only, no files, no network.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function beep(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.12, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g); g.connect(c.destination);
  o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  chop() { beep(180, 0.08, 'square', 0.10, 90); },
  pickup() { beep(660, 0.12, 'sine', 0.12, 990); },
  craft() { beep(440, 0.15, 'triangle', 0.12, 880); beep(880, 0.1, 'sine', 0.06); },
  hit() { beep(220, 0.1, 'sawtooth', 0.14, 70); },
  hurt() { beep(140, 0.25, 'sawtooth', 0.16, 60); },
  wolf() { beep(90, 0.4, 'sawtooth', 0.10, 180); },
  eat() { beep(520, 0.1, 'sine', 0.1, 700); },
  fire() { beep(300, 0.3, 'triangle', 0.07, 500); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.12), i * 140)); },
  lose() { [400, 300, 200, 120].forEach((f, i) => setTimeout(() => beep(f, 0.35, 'sawtooth', 0.1), i * 160)); },
  boss() { beep(70, 0.7, 'sawtooth', 0.18, 45); },
};
