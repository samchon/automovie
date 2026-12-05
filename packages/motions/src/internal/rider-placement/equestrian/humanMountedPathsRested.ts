import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HUMAN_MOUNT_ON } from "../mount-transfers/HumanMount";

/**
 * The ball a foot pivots about between two keys: the foot planted on its ball
 * in both, the ball on the same place within the campaign's 5 mm contact
 * bound (`HumanMount.ON`), as a foot kept in its stirrup while the seat
 * turns; none otherwise.
 * Parameter from: The earlier key.
 * Parameter to: The later key.
 * Parameter side: The foot.
 * Returns: The ball, in the keys' frame, or none.
 */
export function humanMountedPathsRested(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 | undefined {
  function ball(
    goal: IAutoMovieHumanLimbGoal | undefined,
  ): IAutoMovieVector3 | undefined {
    return goal?.planted === true &&
      goal.contact !== undefined &&
      goal.rotation !== undefined &&
      goal.on === undefined
      ? AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
        )
      : undefined;
  }
  const a: IAutoMovieVector3 | undefined = ball(
    side === "left" ? from.limbs.leftLeg : from.limbs.rightLeg,
  );
  const b: IAutoMovieVector3 | undefined = ball(
    side === "left" ? to.limbs.leftLeg : to.limbs.rightLeg,
  );
  return a !== undefined &&
    b !== undefined &&
    AutoMovieEngineVector3.distance(a, b) <= HUMAN_MOUNT_ON
    ? b
    : undefined;
}
