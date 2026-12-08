import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMountOffFootMotion } from "./IHumanMountOffFootMotion";
import type { IHumanMountOffFootTarget } from "./IHumanMountOffFootTarget";
import type { IHumanMountOffSupportsFrame } from "./IHumanMountOffSupportsFrame";

/**
 * Follow the held ankle's full rotation with its knee and leave the ball
 * socket and the measured swivel branch in their owning ankle coordinates.
 */
export function prepareHumanMountOffSupportsFoot(goal: IHumanMountOffFootTarget, held: IHumanMountOffSupportsFrame): IHumanMountOffFootMotion {
  const bend: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(goal.rotation),
    AutoMovieEngineVector3.subtract(goal.bend, goal.point),
  );
  function place(ankle: IAutoMovieRigidTransform): IHumanMountOffFootTarget {
    return {
      ...goal,
      point: ankle.position,
      rotation: ankle.rotation,
      bend: AutoMovieEngineVector3.add(
        ankle.position,
        AutoMovieEngineQuaternion.rotateVector(ankle.rotation, bend),
      ),
    };
  }
  const first: IAutoMovieRigidTransform = held.at(0);
  const end: IHumanMountOffFootTarget = held.end === first
    ? goal
    : place(held.end);
  return {
    end,
    velocity: held.velocity,
    spin: held.spin,
    at: (t: number): IHumanMountOffFootTarget => {
      if (t <= 0) return goal;
      const ankle: IAutoMovieRigidTransform = held.at(t);
      return ankle === held.end ? end : place(ankle);
    },
  };
}
