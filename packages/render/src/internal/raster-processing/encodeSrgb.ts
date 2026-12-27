import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * The sRGB value of a share of light, both in [0, 1].
 *
 * @reference IEC 61966-2-1:1999, the transfer function of sRGB.
 */
export function encodeSrgb(light: number): number {
  return light <= 0.0031308
    ? light * 12.92
    : 1.055 * AutoMovieGeometryMath.pow(light, 1 / 2.4) - 0.055;
}
