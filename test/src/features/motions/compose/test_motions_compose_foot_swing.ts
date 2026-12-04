import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanFootSwing } from "../../../../../packages/motions/src/internal/foot-support/prepareHumanFootSwing";
import { prepareHumanFootLowest } from "../../../../../packages/motions/src/internal/foot-support/prepareHumanFootLowest";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Pins the minimum-jerk placement and sole clearance of a stepping foot.
 *
 * Scenarios:
 *
 * 1. The swing starts and ends on the prescribed ankle placements.
 * 2. A level swing places the ankle halfway forward and one clearance up.
 * 3. A turning foot clears the interpolated endpoint sole heights by the
 *    authored half sine, and ends at the tipped placement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the placement endpoints, level midpoint and clearance bound for a tipped landing.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares each swing once for the stored left sole and reads the endpoints, midpoint and clearance along it.
 * @evidence contracts/development/testing.md#independent-expectations The center of minimum-jerk travel is half the travel. The tipped case uses the closed-form share and sine lift as a lower bound on the sole height.
 */
export async function test_motions_compose_foot_swing(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const from: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.1, y: 0.08, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const to: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 0.1, y: 0.08, z: 0.4 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const flat: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanFootSwing(body, "left", from, to, CLEARANCE);
  TestValidator.predicate(
    "on its placements at the ends",
    vclose(flat(0).ankle, from.ankle, ROUNDING) &&
      vclose(flat(1).ankle, to.ankle, ROUNDING),
  );
  TestValidator.predicate(
    "midway and the clearance up",
    vclose(flat(0.5).ankle, { x: 0.1, y: 0.08 + CLEARANCE, z: 0.2 }, ROUNDING),
  );

  const tipped: IAutoMovieMotionHumanFoot.IPlacement = {
    ...to,
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      -30,
    ),
  };
  const turn: (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanFootSwing(body, "left", from, tipped, CLEARANCE);
  const lowest: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number =
    prepareHumanFootLowest(body, "left");
  const low0: number = lowest(from);
  const low1: number = lowest(tipped);
  for (let tenth: number = 0; tenth <= 10; ++tenth) {
    const ratio: number = tenth / 10;
    const traveled: number = ratio ** 3 * (10 - 15 * ratio + 6 * ratio ** 2);
    const height: number = low0 + (low1 - low0) * traveled;
    TestValidator.predicate(
      `sole clearance at tenth ${tenth}`,
      lowest(turn(ratio)) >= height + CLEARANCE * Math.sin(Math.PI * ratio) - ROUNDING,
    );
  }
  const landed: IAutoMovieMotionHumanFoot.IPlacement = turn(1);
  TestValidator.predicate(
    "the pitched landing keeps its ankle and rotation",
    vclose(landed.ankle, tipped.ankle, ROUNDING) &&
      qclose(landed.rotation, tipped.rotation, ROUNDING) &&
      nclose(lowest(landed), low1, ROUNDING),
  );
}
const ROUNDING: number = 1e-9;

const CLEARANCE: number = 0.05;
