import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CONTACT_SECOND as HUMAN_PROP_OUTCOME_CONTACT_SECOND } from "../../prop-flight/human-prop-outcome/CONTACT_SECOND";

/**
 * The velocity of a point a moving frame carries, world metres per second:
 * the point fixed in the frame where it lies at a second, its central
 * difference over a contact's time resolution.
 */
export function preparePointVelocity(
  frame: (t: number) => IAutoMovieRigidTransform,
): (point: IAutoMovieVector3, t: number) => IAutoMovieVector3 {
  const h: number = HUMAN_PROP_OUTCOME_CONTACT_SECOND;
  return (point: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
    const now: IAutoMovieRigidTransform = frame(t);
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(now.rotation),
      AutoMovieEngineVector3.subtract(point, now.position),
    );
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineRigidTransform.preparePoint(frame(t + h))(local),
        AutoMovieEngineRigidTransform.preparePoint(frame(t - h))(local),
      ),
      1 / (2 * h),
    );
  };
}
