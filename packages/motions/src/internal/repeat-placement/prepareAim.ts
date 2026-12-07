import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AIM_ROUNDS } from "./AIM_ROUNDS";
import type { ILocal } from "./ILocal";
import { prepareCarried } from "./prepareCarried";
import { turned } from "./turned";

/**
 * A limb goal turned about its end joint so an axis of the effector points
 * from the effector at a target. The effector moves as the hand turns, so the
 * turn is refined from where it lands, a contraction that settles to a
 * nanometre in a few rounds for a target farther than the hand is long.
 */
export function prepareAim(
  point: ILocal,
  axis: IAutoMovieVector3,
): (
  goal: IAutoMovieHumanLimbGoal,
  target: IAutoMovieVector3,
) => IAutoMovieHumanLimbGoal {
  const carried: (goal: IAutoMovieHumanLimbGoal) => IAutoMovieRigidTransform =
    prepareCarried(point);
  return (
    goal: IAutoMovieHumanLimbGoal,
    target: IAutoMovieVector3,
  ): IAutoMovieHumanLimbGoal => {
    let aimed: IAutoMovieHumanLimbGoal = goal;
    for (let round: number = 0; round < AIM_ROUNDS; ++round) {
      const placed: IAutoMovieRigidTransform = carried(aimed);
      const now: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        axis,
      );
      const want: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(target, placed.position),
      );
      const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(now, want);
      const sine: number = AutoMovieEngineVector3.length(cross);
      const cosine: number = AutoMovieEngineVector3.dot(now, want);
      const angle: number = (Math.atan2(sine, cosine) * 180) / Math.PI;
      if (sine < 1e-12) break;
      aimed = turned(
        aimed,
        aimed.point,
        AutoMovieEngineQuaternion.prepareAxisAngle(
          AutoMovieEngineVector3.scale(cross, 1 / sine),
        )(angle),
      );
    }
    return aimed;
  };
}
