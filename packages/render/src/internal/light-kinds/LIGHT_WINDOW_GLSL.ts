/**
 * The smooth end of a light's reach `r`; a zero reach has none.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): smooth distance attenuation window
 */
export const LIGHT_WINDOW_GLSL: string = /* glsl */ `float window(float d, float r) {
  if (r <= 0.0) return 1.0;
  float ratio = d / r;
  float fade = clamp(1.0 - ratio * ratio * ratio * ratio, 0.0, 1.0);
  return fade * fade;
}`;
