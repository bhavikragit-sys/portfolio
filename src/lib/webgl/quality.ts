'use client';

export interface QualityProfile {
  tier: number;
  orbParticles: number;
  dpr: number;
  enableWebGL: boolean;
}

const DEFAULT_FALLBACK: QualityProfile = {
  tier: 1,
  orbParticles: 1100,
  dpr: 1.5,
  enableWebGL: true,
};

export async function getWebGLQuality(): Promise<QualityProfile> {
  if (typeof window === 'undefined') return DEFAULT_FALLBACK;
  const maxDpr = Math.min(window.devicePixelRatio || 1, 2);
  const isPhone = window.innerWidth < 768;

  try {
    const { getGPUTier } = await import('detect-gpu');
    const result = await getGPUTier();
    const tier = result.tier;

    if (tier === 0) {
      return {
        tier: 0,
        orbParticles: 0,
        dpr: 1,
        enableWebGL: false,
      };
    }

    if (isPhone) {
      return {
        tier,
        orbParticles: 850,
        dpr: Math.min(maxDpr, 1.5),
        enableWebGL: true,
      };
    }

    if (tier === 1 || result.isMobile) {
      return {
        tier,
        orbParticles: 1400,
        dpr: Math.min(maxDpr, 1.5),
        enableWebGL: true,
      };
    }

    return {
      tier,
      orbParticles: 2400,
      dpr: maxDpr,
      enableWebGL: true,
    };
  } catch {
    return {
      ...DEFAULT_FALLBACK,
      orbParticles: isPhone ? 850 : 1400,
      dpr: Math.min(maxDpr, 1.5),
    };
  }
}
