// Web Audio API + Titreşim ile gerçek Mors Kodu S.O.S. (... --- ...) alarm sesi
export const SOS_MORSE_PATTERN = [
  150, 80, 150, 80, 150, 220,
  400, 100, 400, 100, 400, 220,
  150, 80, 150, 80, 150,
];

export function playSosMorseSiren(cycles = 2) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    let offset = ctx.currentTime + 0.03;
    for (let cycle = 0; cycle < cycles; cycle += 1) {
      for (let i = 0; i < SOS_MORSE_PATTERN.length; i += 2) {
        const dur = SOS_MORSE_PATTERN[i] / 1000;
        const gap = (SOS_MORSE_PATTERN[i + 1] || 320) / 1000;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(i >= 6 && i <= 10 ? 740 : 960, offset);

        gain.gain.setValueAtTime(0.001, offset);
        gain.gain.exponentialRampToValueAtTime(0.24, offset + 0.02);
        gain.gain.setValueAtTime(0.24, offset + dur - 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, offset + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(offset);
        osc.stop(offset + dur);

        offset += dur + gap;
      }
      offset += 0.4;
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(SOS_MORSE_PATTERN);
    }

    return ctx;
  } catch {
    return null;
  }
}

export function stopSosMorseSiren(ctx) {
  try {
    if (ctx && ctx.state !== 'closed') {
      ctx.close().catch(() => {});
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(0);
    }
  } catch {
    // ignore
  }
}
