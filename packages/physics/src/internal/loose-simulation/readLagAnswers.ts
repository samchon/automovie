/**
 * Read how far a critically damped spring stays behind an end that speeds up.
 *
 * An end that starts with an acceleration `a` and a jerk `j` is `a * gain * t²` and `j * jerk * t³` ahead after `t` seconds.
 * With `z` as the rate times these seconds the shares are `(1 - (1 + z) e⁻ᶻ) / z²` and `(z - 2 + (2 + z) e⁻ᶻ) / z³`. Both
 * differences cancel near 0, where their series is summed instead.
 *
 * @param z Rate times seconds, above 0.
 * @param fades `e⁻ᶻ`.
 */
export function readLagAnswers(
  z: number,
  fades: number,
): { readonly gain: number; readonly jerk: number } {
  if (z >= SERIES)
    return {
      gain: (1 - (1 + z) * fades) / (z * z),
      jerk: (z - 2 + (2 + z) * fades) / (z * z * z),
    };
  let gain: number = 0;
  let jerk: number = 0;
  /** `(-z)ᵏ / (k + 2)!` */
  let term: number = 1 / 2;
  for (let k: number = 0; k < TERMS; ++k) {
    gain += (k + 1) * term;
    jerk += ((k + 1) * term) / (k + 3);
    term *= -z / (k + 3);
  }
  return { gain, jerk };
}

/**
 * Below it the series is summed.
 *
 * The greater of both cancellations loses `4 / z³` roundings, which are 256 here.
 */
const SERIES: number = 1 / 4;

/**
 * Terms of the series.
 *
 * The signs alternate and the terms fall, so the rest is less than the first one left out. That is
 * `13 / (14! 4¹²)`, or 9e-18, for the gain and less for the jerk, below the rounding of the sum.
 */
const TERMS: number = 12;
