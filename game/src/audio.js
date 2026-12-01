// Pulau Bertahan — tiny WebAudio sounds, all oscillators, no audio files.
// The context is created on the first user gesture; every call before that
// is a no-op, so headless runs stay silent.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function blip(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function createAudio() {
  return {
    unlock() { ensure(); },
    chop() { blip(180, 0.08, 'triangle', 0.16, 90); },
    pickup() { blip(660, 0.09, 'sine', 0.14, 990); },
    build() { blip(140, 0.16, 'square', 0.1, 70); blip(280, 0.12, 'triangle', 0.1, 140); },
    hit() { blip(220, 0.07, 'sawtooth', 0.12, 160); },
    hurt() { blip(110, 0.25, 'sawtooth', 0.16, 55); },
    eat() { blip(520, 0.08, 'sine', 0.12, 780); blip(780, 0.08, 'sine', 0.1, 1040); },
    dawn() { blip(392, 0.18, 'sine', 0.12); setTimeout(() => blip(523, 0.22, 'sine', 0.12), 140); },
    over() { blip(330, 0.3, 'triangle', 0.14, 165); setTimeout(() => blip(220, 0.4, 'triangle', 0.12, 110), 220); },
    setMuted(m) { muted = m; },
  };
}
