import { AutoMovieGeometryMath } from "@automovie/geometry";

/** The constants of the perceptual quantizer. */
const M1: number = 2610 / 16384;
const M2: number = (2523 / 4096) * 128;
const C1: number = 3424 / 4096;
const C2: number = (2413 / 4096) * 32;
const C3: number = (2392 / 4096) * 32;

/**
 * The perceptual quantizer between a value in [0, 1] and light in cd/m² up to
 * 10,000.
 *
 * @reference Rec. ITU-R BT.2100-2, table 4 (SMPTE ST 2084).
 */
export const PQ: Readonly<{
  /** Light of a value. */
  decode: (
    value: number,
    pow?: (base: number, exp: number) => number,
  ) => number;
  /** Value of a light. */
  encode: (
    light: number,
    pow?: (base: number, exp: number) => number,
  ) => number;
}> = {
  decode: (
    value: number,
    pow: (base: number, exp: number) => number = AutoMovieGeometryMath.pow,
  ): number => {
    const root: number = pow(value, 1 / M2);
    return 10_000 * pow(Math.max(root - C1, 0) / (C2 - C3 * root), 1 / M1);
  },
  encode: (
    light: number,
    pow: (base: number, exp: number) => number = AutoMovieGeometryMath.pow,
  ): number => {
    const power: number = pow(light / 10_000, M1);
    return pow((C1 + C2 * power) / (1 + C3 * power), M2);
  },
};
