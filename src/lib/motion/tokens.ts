export const MOTION_DURATION = {
  fast: 0.2,
  base: 0.45,
  slow: 0.75,
  reveal: 0.7,
  morph: 1.15,
  tidy: 0.55,
  loaderMaxMs: 1200,
} as const;

export const MOTION_EASE = {
  out: 'power3.out',
  inOut: 'power2.inOut',
  expoOut: 'expo.out',
  elasticTidy: 'back.out(1.25)',
  springUi: { type: 'spring' as const, stiffness: 380, damping: 30, mass: 0.8 },
  springDrag: { type: 'spring' as const, stiffness: 320, damping: 26, mass: 0.9 },
} as const;
