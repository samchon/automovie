import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareDirectPostureBones } from "../../body-kinematics/prepareDirectPostureBones";

/**
 * Measure how far the displayed hand's contact lies from its goal's.
 *
 * The goal is in world terms. A goal that leaves the hand a turn about its
 * contact still fixes the contact point, so only the point is compared.
 *
 * @param body The performer's body.
 * @param side The hand's side.
 * @returns The distance in metres at a displayed posture and its goal.
 * @see MoveIt 2 5399d2990c,
 *   `moveit_core/robot_state/src/cartesian_interpolator.cpp`,
 *   `validateAndImproveInterval`: the linear distance between the link pose of
 *   the interpolated joints and the pose the path asks for.
 */
export function prepareKeptSiteMiss(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  displayed: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
) => number {
  const hand: "leftHand" | "rightHand" = `${side}Hand`;
  const bones: ReturnType<typeof prepareDirectPostureBones> =
    prepareDirectPostureBones(body, [hand]);
  return (
    displayed: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ): number => {
    const contact: IAutoMovieVector3 = goal.contact ?? { x: 0, y: 0, z: 0 };
    const shown: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(
      AutoMovieCoreRigidTransform.bone(
        bones(displayed)[AutoMovieCoreBoneIndex[hand]]!,
      ),
    )(contact);
    const asked: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      goal.point,
      AutoMovieCoreQuaternion.rotateVector(
        goal.rotation ?? AutoMovieCoreQuaternion.identity(),
        contact,
      ),
    );
    return AutoMovieCoreVector3.distance(shown, asked);
  };
}
