import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { admitWallTop } from "../../../../../packages/motions/src/terrain/internal/admitWallTop";
import { nclose } from "../../internal/nclose";

/** Four positive terms below 3 m require at most 8 binary64 rounding units. */
const ROUNDING: number = 8 * Number.EPSILON * 3;

/**
 * Compare the staged top to the hand's vertical limit from its wall step.
 *
 * Scenarios:
 *
 * 1. The 0.55 m step plus a 1.25 m shoulder and 0.75 m arm reaches 2.55 m, or
 *    4.55 m in world coordinates when the floor stands at 2 m.
 * 2. A top at 4.6 m is refused with the 2.55 m local bound and its 0.05 m miss.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines maximum geometric reach from a wall step relative to the staged floor and its refusal details.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the wall-run top admission with a translated stage and compares a reachable and slightly higher target.
 * @evidence contracts/development/testing.md#independent-expectations Summing step, shoulder and arm gives 2.55 m local and 4.55 m world. A target at 4.6 m reports the local bound and 0.05 m excess.
 */
export function test_motions_terrain_wall_run_top(): void {
  const measure: Parameters<typeof admitWallTop>[2] = {
    hipHeight: 1,
    shoulderHeight: 1.25,
    upperArm: 0.5,
    forearm: 0.25,
  };
  admitWallTop(2.55, 0, measure, 0.55, "lip");
  admitWallTop(4.55, 2, measure, 0.55, "lip");
  let refusal: AutoMovieMotionHumanRefusal | undefined;
  try {
    admitWallTop(4.6, 2, measure, 0.55, "lip");
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    refusal = error;
  }
  const range = refusal?.feasible;
  TestValidator.predicate(
    "report the geometric limit relative to the stage floor",
    refusal?.axis === "top" &&
      refusal.reason.includes("0.050 m") &&
      range?.kind === "range" &&
      range.maximum !== null &&
      nclose(range.maximum, 2.55, ROUNDING),
  );
}
