import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { HUMAN_MERSENNE_TWISTER_N } from "./HUMAN_MERSENNE_TWISTER_N";

/*
 * The next 32-bit output (`genrand_int32`).
 * Parameter state: The generator, advanced by one output.
 * Returns: An integer on [0, 0xffffffff].
 */
export function humanMersenneTwisterNext(state: IHumanMersenneTwisterState): number {
  const mt: Uint32Array = state.words;
  if (state.index >= HUMAN_MERSENNE_TWISTER_N) {
    let kk: number = 0;
    for (; kk < HUMAN_MERSENNE_TWISTER_N - M; ++kk) {
      const y: number = (mt[kk]! & UPPER_MASK) | (mt[kk + 1]! & LOWER_MASK);
      mt[kk] = mt[kk + M]! ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0);
    }
    for (; kk < HUMAN_MERSENNE_TWISTER_N - 1; ++kk) {
      const y: number = (mt[kk]! & UPPER_MASK) | (mt[kk + 1]! & LOWER_MASK);
      mt[kk] = mt[kk + (M - HUMAN_MERSENNE_TWISTER_N)]! ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0);
    }
    const y: number = (mt[HUMAN_MERSENNE_TWISTER_N - 1]! & UPPER_MASK) | (mt[0]! & LOWER_MASK);
    mt[HUMAN_MERSENNE_TWISTER_N - 1] = mt[M - 1]! ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0);
    state.index = 0;
  }
  let y: number = mt[state.index++]!;

  // Tempering.
  y ^= y >>> 11;
  y ^= (y << 7) & 0x9d2c5680;
  y ^= (y << 15) & 0xefc60000;
  y ^= y >>> 18;
  return y >>> 0;
}

/*
 * The middle word's offset (`M`).
 */
const M: number = 397;

/*
 * The constant vector a (`MATRIX_A`).
 */
const MATRIX_A: number = 0x9908b0df;

/*
 * The most significant w - r bits (`UPPER_MASK`).
 */
const UPPER_MASK: number = 0x80000000;

/*
 * The least significant r bits (`LOWER_MASK`).
 */
const LOWER_MASK: number = 0x7fffffff;
