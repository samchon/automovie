import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterUniform01 } from "./humanMersenneTwisterUniform01";

/*
 * A double on [lower, upper) (`RNG::uniformReal`).
 * Parameter state: The generator.
 * Parameter lower: The least value.
 * Parameter upper: The bound above every value.
 * Returns: The draw.
 */
export function humanMersenneTwisterUniformReal(
  state: IHumanMersenneTwisterState,
  lower: number,
  upper: number,
): number {
  return (upper - lower) * humanMersenneTwisterUniform01(state) + lower;
}
