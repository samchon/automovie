import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { stageBladeFootworkSchedule } from "../../../../../packages/motions/src/lexicon/internal/stageBladeFootworkSchedule";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/** A planted foot at an ankle, unturned. */
function foot(
  x: number,
  z: number,
): IAutoMovieMotionHumanEntryState["feet"]["left"] {
  return {
    ankle: { x, y: 0.08, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    planted: true,
    velocity: { x: 0, y: 0, z: 0 },
    acceleration: { x: 0, y: 0, z: 0 },
    spin: { x: 0, y: 0, z: 0 },
  };
}

/**
 * The `stageBladeFootwork` law's schedule (`stageBladeFootworkSchedule`): a
 * style's profile shifts the stance by its share of stature over its seconds at
 * the reference hip height (0.93 m), the lead foot first going forward, the
 * rear going back, each foot planted outside its travel window.
 *
 * A 1.75 m performer with a 0.93 m hip height, the left foot 0.3 m ahead.
 *
 * Scenarios:
 *
 * 1. A fencing advance shifts 0.14 · 1.75 m along +Z in 0.55 s, the left foot
 *    travelling first, lifting at 6 % and settling at 40 %, the right from 49 %
 *    to 82 %.
 * 2. A retreat moves the right foot first.
 * 3. A shift past 0.23 of the stature is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the rig's forward and backward stage-step ordering and support windows from a fixed authored profile.
 * @evidence contracts/development/testing.md#behavioral-verification Schedules an advance and a retreat for the same posed performer, then submits an over-limit shift.
 * @evidence contracts/development/testing.md#independent-expectations The 1.75 m fixture multiplies by the 0.14 profile to produce displacement. The stated foot windows and reversed leading order distinguish the two directions.
 */
export function test_motions_lexicon_stage_blade_footwork(): void {
  const feet: Pick<IAutoMovieMotionHumanEntryState["feet"], "left" | "right"> =
    {
      left: foot(0.1, 0.3),
      right: foot(-0.1, 0),
    };
  const measure: Pick<IAutoMovieBodyMeasure, "stature" | "hipHeight"> = {
    stature: 1.75,
    hipHeight: 0.93,
  };
  const advance: stageBladeFootworkSchedule.ISchedule =
    stageBladeFootworkSchedule(
      { style: "fencing", direction: "forward" },
      measure,
      0,
      feet,
    );
  TestValidator.predicate(
    "the fencing advance",
    nclose(advance.duration, 0.55, 1e-12) &&
      vclose(advance.travel, { x: 0, y: 0, z: 0.14 * 1.75 }, 1e-12) &&
      advance.first === "left" &&
      nclose(advance.clock.at("firstLift"), 0.06 * 0.55, 1e-12) &&
      nclose(advance.clock.at("followSettle"), 0.82 * 0.55, 1e-12) &&
      advance.contacts[0]!.part === "leftFoot" &&
      nclose(advance.contacts[0]!.to, 0.06, 1e-12),
  );
  TestValidator.predicate(
    "the retreat, and too far",
    stageBladeFootworkSchedule(
      { style: "fencing", direction: "back" },
      measure,
      0,
      feet,
    ).first === "right" &&
      throwsError(() =>
        stageBladeFootworkSchedule(
          { style: "fencing", direction: "forward", distance: 0.5 },
          measure,
          0,
          feet,
        ),
      ),
  );
}
