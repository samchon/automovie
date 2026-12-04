import { test_motions_skill_human_skill as verify } from "../../../../../packages/motions/src/internal/striking-timing/human-skill/test_motions_skill_human_skill.test";

/**
 * Check skill overrides and deterministic distribution replay.
 *
 * Scenarios:
 *
 * 1. Fill absent axes from the overall level, preserve explicit zero and one, and
 *    refuse values outside the interval. Compare the prescribed quarter-level
 *    blend and scatter.
 * 2. Replay a keyed sample, then change each address field and the series
 *    selection to obtain distinct stream keys.
 * 3. Compare fixed-input normal, ex-Gaussian and log-normal values. A zero-time
 *    scale takes no sample.
 * 4. Tagged level and continuous records keep their value and axis overrides.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases identify the skill fields, key domains, distribution inputs and zero-time behavior.
 * @evidence contracts/development/testing.md#behavioral-verification The skill functions use indexed deterministic streams and separate oracles for resolution, mapping and timing.
 * @evidence contracts/development/testing.md#independent-expectations Literal fixed inputs give the interpolation and the standard normal transform, the independent exponential term and log-normal moment conversion.
 */
export function test_motions_skill_human_skill(): void {
  verify();
}
