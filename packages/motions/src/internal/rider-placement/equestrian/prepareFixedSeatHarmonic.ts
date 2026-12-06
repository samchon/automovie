import type { IFixedSeatHarmonicHarmonic } from "./IFixedSeatHarmonicHarmonic";

/**
 * Prepare a squared distance to a fixed target as a joint turns, `A + B cos t +
 * C sin t` of its turn `t` from the centre of its range (a point on a circle
 * about the joint's axis, its distance squared to a fixed point), recovered
 * from the range's two ends and its middle, `t = −half, 0, half`. The range's
 * cosine and sine are fixed here.
 * Parameter half: The range's half width, radians, under a half turn.
 * Returns: The reader of the harmonic's three coefficients, from the values at
 * the range's low end, its middle and its high end.
 */
export function prepareFixedSeatHarmonic(
  half: number,
): (low: number, middle: number, high: number) => IFixedSeatHarmonicHarmonic {
  const cosine: number = Math.cos(half);
  const gap: number = 1 - cosine;
  const span: number = 2 * Math.sin(half);
  return (
    low: number,
    middle: number,
    high: number,
  ): IFixedSeatHarmonicHarmonic => {
    const constant: number = ((low + high) / 2 - middle * cosine) / gap;
    return {
      constant,
      cosine: middle - constant,
      sine: (high - low) / span,
    };
  };
}
