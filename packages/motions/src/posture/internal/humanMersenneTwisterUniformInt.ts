import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterUniformReal } from "./humanMersenneTwisterUniformReal";

/*
 * An integer on [lower, upper] (`RNG::uniformInt`): the floor of a real draw
 * on [lower, upper + 1), the upper bound where it rounds above it.
 * Parameter state: The generator.
 * Parameter lower: The least value.
 * Parameter upper: The greatest value.
 * Returns: The draw.
 */
export function humanMersenneTwisterUniformInt(
  state: IHumanMersenneTwisterState,
  lower: number,
  upper: number,
): number {
  const r: number = Math.floor(humanMersenneTwisterUniformReal(state, lower, upper + 1));
  return r > upper ? upper : r;
}
