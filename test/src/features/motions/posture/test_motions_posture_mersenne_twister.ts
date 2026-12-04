import { TestValidator } from "@nestia/e2e";

import type { IHumanMersenneTwisterState } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/IHumanMersenneTwisterState";
import { humanMersenneTwisterCreate } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/humanMersenneTwisterCreate";
import { humanMersenneTwisterNext } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/humanMersenneTwisterNext";
import { humanMersenneTwisterUniform01 } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/humanMersenneTwisterUniform01";
import { prepareHumanMersenneTwisterUniformInt } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanMersenneTwisterUniformInt";

/**
 * `HumanMersenneTwister` is MT19937 (Matsumoto and Nishimura 1998): seeded by
 * `init_genrand`, its outputs are the reference sequence.
 *
 * The C++ standard fixes the reference: `std::mt19937` with the default seed
 * 5489 outputs 3499211612 and 581869302 first, and 4123659995 as its 10000th
 * output ([rand.predef]).
 *
 * Scenarios:
 *
 * 1. Seed 5489: the first two outputs and the 10000th.
 * 2. `uniform01` composes two outputs, the first the low word, over 2^64.
 * 3. `uniformInt` stays within its bounds.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines exact MT19937 seeded sequence, low/high-word double conversion and bounded integers.
 * @evidence contracts/development/testing.md#behavioral-verification Reads seed 5489 through output 10000, then checks direct floating-point and integer draws.
 * @evidence contracts/development/testing.md#independent-expectations The published reference fixes 3499211612, 581869302 and 4123659995. Combining the first two words independently fixes the normalized double.
 */
export function test_motions_posture_mersenne_twister(): void {
  // 1. The reference outputs.
  const state: IHumanMersenneTwisterState = humanMersenneTwisterCreate(5489);
  const first = humanMersenneTwisterNext(state);
  const second = humanMersenneTwisterNext(first.state);
  let last = second;
  for (let k: number = 3; k <= 10000; ++k)
    last = humanMersenneTwisterNext(last.state);
  TestValidator.equals(
    "the reference outputs",
    [first.value, second.value, last.value],
    [3499211612, 581869302, 4123659995],
  );

  // 2. Two words make one double.
  const fresh: IHumanMersenneTwisterState = humanMersenneTwisterCreate(5489);
  const two32: number = 4294967296;
  TestValidator.equals(
    "a double from the low word and the high word",
    humanMersenneTwisterUniform01(fresh).value,
    (3499211612 + 581869302 * two32) / (two32 * two32),
  );

  // 3. Integers within bounds.
  let ints: IHumanMersenneTwisterState = humanMersenneTwisterCreate(7);
  const integer = prepareHumanMersenneTwisterUniformInt(-2, 3);
  const drawn = Array.from({ length: 200 }, () => {
    const next = integer(ints);
    ints = next.state;
    return next.value;
  });
  TestValidator.predicate(
    "every integer lies within its bounds",
    drawn.every((v: number): boolean => [-2, -1, 0, 1, 2, 3].includes(v)),
  );
}
