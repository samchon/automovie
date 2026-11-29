import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanReachStance } from "../../../../../packages/motions/src/handling/internal/humanReachStance";
import { pickUpPosture } from "../../../../../packages/motions/src/handling/internal/pickUpPosture";
import { pickUpPostureShoulder } from "../../../../../packages/motions/src/handling/internal/pickUpPostureShoulder";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The whole-body reach a put down and a carrier draw share
 * (`humanReachStance`): a standing body whose arm reaches every stop keeps its
 * entry, and one whose arm falls short of a stop takes a stance from which it
 * reaches. Guards the put down and the draw that refused a stop a stoop, a turn
 * or a step would reach ("bend or step closer first").
 *
 * Scenarios, a standing average man's right hand:
 *
 * 1. A stop half the arm ahead of the right shoulder: no stance.
 * 2. A stop 0.1 m beyond the arm, low and ahead of the right shoulder: a stance
 *    from whose posture the arm reaches it, the entry's arm not.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared stance's two outcomes and the refusals it replaced.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the stance on a stored body's standing context with stops placed from its own shoulder.
 * @evidence contracts/development/testing.md#independent-expectations The stops lie at stated distances from the shoulder along the arm's length; reach is read by the same straight-arm bound the laws refuse by.
 */
export async function test_motions_handling_human_reach_stance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {});
  const shoulder: IAutoMovieVector3 = pickUpPostureShoulder(
    context,
    "right",
    context.entry.posture,
  );
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  function reaches(
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
  ): boolean {
    return pickUpPosture.reaches(
      context,
      "right",
      posture,
    )({ point, rotation });
  }

  const near: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - arm / 2,
    z: shoulder.z + 0.1,
  };
  TestValidator.equals(
    "a stop the arm reaches keeps the entry",
    humanReachStance(context, "right", rotation, [near]),
    null,
  );

  // Down and ahead along a 45 degree line, 0.1 m past the arm.
  const out: number = (arm + 0.1) / Math.SQRT2;
  const far: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - out,
    z: shoulder.z + out,
  };
  const stance: pickUpPosture.IStance | null = humanReachStance(
    context,
    "right",
    rotation,
    [far],
  );
  TestValidator.predicate(
    "a stop beyond the arm is reached from the stance",
    !reaches(context.entry.posture, far) &&
      stance !== null &&
      reaches(stance.posture, far),
  );
}
