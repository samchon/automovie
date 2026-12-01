import { HUMAN_RANDOM_SEEDS_DEFAULT_SEED } from "./HUMAN_RANDOM_SEEDS_DEFAULT_SEED";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

/*
 * OMPL's seed generator (`RNGSeedGenerator`, github.com/ompl/ompl
 * src/ompl/util/src/RandomNumbers.cpp lines 51-112 at commit
 * 340bd214be6e87fe758a75e04203d665429b020f, BSD-3-Clause, Copyright (c) 2008,
 * Willow Garage, Inc.), seeded with its first seed (`RNGSeedGenerator::setSeed`,
 * `sGen_.seed(seed)`): a `std::ranlux24_base`, the C++ standard's
 * `subtract_with_carry_engine<uint_fast32_t, 24, 10, 24>`, seeded by its
 * `linear_congruential_engine<uint_fast32_t, 40014, 0, 2147483563>`, ported
 * from libc++ (github.com/llvm/llvm-project
 * libcxx/include/__random/subtract_with_carry_engine.h, `seed`, at commit
 * 93b1f81e03ef4c717a9d222b46f78c38bcff0a3f, Apache-2.0 WITH LLVM-exception).
 * Draw seeds from it with `nextHumanRandomSeed`.
 * Parameter first: The first seed, positive.
 * Returns: The generator's state.
 */
export function createHumanRandomSeeds(first: number): IHumanRandomSeedsState {
  // The engine's long lag `r`, its range 2^24, and the seeding engine's
  // multiplier and modulus.
  const r: number = 24;
  const range: number = 16777216;
  const multiplier: number = 40014;
  const modulus: number = 2147483563;

  // The seeding engine, seeded with the default seed for a seed of zero
  // (libc++'s `__seed`).
  let x: number =
    (first === 0 ? HUMAN_RANDOM_SEEDS_DEFAULT_SEED : first) % modulus;
  if (x === 0) x = 1;
  const words: number[] = [];
  for (let i: number = 0; i < r; ++i) {
    x = (multiplier * x) % modulus;
    words.push(x % range);
  }
  return { words, carry: words[r - 1] === 0 ? 1 : 0, index: 0 };
}
