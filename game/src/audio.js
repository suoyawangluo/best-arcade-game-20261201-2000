// Tiny WebAudio synth: every sound is an oscillator envelope, so the game ships no audio
// files and plays fully offline. Created lazily on the first user gesture (browsers block
// audio before one); shot scenes never call it, so screenshots stay silent.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, when, duration, type, volume, slideTo) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, ctx.currentTime + when);
    if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + when + duration);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(ctx.currentTime + when);
    oscillator.stop(ctx.currentTime + when + duration + 0.05);
  }

  /** Catch blip climbs with the combo: a little arpeggio, higher as the streak grows. */
  function catchSound(combo) {
    const base = 523.25 * Math.pow(1.059463, Math.min(combo, 12));
    tone(base, 0, 0.09, 'sine', 0.16);
    tone(base * 1.5, 0.05, 0.12, 'sine', 0.12);
  }

  function hitSound() {
    tone(220, 0, 0.25, 'sawtooth', 0.18, 55);
    tone(110, 0.02, 0.3, 'square', 0.1, 40);
  }

  function missSound() {
    tone(330, 0, 0.18, 'triangle', 0.08, 196);
  }

  function powerSound() {
    tone(659.25, 0, 0.1, 'sine', 0.14);
    tone(987.77, 0.08, 0.16, 'sine', 0.14);
  }

  function waveSound() {
    tone(392, 0, 0.12, 'triangle', 0.12);
    tone(523.25, 0.1, 0.12, 'triangle', 0.12);
    tone(783.99, 0.2, 0.2, 'triangle', 0.12);
  }

  function overSound() {
    tone(392, 0, 0.22, 'triangle', 0.14, 370);
    tone(311.13, 0.2, 0.22, 'triangle', 0.14, 294);
    tone(233.08, 0.4, 0.45, 'triangle', 0.14, 220);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    catchSound, hitSound, missSound, powerSound, waveSound, overSound,
  };
}
