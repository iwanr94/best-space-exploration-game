// audio.js — tiny WebAudio bleeps, synthesised, no audio files. The context is
// created on the first user gesture; every call before that is a silent no-op.
let audioContext = null;
let muted = false;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(freqStart, freqEnd, seconds, type, gain) {
  if (muted || !audioContext || audioContext.state !== 'running') return;
  try {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const amp = audioContext.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(amp);
    amp.connect(audioContext.destination);
    osc.start(now);
    osc.stop(now + seconds);
  } catch {
    // Sound is garnish; a failure must never break the game.
  }
}

// A soft ping when a scan locks on.
export function playScan() {
  blip(620, 940, 0.22, 'sine', 0.12);
}

// A bright two-note chime when a site is discovered.
export function playDiscovery() {
  blip(520, 780, 0.18, 'triangle', 0.14);
  setTimeout(() => blip(780, 1180, 0.26, 'triangle', 0.12), 90);
}

// A low thunk when cargo is surveyed aboard.
export function playSurvey() {
  blip(220, 140, 0.2, 'square', 0.08);
}

// A short warning buzz when fuel runs low.
export function playLowFuel() {
  blip(180, 120, 0.3, 'sawtooth', 0.07);
}
