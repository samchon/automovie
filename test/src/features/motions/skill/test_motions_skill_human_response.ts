import { test_motions_skill_human_response as verify } from "../../../../../packages/motions/src/internal/seeded-variation/human-response/test_motions_skill_human_response.test";

/**
 * Check how skill, cue lead and input kind affect response latency.
 *
 * Scenarios:
 *
 * 1. With a centred draw, read the heard band's median, 0.183 s ·
 *    exp(−σ² / 2) with σ = √ln(1 + 0.207²), and a prepared response 0.05 s
 *    shorter.
 * 2. Use the same early draw for a reaction and an authored wait. The
 *    reaction floors at 0.1 s and the authored wait at zero.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases specify clock units, lead and both distinct latency floors.
 * @evidence contracts/development/testing.md#behavioral-verification The latency resolver receives explicit fixture draws and the two supported input kinds.
 * @evidence contracts/development/testing.md#independent-expectations A uniform of one half is the zero of the truncated normal, so the log-normal gives its median, computed here from the band's mean and coefficient of variation; the 0.05 s lead subtracts directly. The lower bounds are supplied as literal expectations.
 */
export function test_motions_skill_human_response(): void {
  verify();
}
