// Gentle, optional Web Audio API sound effects for playful feedback

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  freq: number,
  duration = 0.08,
  type: OscillatorType = 'sine',
  volume = 0.08,
  endFreq?: number
) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore audio errors
  }
}

export const sfx = {
  pop: () => playTone(520, 0.08, 'sine', 0.09, 760),
  snap: () => playTone(360, 0.07, 'triangle', 0.1, 620),
  erase: () => playTone(320, 0.09, 'sine', 0.07, 180),
  click: () => playTone(600, 0.04, 'sine', 0.05),
  drop: () => playTone(260, 0.11, 'triangle', 0.09, 140),
  success: () => {
    playTone(523.25, 0.1, 'sine', 0.08);
    setTimeout(() => playTone(659.25, 0.1, 'sine', 0.08), 80);
    setTimeout(() => playTone(783.99, 0.18, 'sine', 0.09), 160);
  },
  warn: () => {
    playTone(260, 0.1, 'sawtooth', 0.05);
    setTimeout(() => playTone(210, 0.14, 'sawtooth', 0.05), 100);
  },
};
