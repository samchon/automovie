import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanPrecisionSportVolleyballSpike } from "../../../../../packages/motions/src/internal/precision-strokes/HumanPrecisionSport";
import { feedPrecisionStroke, addressPrecisionStroke } from "../../../../../packages/motions/src/internal/precision-strokes/PrecisionStrokeForms";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * A precision stroke's feed is its address read the other way: the ball's
 * centre at impact that a striker standing at a stance plays, so a scene aims a
 * feed or a toss at the stroke instead of searching for a reachable ball.
 *
 * Scenarios:
 *
 * 1. For a bare-hand volleyball spike from a stance at (1, 0, 2) facing +Z, shot
 *    toward (1, 0, 12), the feed's ball lies at the asked 2.0 m height, and the
 *    address of that ball is the stance, within a millimetre.
 * 2. Moving the stance and the shot by (-3, 0, 1.5) moves the feed's ball by the
 *    same, within a millimetre.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the row, the stance, the shot and the round trip through the address.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the stroke family's feed and address on a registered row with a stored body.
 * @evidence contracts/development/testing.md#independent-expectations The address is the stroke's own stance placement, so a feed is right exactly when the address of its ball returns the stance; translation equivariance follows from the level floor.
 */
export async function test_motions_lexicon_precision_stroke_feed(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The rows register as they are built.
  TestValidator.predicate(
    "the spike row is registered",
    humanPrecisionSportVolleyballSpike.name === "volleyballSpike",
  );
  const stance: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };
  const toward: IAutoMovieVector3 = { x: 1, y: 0, z: 12 };
  const common = {
    body,
    row: "volleyballSpike",
    side: "right",
    yaw: 0,
    radius: 0.105,
  } as const;

  // 1. The round trip through the address.
  const ball: IAutoMovieVector3 = feedPrecisionStroke({
    ...common,
    at: stance,
    height: 2.0,
    toward,
  });
  const addressed: IAutoMovieVector3 = addressPrecisionStroke({
    ...common,
    ball,
    toward,
  });
  TestValidator.predicate(
    "the feed's ball is addressed from the stance at its height",
    nclose(ball.y, 2.0, 1e-12) &&
      Math.hypot(addressed.x - stance.x, addressed.z - stance.z) <= 1e-3,
  );

  // 2. Translation equivariance.
  const moved: IAutoMovieVector3 = feedPrecisionStroke({
    ...common,
    at: { x: stance.x - 3, y: 0, z: stance.z + 1.5 },
    height: 2.0,
    toward: { x: toward.x - 3, y: 0, z: toward.z + 1.5 },
  });
  TestValidator.predicate(
    "the feed moves with the stance and the shot",
    nclose(moved.x, ball.x - 3, 1e-3) && nclose(moved.z, ball.z + 1.5, 1e-3),
  );
}
