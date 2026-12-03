import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
import { HUMAN_MERSENNE_TWISTER_N } from "./HUMAN_MERSENNE_TWISTER_N";

/*
 * The next 32-bit output (`genrand_int32`).
 * Parameter state: The generator.
 * Returns: An integer on [0, 0xffffffff], and the generator advanced by one
 * output.
 */
export function humanMersenneTwisterNext(
  state: IHumanMersenneTwisterState,
): IHumanMersenneTwisterDrawn {
  const spent: boolean = state.index >= HUMAN_MERSENNE_TWISTER_N;
  const words: Uint32Array = spent ? twisted(state.words) : state.words;
  const index: number = spent ? 0 : state.index;

  // Tempering.
  const a: number = words[index]!;
  const b: number = a ^ (a >>> 11);
  const c: number = b ^ ((b << 7) & 0x9d2c5680);
  const d: number = c ^ ((c << 15) & 0xefc60000);
  return {
    value: (d ^ (d >>> 18)) >>> 0,
    state: { words, index: index + 1 },
  };
}

/*
 * The next words of the generator.
 */
function twisted(words: Uint32Array): Uint32Array {
  const mt: Uint32Array = Uint32Array.from(words);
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
  return mt;
}

/*
 * A drawn number, and the generator advanced.
 */
export interface IHumanMersenneTwisterDrawn {
  value: number;
  state: IHumanMersenneTwisterState;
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
