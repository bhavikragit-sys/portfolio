'use client';

import { useEffect, useRef, useState } from 'react';
import { subscribeToMasterTicker } from '@/lib/motion/ticker';
import styles from '../DotMatrixConsole.module.scss';

const CHANNELS = ['BD', 'SN', 'HH', 'TX'] as const;
const STEPS = 8;
const BPMS = [96, 120, 140] as const;
const SCALE_HZ = [220, 261.63, 293.66, 329.63, 392.0, 440, 329.63, 261.63];

const INITIAL_PATTERN: number[][] = [
  [1, 0, 0, 0, 1, 0, 1, 0], // BD
  [0, 0, 1, 0, 0, 0, 1, 0], // SN
  [1, 1, 1, 0, 1, 1, 1, 1], // HH
  [1, 0, 0, 1, 0, 1, 0, 0], // TX
];

function triggerVoice(ctx: AudioContext, channel: number, step: number): void {
  const now = ctx.currentTime;

  if (channel === 0) {
    // Punchy kick
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } else if (channel === 1) {
    // Crisp filtered noise snare
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.09), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
  } else if (channel === 2) {
    // Short high hat tick
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
  } else {
    // Minimal triangle blip melody
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(SCALE_HZ[step % SCALE_HZ.length] ?? 329.63, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }
}

export function SequencerMode() {
  const [pattern, setPattern] = useState<number[][]>(() =>
    INITIAL_PATTERN.map((row) => [...row])
  );
  const [playing, setPlaying] = useState(false);
  const [bpmIdx, setBpmIdx] = useState(1);
  const [playhead, setPlayhead] = useState(-1);

  const gridRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const patternRef = useRef(pattern);
  const playingRef = useRef(playing);
  const bpmRef = useRef<number>(BPMS[bpmIdx] ?? 120);

  useEffect(() => {
    patternRef.current = pattern;
  }, [pattern]);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    bpmRef.current = BPMS[bpmIdx] ?? 120;
  }, [bpmIdx]);

  useEffect(() => {
    let accumMs = 0;
    let step = -1;
    let visible = true;

    const el = gridRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        // Pause sequencer playback cleanly when scrolled off screen
        if (!visible && playingRef.current) {
          playingRef.current = false;
          setPlaying(false);
          setPlayhead(-1);
        }
      },
      { threshold: 0.01 }
    );
    if (el) io.observe(el);

    const onVisibilityChange = () => {
      if (document.hidden && playingRef.current) {
        playingRef.current = false;
        setPlaying(false);
        setPlayhead(-1);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const unsubscribe = subscribeToMasterTicker((_t, deltaMs) => {
      if (!playingRef.current || !visible || document.hidden) return;
      const stepMs = (60_000 / bpmRef.current) / 2; // eighth notes
      accumMs += Math.min(deltaMs, 60);
      if (accumMs >= stepMs) {
        accumMs -= stepMs;
        step = (step + 1) % STEPS;
        setPlayhead(step);

        const ctx = audioRef.current;
        if (ctx && ctx.state === 'running') {
          const grid = patternRef.current;
          for (let ch = 0; ch < CHANNELS.length; ch += 1) {
            if (grid[ch]?.[step] === 1) {
              triggerVoice(ctx, ch, step);
            }
          }
        }
      }
    });

    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      unsubscribe();
      void audioRef.current?.close();
      audioRef.current = null;
    };
  }, []);

  const togglePlay = () => {
    if (!playing) {
      try {
        if (!audioRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as Window & { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext;
          if (AudioCtx) {
            audioRef.current = new AudioCtx();
          }
        }
        if (audioRef.current?.state === 'suspended') {
          void audioRef.current.resume().catch(() => undefined);
        }
      } catch {
        // Keep visual playhead working even when audio output is blocked
      }
      playingRef.current = true;
      setPlaying(true);
    } else {
      playingRef.current = false;
      setPlaying(false);
      setPlayhead(-1);
    }
  };

  const toggleStep = (ch: number, st: number) => {
    setPattern((prev) =>
      prev.map((row, r) =>
        r === ch ? row.map((v, c) => (c === st ? (v === 1 ? 0 : 1) : v)) : row
      )
    );
  };

  return (
    <>
      <div className={styles.screen}>
        <div
          ref={gridRef}
          className={styles.seqGrid}
          role="grid"
          aria-label="8-step 4-channel pixel beat sequencer"
        >
          {CHANNELS.map((label, ch) => (
            <div key={label} className={styles.seqRow}>
              <span className={styles.seqLabel}>{label}</span>
              {Array.from({ length: STEPS }, (_, st) => {
                const on = pattern[ch]?.[st] === 1;
                const isHead = playing && playhead === st;
                const cls = [
                  styles.seqStep,
                  on ? styles.seqStepOn : '',
                  isHead ? styles.seqStepHead : '',
                  isHead && on ? styles.seqStepHeadOn : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <button
                    key={st}
                    type="button"
                    aria-label={`${label} step ${st + 1}, ${on ? 'on' : 'off'}`}
                    aria-pressed={on}
                    className={cls}
                    onClick={() => toggleStep(ch, st)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.footer}>
        <button
          type="button"
          className={`${styles.miniBtn} ${playing ? styles.miniBtnHot : ''}`}
          onClick={togglePlay}
        >
          {playing ? 'STOP' : 'PLAY'}
        </button>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() => setBpmIdx((i) => (i + 1) % BPMS.length)}
          >
            {BPMS[bpmIdx]} BPM
          </button>
          <button
            type="button"
            className={styles.miniBtn}
            onClick={() =>
              setPattern(CHANNELS.map(() => new Array<number>(STEPS).fill(0)))
            }
          >
            CLR
          </button>
        </div>
      </div>
    </>
  );
}
