// Sprout Hollow — tiny sounds, synthesized with WebAudio. No audio files:
// each effect is a short oscillator blip, created on first use so the page
// stays silent until the player interacts.

let ctx = null;
let enabled = true;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Play one blip: frequency in Hz, length in seconds, wave shape. */
function blip(freq, seconds, type = 'sine', volume = 0.08) {
  if (!enabled) return;
  const ac = audioCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

export const sounds = {
  plant() {
    blip(520, 0.12, 'sine');
    setTimeout(() => blip(660, 0.1, 'sine'), 70);
  },
  water() {
    blip(880, 0.08, 'triangle', 0.05);
    setTimeout(() => blip(740, 0.08, 'triangle', 0.05), 60);
    setTimeout(() => blip(620, 0.1, 'triangle', 0.05), 120);
  },
  harvest() {
    blip(660, 0.1, 'sine');
    setTimeout(() => blip(880, 0.14, 'sine'), 80);
  },
  coin() {
    blip(988, 0.1, 'square', 0.04);
    setTimeout(() => blip(1319, 0.16, 'square', 0.04), 90);
  },
  error() {
    blip(180, 0.15, 'sawtooth', 0.04);
  },
  day() {
    blip(392, 0.12, 'sine');
    setTimeout(() => blip(523, 0.12, 'sine'), 100);
    setTimeout(() => blip(659, 0.18, 'sine'), 200);
  },
};

/** Toggle sound on/off; returns the new state. */
export function toggleSound() {
  enabled = !enabled;
  return enabled;
}
