import { SPARE } from "../free-flight/SPARE";
import type { ILengthRates } from "./ILengthRates";
import type { IRates } from "./IRates";
import { pickRates } from "./pickRates";
import { restRates } from "./restRates";
import { sizeTimes } from "./sizeTimes";
import { stillRates } from "./stillRates";

/**
 * Bound the length of a vector as a number.
 *
 * It bends where the vector passes 0. So a short one is taken for 0 where that proves more.
 *
 * @param seconds Length of the time.
 * @param chord Whether the error is measured against the chord of the two ends.
 */
export function lengthRates({ vector, least, greatest }: ILengthRates, seconds: number, chord: boolean = false): IRates {
  const { terms, rest } = vector;
  const floor: number = least * (1 - SPARE) - rest * (1 + SPARE);
  if (!(floor > 0)) return restRates(stillRates(0), greatest);
  // Write the smooth vector v as a length q times a unit direction n.
  // From q² = v · v, q_k starts with n · v_k. Only the products of
  // lower orders need division by q. At order two the remaining term
  // is the squared transverse velocity over 2q.
  const sizes: number[] = terms.slice(0, 2);
  for (let k: number = 2; k < terms.length; ++k) {
    let sum: number = 0;
    for (let j: number = 1; j < k; ++j) {
      sum += sizeTimes(terms[j]!, terms[k - j]!);
      if (k > 2) sum += sizeTimes(sizes[j]!, sizes[k - j]!);
    }
    sizes.push((terms[k]! + sum / floor / 2) * (1 + SPARE));
  }
  const smooth: IRates = { terms: sizes, rest };
  const rough: IRates = restRates(stillRates(0), greatest);
  // The fourth rate can grow much faster than the second in gusts.
  // Giving another order must not cost the flight its tighter chord.
  if (chord) return sizeTimes(sizes[2] ?? Infinity, seconds * seconds) / 4 + 2 * rest <= 2 * greatest
    ? smooth
    : rough;
  return pickRates(seconds, smooth, rough);
}
