// Tiny synthesised sounds, made with the Web Audio API at play time: no audio
// files, no network. Created lazily on the first user gesture; silent until then.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function tone(freq, seconds, type, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainValue, ctx.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + when);
      osc.stop(ctx.currentTime + when + seconds);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    gobble() { tone(320, 0.09, 'square', 0.05); tone(240, 0.09, 'square', 0.05, 0.09); },
    pickup() { tone(660, 0.08, 'sine', 0.08); tone(880, 0.12, 'sine', 0.08, 0.07); },
    feather() { tone(520, 0.1, 'triangle', 0.08); tone(780, 0.1, 'triangle', 0.08, 0.08); tone(1040, 0.16, 'triangle', 0.08, 0.16); },
    jump() { tone(300, 0.12, 'sine', 0.05); },
    hit() { tone(140, 0.25, 'sawtooth', 0.1); tone(90, 0.3, 'sawtooth', 0.1, 0.05); },
    caught() { tone(220, 0.3, 'sawtooth', 0.1); tone(165, 0.4, 'sawtooth', 0.1, 0.25); tone(110, 0.6, 'sawtooth', 0.1, 0.5); },
    escaped() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.09, i * 0.14));
    },
  };
}
