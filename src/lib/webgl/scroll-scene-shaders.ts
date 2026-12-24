export const FIELD_VERTEX_SHADER = /* glsl */ `
  attribute float aSeed;
  attribute float aIsRed;

  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  uniform vec2 uPointer;

  varying float vIsRed;
  varying float vAlpha;

  void main() {
    vec3 p = position;

    p.x += sin(uTime * 0.25 + aSeed * 17.0 + uScroll * 4.5) * 0.35;
    p.y += cos(uTime * 0.22 + aSeed * 13.0) * 0.28 + (uScroll - 0.5) * 5.0;
    p.z += sin(uTime * 0.18 + aSeed * 21.0 + uScroll * 3.0) * 0.4;

    p.x += uPointer.x * 0.38 * (0.4 + aSeed * 0.6);
    p.y += uPointer.y * 0.28 * (0.4 + aSeed * 0.6);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float dist = max(-mv.z, 1.0);
    gl_PointSize = clamp((12.0 + aIsRed * 8.0) * uPixelRatio / dist, 1.1, 4.4);

    vIsRed = aIsRed;
    vAlpha = clamp(1.0 - dist / 24.0, 0.06, 0.42) * (0.7 + 0.3 * sin(uTime * 0.9 + aSeed * 31.0));
  }
`;

export const FIELD_FRAGMENT_SHADER = /* glsl */ `
  varying float vIsRed;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.15, r);
    vec3 baseCol = mix(vec3(0.925, 0.914, 0.882), vec3(1.0, 0.169, 0.141), vIsRed);
    gl_FragColor = vec4(baseCol, vAlpha * soft * mix(0.4, 0.68, vIsRed));
  }
`;

/**
 * Continuous 5-shape scroll-scrubbed morph shader:
 * uMorph flows smoothly from 0.0 (orb) -> 1.0 (build stack) -> 2.0 ({ }) -> 3.0 (camera) -> 4.0 (envelope)
 * Includes per-particle staggered murmuration delay + curved tangent swirl!
 */
export const STORY_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aS0;
  attribute vec3 aS1;
  attribute vec3 aS2;
  attribute vec3 aS3;
  attribute vec3 aS4;
  attribute float aSeed;
  attribute float aIsRed;

  uniform float uMorph;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPixelRatio;
  uniform vec2 uPointer;

  varying float vIsRed;
  varying float vAlpha;

  float smootherstep(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  vec3 getShapePos(float idx) {
    if (idx < 0.5) return aS0;
    if (idx < 1.5) return aS1;
    if (idx < 2.5) return aS2;
    if (idx < 3.5) return aS3;
    return aS4;
  }

  void main() {
    float m = clamp(uMorph, 0.0, 4.0);
    float seg = min(floor(m), 3.0);
    float rawFrac = m - seg;

    // Stagger each particle's flight slightly for silky liquid murmuration
    float delay = aSeed * 0.24;
    float localT = smootherstep((rawFrac - delay) / (1.0 - delay));

    vec3 pFrom = getShapePos(seg);
    vec3 pTo = getShapePos(seg + 1.0);
    vec3 pos = mix(pFrom, pTo, localT);

    // Graceful curved tangent arc swirl during mid-morph
    float mid = sin(localT * 3.14159265);
    float angle = aSeed * 6.2831853 + uTime * 0.9;
    vec3 swirl = vec3(
      cos(angle) * 0.72 - pos.z * 0.22,
      sin(angle * 1.15) * 0.55,
      sin(angle) * 0.72 + pos.x * 0.22
    );
    pos += swirl * mid * 0.65;

    // Subtle organic breathing motion even while settled on a shape
    pos.x += sin(uTime * 0.7 + aSeed * 17.0 + pos.y * 0.8) * 0.028;
    pos.y += cos(uTime * 0.62 + aSeed * 11.0 + pos.x * 0.8) * 0.028;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);

    // Soft pointer repulsion
    vec4 clip = projectionMatrix * mv;
    vec2 ndc = clip.xy / max(clip.w, 0.0001);
    vec2 diff = ndc - uPointer;
    float d = length(diff);
    if (d < 0.3 && d > 0.0001) {
      mv.xy += normalize(diff) * (1.0 - d / 0.3) * 0.32;
    }

    gl_Position = projectionMatrix * mv;

    float dist = max(-mv.z, 1.0);
    float flowBoost = 1.0 + mid * 0.28;
    gl_PointSize = clamp((23.0 + aIsRed * 11.0) * flowBoost * uPixelRatio / dist, 1.5, 6.4);

    vIsRed = aIsRed;
    vAlpha = uOpacity * clamp(0.9 - (dist - 8.5) * 0.055, 0.42, 0.98) * (0.9 + mid * 0.1);
  }
`;

export const STORY_FRAGMENT_SHADER = /* glsl */ `
  varying float vIsRed;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.14, r);
    vec3 col = mix(vec3(0.925, 0.914, 0.882), vec3(1.0, 0.169, 0.141), vIsRed);
    gl_FragColor = vec4(col, vAlpha * soft);
  }
`;
