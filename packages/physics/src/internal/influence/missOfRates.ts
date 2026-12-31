import { SPARE } from "../free-flight/SPARE";
import type { IRateMiss } from "./IRateMiss";
import type { IRates } from "./IRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound how far the cubic through a value at both ends and both thirds of a time misses it.
 *
 * Of a smooth value it misses the fourth Taylor coefficient times `|s (s - 1/3) (s - 2/3) (s - 1)|`, which is at most 1/81,
 * times the fourth power of the time. The cubic through what is left is at most 1.632 times as large as that, and both add up.
 *
 * @param seconds Length of the time, above 0.
 * @reference Davis, Interpolation and Approximation, 1975, theorem 3.1.1: the error of a polynomial through given points.
 */
export function missOfRates({ terms, rest }: IRates, seconds: number): IRateMiss {
  const square: number = seconds * seconds;
  return {
    smooth: terms.length > 4 ? (sizeTimes(terms[4]!, square * square) / 81) * (1 + SPARE) : Infinity,
    rough: sizeTimes(rest, GAIN),
  };
}

/** One more than the greatest sum of the sizes of the four Lagrange polynomials of these places, `1.6312`. */
const GAIN: number = 2.632;
