import { test_motions_legged_crab_gaits as verify } from "../../../../../packages/motions/src/legged/test_motions_legged_crab_gaits.test";

/**
 * Stage eight crab footfalls on a constant-frequency stride clock.
 *
 * Scenarios:
 * 1. Alternating tetrapod timing switches between two written groups of four
 *    feet at half-second intervals on a one-hertz clock.
 * 2. Metachronal timing advances by an eighth of a turn per pair and uses
 *    authored right-side opposition. An entry offset shifts the cue time.
 * 3. The clock holds outside the window and replays after out-of-order reads.
 *    An opposition of one is refused next to the admitted value 0.999.
 */
export function test_motions_legged_crab_gaits(): void {
  verify();
}
