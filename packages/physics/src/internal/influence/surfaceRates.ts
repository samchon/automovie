import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { IRates } from "./IRates";
import type { IWaveMiss } from "./IWaveMiss";
import type { IWaveMode } from "./IWaveMode";
import type { IWaveRates } from "./IWaveRates";
import { addRates } from "./addRates";
import { phaseRates } from "./phaseRates";
import { scaleRates } from "./scaleRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound all rates of the surface of waves at a place that goes over them.
 *
 * The water that comes to a place `x` has the rest place `s` with `x = s - Σ h sin(k s - w t)`. So with the map
 * `J = 1 - Σ h k cos(k s - w t)` each order of `s` is `J⁻¹` times that of `x` and of the sines without that order of `s`
 * itself, which its lower orders give. The rise `r` per metre keeps `Jᵀ r = - Σ a k sin(k s - w t)`, whose orders follow alike.
 *
 * @param slope Greatest rise per metre.
 * @param stretch Greatest size of `J⁻¹`, 1 where the water does not go sideways.
 * @param place The place in the axes of the waves.
 * @param miss By how much a reading misses them. It goes into what is not smooth.
 * @reference Tessendorf, Simulating Ocean Water, 2004, equations 29 and 30: the waves that move the water sideways.
 */
export function surfaceRates(
  modes: readonly IWaveMode[],
  slope: number,
  stretch: number,
  { terms: way, rest }: IRates,
  miss: IWaveMiss,
): IWaveRates {
  const orders: number = way.length;
  /** The phase of each wave, whose size nobody needs, without the orders that are not known yet. */
  const phases: readonly number[][] = modes.map(() => [0]);
  for (let order: number = 1; order < orders; ++order) {
    let sum: number = way[order]!;
    for (const [index, { omega, shift }] of modes.entries())
      if (shift > 0) {
        const { terms }: IRates = phaseRates({ terms: [...phases[index]!, order === 1 ? omega : 0], rest: 0 });
        sum += sizeTimes(shift, terms[order]!);
      }
    const goes: number = sizeTimes(stretch, sum) * (1 + modes.length * SPARE);
    for (const [index, { number, omega }] of modes.entries())
      phases[index]!.push((sizeTimes(number, goes) + (order === 1 ? omega : 0)) * (1 + SPARE));
  }
  const still: IRates = { terms: way.map(() => 0), rest: 0 };
  let [height, rise, map, flow]: IRates[] = [
    { ...still, rest: miss.height },
    { ...still, rest: miss.rise },
    { ...still, rest: miss.map },
    { ...still, rest: miss.flow },
  ];
  for (const [index, { amplitude, number, omega, shift }] of modes.entries()) {
    const bends: number = sizeTimes(number, stretch);
    const wave: IRates = phaseRates({ terms: phases[index]!, rest: sizeTimes(bends, rest) });
    // The height holds in its own error that the water is found beside the place.
    height = addRates(height!, scaleRates(wave, amplitude));
    const found: IRates = { terms: wave.terms, rest: Math.min(2, sizeTimes(bends, rest + miss.place)) };
    rise = addRates(rise!, scaleRates(found, amplitude * number));
    map = addRates(map!, scaleRates(found, shift * number));
    flow = addRates(flow!, scaleRates(found, upperHypot3(amplitude * omega, shift * omega, 0)));
  }
  const slopes: number[] = [slope];
  for (let order: number = 1; order < orders; ++order) {
    let sum: number = rise!.terms[order]!;
    for (let k: number = 1; k <= order; ++k) sum += sizeTimes(map!.terms[k]!, slopes[order - k]!);
    slopes.push(sizeTimes(stretch, sum) * (1 + SPARE));
  }
  const spread: number = 1 + modes.length * SPARE;
  // Write the upward vector p = (-gradient, 1) as q n, where n is unit
  // and q >= 1. From q' = n dot p' we know q through the preceding order.
  // Project p = q n across n to bound the transverse coefficient, then use
  // n dot n = 1 to bound the component along n. Normalizing is 1-Lipschitz
  // on the whole plane, including between the exact and the sampled slope.
  const normal: number[] = [1];
  const lengths: number[] = [0];
  for (let order: number = 1; order < orders; ++order) {
    let across: number = slopes[order]!;
    let along: number = 0;
    let length: number = slopes[order]!;
    for (let k: number = 1; k < order; ++k) {
      across += sizeTimes(lengths[k]!, normal[order - k]!);
      along += sizeTimes(normal[k]!, normal[order - k]!) / 2;
      length += sizeTimes(slopes[k]!, normal[order - k]!) * (k / order);
    }
    normal.push(upperHypot3(across, along, 0) * spread);
    lengths.push(length * spread);
  }
  const loose: number = Math.min(2, sizeTimes(stretch, rise!.rest + sizeTimes(slope, map!.rest)));
  return {
    height: scaleRates(height!, spread),
    normal: scaleRates({ terms: normal, rest: loose }, spread),
    flow: scaleRates(flow!, spread),
  };
}
