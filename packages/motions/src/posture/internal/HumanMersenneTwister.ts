import type { IHumanMersenneTwisterState } from "./IHumanMersenneTwisterState";
/*
 * A generator seeded with a word (`init_genrand`).
 * Parameter seed: The seed, a 32-bit unsigned integer.
 * Returns: The generator's state.
 */
export function humanMersenneTwisterCreate(seed: number): IHumanMersenneTwisterState {
  const words: Uint32Array = new Uint32Array(N);
  words[0] = seed >>> 0;
  for (let i: number = 1; i < N; ++i) {
    const previous: number = words[i - 1]! ^ (words[i - 1]! >>> 30);
    words[i] = (Math.imul(1812433253, previous) + i) >>> 0;
  }
  return { words, index: N };
}

/*
 * The next 32-bit output (`genrand_int32`).
 * Parameter state: The generator, advanced by one output.
 * Returns: An integer on [0, 0xffffffff].
 */
export function humanMersenneTwisterNext(state: IHumanMersenneTwisterState): number {
  const mt: Uint32Array = state.words;
  if (state.index >= N) {
    let kk: number = 0;
    for (; kk < N - M; ++kk) {
      const y: number = (mt[kk]! & UPPER_MASK) | (mt[kk + 1]! & LOWER_MASK);
      mt[kk] = mt[kk + M]! ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0);
    }
    for (; kk < N - 1; ++kk) {
      const y: number = (mt[kk]! & UPPER_MASK) | (mt[kk + 1]! & LOWER_MASK);
      mt[kk] = mt[kk + (M - N)]! ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0);
    }
    const y: number = (mt[N - 1]! & UPPER_MASK) | (mt[0]! & LOWER_MASK);
    mt[N - 1] = mt[M - 1]! ^ (y >>> 1) ^ (y & 1 ? MATRIX_A : 0);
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
 * The state's length (`N`).
 */
const N: number = 624;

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

/*
 * 2^32, the range of one output.
 */
const TWO32: number = 4294967296;
