import {
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

/*
 * Whether a blend kept inside the cone lies within the joint resolution of
 * the cap, `AutoMovieEngineRomTolerance` degrees of swing, over a segment of
 * `travel` degrees: no further below `t` than that share of the segment.
 */
function within(blend: number, t: number, travel: number): boolean {
  return blend <= t + 1e-15 && t - blend <= AutoMovieEngineRomTolerance / travel;
}

/**
 * `swingConeBlend` is the largest fraction `t` of the segment from an anchor to
 * an end at which the swing cone angle stays within the limit, read to the
 * joint resolution (`AutoMovieEngineRomTolerance`, degrees of swing): the
 * fraction kept is inside the cone and no more than that resolution short of
 * its edge.
 *
 * Scenarios:
 *
 * 1. An end already inside the limit gives 1.
 * 2. Along one axis the cone angle is linear in `t`, so flexion 0 -> 90 under a 45
 *    degree limit gives t = 1/2, kept at most 0.01 / 90 below it.
 * 3. From an anchor of 20 degrees to 80 under a 50 degree limit, t = 1/2, kept
 *    at most 0.01 / 60 below it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names an admitted endpoint, a one-axis clip from zero and the same calculation from a nonzero anchor.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Kinematics.prepareSwingConeBlend with one inside endpoint and two authored one-axis segments.
 * @evidence contracts/development/testing.md#independent-expectations An inside endpoint selects weight 1. Single-axis rotation gives linear angle on these segments, and the limits 45 within [0,90] and 50 within [20,80] sit at their exact midpoints.
 */
export function test_engine_rom_swing_cone_blend(): void {
  const fromRest = AutoMovieEngineKinematics.prepareSwingConeBlend(0, 0, 45);
  const fromAnchor = AutoMovieEngineKinematics.prepareSwingConeBlend(20, 0, 50);
  TestValidator.equals("inside the limit", fromRest(30, 0), 1);
  TestValidator.predicate(
    "half the segment",
    within(fromRest(90, 0), 0.5, 90),
  );
  TestValidator.predicate(
    "from an anchor",
    within(fromAnchor(80, 0), 0.5, 60),
  );
}
