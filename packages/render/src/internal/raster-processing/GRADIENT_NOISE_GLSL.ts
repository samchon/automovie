/**
 * GLSL of a value in [0, 1) for a pixel whose neighbours take values far from
 * each other, spread evenly over any small part of the picture.
 *
 * @reference Jimenez, "Next Generation Post Processing in Call of Duty: Advanced
 *   Warfare", SIGGRAPH 2014 Advances in Real-Time Rendering: interleaved
 *   gradient noise.
 */
export const GRADIENT_NOISE_GLSL: string = `float gradientNoise(vec2 pixel) {
  return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
}`;
