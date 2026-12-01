import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { humanMersenneTwisterNext } from "./humanMersenneTwisterNext";

/*
 * A double on [0, 1) (`RNG::uniform01`): the C++ standard's
 * `generate_canonical` of 53 bits from two 32-bit outputs, the first the low
 * word, `(g0 + g1 · 2^32) / 2^64`, the largest double under 1 where the sum
 * rounds to 1.
 * Parameter state: The generator, advanced by two outputs.
 * Returns: The draw.
 */
export function humanMersenneTwisterUniform01(state: IHumanMersenneTwisterState): number {
  const low: number = humanMersenneTwisterNext(state);
  const high: number = humanMersenneTwisterNext(state);
  const value: number = (low + high * TWO32) / (TWO32 * TWO32);
  return value < 1 ? value : 1 - Number.EPSILON / 2;
}

/*
 * 2^32, the range of one output.
 */
const TWO32: number = 4294967296;
