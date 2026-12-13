import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { IRideRestingHandsRest } from "./IRideRestingHandsRest";

/**
 * Prepare a resting hand's arm goal on a posture: its wrist, its turn and its
 * elbow carried by the posture's root and heading.
 * Parameter rest: The hand's wrist and elbow in the seated root frame.
 * Returns: The reader of the arm's goal, world metres, from the ride's
 * posture at the second, articulated.
 */
export function prepareRideRestingHandsPlace(
  rest: IRideRestingHandsRest,
  keepTurn: boolean = true,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
    const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
    return {
      point: AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(heading, rest.offset),
      ),
      ...(keepTurn
        ? { rotation: AutoMovieEngineQuaternion.multiply(heading, rest.turn) }
        : {}),
      bend: AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(heading, rest.elbow),
      ),
    };
  };
}
