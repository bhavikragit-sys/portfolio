const MUTE_KEY = 'portfolio_pg_muted';

let audioCtx: AudioContext | null = null;
let cachedMuted: boolean | null = null;

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export function isSfxMuted(): boolean {
  if (cachedMuted !== null) return cachedMuted;
  if (typeof window === 'undefined') return false;
  try {
    cachedMuted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    cachedMuted = false;
  }
  return cachedMuted;
}

export function setSfxMuted(muted: boolean): void {
  cachedMuted = muted;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }
}

function getCtx(): AudioContext | null {
  if (isSfxMuted() || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockSfx(): void {
  const ctx = getCtx();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

function tone(
  type: OscillatorType,
  freqStart: number,
  freqEnd: number,
  duration: number,
  gainPeak = 0.06,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore restricted Web Audio environments
  }
}

export function playLaser(): void {
  tone('square', 680, 220, 0.075, 0.035);
}

export function playExplosion(): void {
  tone('sawtooth', 160, 42, 0.16, 0.055);
  tone('triangle', 95, 36, 0.2, 0.05);
}

export function playPowerUp(): void {
  tone('square', 392, 523.25, 0.07, 0.04, 0);
  tone('square', 523.25, 659.25, 0.08, 0.04, 0.06);
  tone('square', 659.25, 783.99, 0.11, 0.045, 0.12);
}

export function playMystery(): void {
  tone('triangle', 880, 620, 0.09, 0.035, 0);
  tone('triangle', 740, 1020, 0.1, 0.035, 0.08);
}

export function playSlice(): void {
  tone('triangle', 260, 110, 0.08, 0.05);
}

export function playPerfect(combo: number): void {
  const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
  const freq = PENTATONIC[idx] ?? 440;
  tone('triangle', freq, freq * 1.02, 0.18, 0.06);
  tone('sine', freq * 1.5, freq * 1.5, 0.12, 0.035, 0.03);
}

export function playMiss(): void {
  tone('sawtooth', 190, 58, 0.26, 0.06);
}

export function playKey(): void {
  tone('triangle', 520, 340, 0.025, 0.022);
}

export function playError(): void {
  tone('sawtooth', 135, 95, 0.08, 0.035);
}

export function playShatter(): void {
  tone('square', 480, 260, 0.06, 0.032, 0);
  tone('triangle', 720, 960, 0.09, 0.03, 0.04);
}

export function playLevelUp(): void {
  tone('triangle', 440, 554.37, 0.09, 0.045, 0);
  tone('triangle', 554.37, 659.25, 0.14, 0.05, 0.08);
}

export function playRotate(): void {
  tone('triangle', 420, 560, 0.04, 0.025);
}

export function playHardDrop(): void {
  tone('sawtooth', 180, 62, 0.09, 0.045);
}

export function playLineClear(lines: number): void {
  if (lines >= 4) {
    tone('triangle', 523.25, 523.25, 0.08, 0.055, 0);
    tone('triangle', 659.25, 659.25, 0.08, 0.055, 0.06);
    tone('triangle', 783.99, 783.99, 0.09, 0.055, 0.12);
    tone('triangle', 1046.5, 1046.5, 0.18, 0.06, 0.18);
  } else {
    tone('triangle', 392, 523.25, 0.09, 0.045, 0);
    tone('triangle', 523.25, 659.25, 0.11, 0.045, 0.06);
  }
}

export function playRockSplit(): void {
  tone('sawtooth', 240, 95, 0.1, 0.04);
}

export function playCatch(combo: number): void {
  const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
  const f = PENTATONIC[idx] ?? 440;
  tone('triangle', f, f * 1.18, 0.1, 0.05);
}

export function playZoomies(): void {
  tone('square', 440, 660, 0.07, 0.035, 0);
  tone('square', 660, 880, 0.09, 0.04, 0.06);
  tone('square', 880, 1174, 0.12, 0.04, 0.12);
}

export function playJump(): void {
  tone('triangle', 260, 480, 0.09, 0.045);
}

export function playDoubleJump(): void {
  tone('triangle', 380, 680, 0.1, 0.048);
}

export function playStomp(): void {
  tone('sawtooth', 220, 72, 0.08, 0.05);
}

// --- CAT: Knock It Off ---
export function playClink(): void {
  tone('triangle', 1180, 920, 0.045, 0.032);
  tone('sine', 1640, 1520, 0.035, 0.02, 0.01);
}

export function playCeramicBreak(): void {
  tone('sawtooth', 520, 160, 0.09, 0.045);
  tone('triangle', 1240, 380, 0.075, 0.04, 0.015);
  tone('square', 220, 85, 0.11, 0.035, 0.02);
}

export function playGlassShatter(): void {
  tone('sine', 2400, 1480, 0.06, 0.03, 0);
  tone('triangle', 1860, 940, 0.075, 0.032, 0.018);
  tone('sine', 3100, 1950, 0.05, 0.025, 0.032);
}

export function playSpark(): void {
  tone('sawtooth', 920, 210, 0.12, 0.045);
  tone('square', 1400, 480, 0.06, 0.03, 0.02);
}

export function playSwat(): void {
  tone('triangle', 290, 120, 0.075, 0.045);
}

// --- BOT: Missile Lock ---
export function playLock(count: number): void {
  const idx = Math.min(PENTATONIC.length - 1, Math.max(0, (count - 1) % PENTATONIC.length));
  const octave = count > PENTATONIC.length ? 2 : 1;
  const f = (PENTATONIC[idx] ?? 440) * octave;
  tone('sine', f, f * 1.04, 0.065, 0.035);
}

export function playMissileWhoosh(): void {
  tone('sawtooth', 320, 640, 0.08, 0.024);
}

export function playVolleyHit(): void {
  tone('sawtooth', 140, 42, 0.24, 0.065);
  tone('triangle', 523.25, 783.99, 0.16, 0.045, 0.04);
}

// --- BUN: Draw the Way ---
export function playPenGlide(speedNorm = 0.5): void {
  const freq = 420 + Math.min(1, Math.max(0, speedNorm)) * 340;
  tone('sine', freq, freq * 1.03, 0.024, 0.012);
}

export function playCarrot(streak: number): void {
  const idx = Math.min(PENTATONIC.length - 1, Math.max(0, streak - 1));
  const f = PENTATONIC[idx] ?? 440;
  tone('triangle', f, f * 1.25, 0.11, 0.048);
}

export function playBirdBonk(): void {
  tone('square', 340, 140, 0.085, 0.042);
  tone('triangle', 560, 280, 0.06, 0.028, 0.02);
}
