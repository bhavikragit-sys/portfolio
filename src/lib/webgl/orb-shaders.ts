export const ORB_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aColor;
  attribute float aSeed;

  uniform float uProgress;
  uniform float uTime;
  uniform float uCalm;
  uniform float uScroll;
  uniform float uPixelRatio;
  uniform vec2 uPointer;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = clamp(uProgress, 0.0, 1.0);
    // Smooth cubic ease in vertex shader
    float eased = t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;

    vec3 pos = mix(aFrom, aTo, eased);

    // Subtle harmonic drift (disabled under reduced motion)
    float driftAmp = mix(0.045, 0.0, uCalm);
    pos.x += sin(uTime * 0.9 + aSeed * 19.3 + pos.y * 1.4) * driftAmp;
    pos.y += cos(uTime * 0.7 + aSeed * 13.7 + pos.z * 1.2) * driftAmp;
    pos.z += sin(uTime * 0.8 + aSeed * 11.1 + pos.x * 1.1) * driftAmp;

    // Scroll-linked burst/dispersion as user scrolls out of the Hero
    float burst = uScroll * (1.0 - uCalm);
    vec3 dir = normalize(pos + vec3(0.0001));
    pos += dir * burst * (0.4 + aSeed * 1.45);
    pos.y += burst * 0.65;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);

    // Soft pointer repulsion in clip space
    vec4 clipPos = projectionMatrix * mvPosition;
    vec2 ndc = clipPos.xy / max(clipPos.w, 0.0001);
    vec2 diff = ndc - uPointer;
    float dist = length(diff);
    float repelRadius = 0.34;
    if (dist < repelRadius && dist > 0.0001) {
      float push = (1.0 - dist / repelRadius) * 0.28 * (1.0 - uCalm);
      mvPosition.xy += normalize(diff) * push;
    }

    gl_Position = projectionMatrix * mvPosition;

    float baseSize = 18.5 * uPixelRatio / max(-mvPosition.z, 1.0);
    gl_PointSize = clamp(baseSize, 1.5, 9.0);

    vColor = aColor;
    float scrollFade = clamp(1.0 - burst * 0.72, 0.18, 1.0);
    vAlpha = clamp(0.88 - (-mvPosition.z - 6.6) * 0.04, 0.45, 0.95) * scrollFade;
  }
`;

export const ORB_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float r = length(centered);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.22, r);
    gl_FragColor = vec4(vColor, vAlpha * soft);
  }
`;
