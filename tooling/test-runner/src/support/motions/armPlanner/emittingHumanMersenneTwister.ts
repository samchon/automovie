import { HUMAN_MERSENNE_TWISTER_N } from "../../../../../../packages/motions/src/internal/arm-trajectory/solver/HUMAN_MERSENNE_TWISTER_N";
import type { IHumanMersenneTwisterState } from "../../../../../../packages/motions/src/internal/arm-trajectory/solver/IHumanMersenneTwisterState";

/**
 * A Mersenne twister generator whose next outputs are the given words, each
 * stored as the word MT19937's tempering maps to it: the inverse of its four
 * xor-shifts, each undone by repeating it until every bit is fixed.
 *
 * @param outputs The next outputs, at most a state's worth.
 * @returns The generator, before its first output.
 */
export function emittingHumanMersenneTwister(outputs: readonly number[]): IHumanMersenneTwisterState {
  const words: Uint32Array = new Uint32Array(HUMAN_MERSENNE_TWISTER_N);
  outputs.forEach((output: number, i: number): void => {
    const a: number = output ^ (output >>> 18);
    const b: number = a ^ ((a << 15) & 0xefc60000);
    let c: number = b;
    for (let k: number = 0; k < 5; ++k) c = b ^ ((c << 7) & 0x9d2c5680);
    let d: number = c;
    for (let k: number = 0; k < 3; ++k) d = c ^ (d >>> 11);
    words[i] = d >>> 0;
  });
  return { words, index: 0 };
}
