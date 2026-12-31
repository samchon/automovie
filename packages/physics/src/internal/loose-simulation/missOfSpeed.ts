import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "../influence/IRates";
import { sizeTimes } from "../influence/sizeTimes";

/**
 * Bound how fast a value can leave the cubic through it at both ends and both thirds of a time.
 *
 * The error is `w f[a, b, c, d, t]` with `w = (t - a) (t - b) (t - c) (t - d)`. So its rate is `w'` times a divided difference of
 * four orders and `w` times one of five, which are at most the Taylor coefficients of these orders. `|w'|` is at most `2/9` of the
 * third power of the time, at its ends, and `|w|` at most `1/81` of the fourth one.
 *
 * @param seconds Length of the time, above 0.
 * @reference Davis, Interpolation and Approximation, 1975, section 3.7: the rate of a divided difference.
 */
export function missOfSpeed({ terms, rest }: IRates, seconds: number): number {
  if (rest > 0 || terms.length < 6) return Infinity;
  const cube: number = seconds * seconds * seconds;
  return ((2 / 9) * sizeTimes(terms[4]!, cube) + sizeTimes(terms[5]!, cube * seconds) / 81) * (1 + SPARE);
}
