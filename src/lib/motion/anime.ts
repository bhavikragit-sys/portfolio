'use client';

const SCRAMBLE_GLYPHS = '01XYZ/_#';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Lazy-loads Anime.js v4 and runs an accessible word/char reveal.
 * Preserves the full sentence for screen readers and crawlers.
 */
export async function revealHeadingText(
  el: HTMLElement,
  mode: 'words' | 'chars' = 'words'
): Promise<(() => void) | undefined> {
  if (prefersReducedMotion()) return undefined;
  const originalText = el.textContent ?? '';
  if (!originalText.trim()) return undefined;

  const { animate, splitText, stagger } = await import('animejs');

  const splitter = splitText(el, {
    words: mode === 'words' ? { class: 'split-word' } : false,
    chars: mode === 'chars' ? { class: 'split-char' } : false,
    accessible: true,
  });

  const targets = mode === 'chars' ? splitter.chars : splitter.words;
  if (!targets || targets.length === 0) {
    splitter.revert();
    return undefined;
  }

  const anim = animate(targets, {
    opacity: [0, 1],
    translateY: [14, 0],
    duration: 620,
    ease: 'out(3)',
    delay: stagger(mode === 'chars' ? 24 : 55),
  });

  return () => {
    anim.pause();
    splitter.revert();
  };
}

/**
 * Short scramble hover effect for mono labels and links using Anime.js v4 timer.
 * Uses a visual data-label swap or aria-label so assistive tech reads the clean text.
 */
export async function scrambleElementText(el: HTMLElement): Promise<void> {
  if (prefersReducedMotion()) return;
  const target = el.dataset.originalText ?? el.textContent ?? '';
  if (!target.trim()) return;
  el.dataset.originalText = target;
  if (!el.getAttribute('aria-label')) {
    el.setAttribute('aria-label', target);
  }
  if (el.dataset.scrambling === '1') return;
  el.dataset.scrambling = '1';

  const { createTimer } = await import('animejs');
  const duration = Math.min(420, Math.max(180, target.length * 26));
  const timer = createTimer({
    duration,
    frameRate: 30,
    onUpdate: (self) => {
      const progress = Math.min(1, self.currentTime / duration);
      const locked = Math.floor(progress * target.length);
      let out = '';
      for (let i = 0; i < target.length; i += 1) {
        const ch = target[i] ?? '';
        if (ch === ' ' || ch === '\n' || i < locked) {
          out += ch;
        } else {
          out +=
            SCRAMBLE_GLYPHS[
              Math.floor((i * 7 + self.currentTime * 0.05) % SCRAMBLE_GLYPHS.length)
            ] ?? ch;
        }
      }
      el.textContent = out;
    },
    onComplete: () => {
      el.textContent = target;
      delete el.dataset.scrambling;
      timer.pause();
    },
  });
}
