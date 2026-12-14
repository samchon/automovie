import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
      point: AutoMovieCoreVector3.add(
        posture.root,
        AutoMovieCoreQuaternion.rotateVector(heading, rest.offset),
      ),
      ...(keepTurn
        ? { rotation: AutoMovieCoreQuaternion.multiply(heading, rest.turn) }
        : {}),
      bend: AutoMovieCoreVector3.add(
        posture.root,
        AutoMovieCoreQuaternion.rotateVector(heading, rest.elbow),
      ),
    };
  };
}
