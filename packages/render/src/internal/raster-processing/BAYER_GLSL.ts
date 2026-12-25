/**
 * GLSL of the 4 x 4 ordered-dither pattern: a value in [0, 1) for a pixel, each
 * sixteenth once in every block of four by four.
 *
 * @reference B. E. Bayer, "An optimum method for two-level rendition of continuous-tone pictures", IEEE International Conference on Communications, 1973
 */
export const BAYER_GLSL: string = `float bayer(ivec2 pixel) {
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return float(m[(pixel.x & 3) + 4 * (pixel.y & 3)]) / 16.0;
}`;
