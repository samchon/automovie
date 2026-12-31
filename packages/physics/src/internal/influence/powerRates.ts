import { AutoMovieGeometryMath } from "@automovie/geometry";

import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound a power of a number that stays above 0.
 *
 * With `f = gᵖ` the coefficients follow from `n g₀ fₙ = Σ (p j - n + j) gⱼ fₙ₋ⱼ` over `j` from 1 to `n`. Each size takes the
 * least `g₀`.
 *
 * @param least The least that the number is, not below 0. At 0 nothing bounds its rates.
 */
export function powerRates({ terms, rest }: IRates, least: number, power: number): IRates {
  /** The least of the smooth part alone, and of everything between it and the number. */
  const floor: number = Math.max(0, least * (1 - SPARE) - rest * (1 + SPARE));
  const first: number = power < 0
    ? (floor > 0 ? AutoMovieGeometryMath.pow(floor, power) * (1 + SPARE) : Infinity)
    : AutoMovieGeometryMath.pow(terms[0]!, power) * (1 + SPARE);
  const out: number[] = [first];
  for (let order: number = 1; order < terms.length; ++order) {
    let sum: number = 0;
    for (let j: number = 1; j <= order; ++j)
      sum += sizeTimes(sizeTimes(Math.abs(power * j - order + j), terms[j]!), out[order - j]!);
    out.push(sum === 0 ? 0 : floor > 0 ? (sum / (order * floor)) * (1 + SPARE) : Infinity);
  }
  return {
    terms: out,
    rest: rest === 0
      ? 0
      : floor > 0
        ? Math.abs(power) * sizeTimes(AutoMovieGeometryMath.pow(power < 1 ? floor : terms[0]! + rest, power - 1), rest) * (1 + SPARE)
        : Infinity,
  };
}
