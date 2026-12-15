import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHumanoidJointAxes,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmObstacles } from "../arm-clearance/HumanArmClearance";
import { prepareHumanArmOvershoot } from "../arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";

/** Refine a hand's point contact with its wrist free to turn. */
export function prepareFitHumanLimbKeyContact(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  fitted: IAutoMovieSeededChainFit,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  pointTolerance?: number,
) => IAutoMovieSeededChainFit {
  const limb = `${side}Arm` as const;
  const chain = body.chains[limb]!.chain;
  const bones = [chain.upper, chain.lower, chain.effector];
  const readSeed: ReturnType<typeof prepareReadHumanLimbSeed> =
    prepareReadHumanLimbSeed(body, limb);
  const elbow: number = AutoMovieCoreBoneIndex[chain.lower];
  const wrist: number = AutoMovieCoreBoneIndex[chain.effector];
  const room = prepareHumanArmOvershoot(body, side);
  return (fitted, goal, placed, pointTolerance): IAutoMovieSeededChainFit => {
    if (goal.contact === undefined || goal.rotation === undefined) return fitted;
    const frame: IAutoMovieRigidTransform = {
      position: goal.point,
      rotation: goal.rotation,
    };
    const target: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(frame)(
      goal.contact,
    );
    const contact: ReturnType<typeof AutoMovieCoreKinematics.prepareFitDigitToTarget> =
      AutoMovieCoreKinematics.prepareFitDigitToTarget({
        skeleton: body.skeleton,
        topology: body.topology,
        rig: body.poseResolution,
        bones,
        ...(pointTolerance === undefined ? {} : { pointTolerance }),
        effector: {
          bone: chain.effector,
          point: goal.contact,
          normal: { x: 0, y: -1, z: 0 },
        },
        jointAxes: AutoMovieCoreHumanoidJointAxes,
        restFrames: AutoMovieCoreHumanoidRestFrame,
      });
    // The hinged wrist fit can lose the contact if the preferred hand turn
    // has no reachable wrist. Prioritize the actual hand point over its turn.
    const closed: IAutoMovieFitDigitToTarget.IResult = contact(
      fitted.pose,
      target,
    );
    if (closed.residual > (pointTolerance ?? AutoMovieCoreFilmTolerance.REFINEMENT)) return fitted;
    const joints = new Set(bones);
    const candidate: IAutoMoviePose = {
      ...fitted.pose,
      joints: [
        ...fitted.pose.joints.filter(({ bone }) => !joints.has(bone)),
        ...closed.joints,
      ],
    };
    const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      candidate,
    );
    const obstacles: ReturnType<typeof prepareHumanArmObstacles> =
      prepareHumanArmObstacles(body, placed);
    const blockage: number = room(obstacles(shown), undefined, goal.bend)(
      shown[elbow]!.worldPosition,
      shown[wrist]!.worldPosition,
    );
    if (blockage > 0) return fitted;
    const seed: IAutoMovieSwivelSeed | null = readSeed(candidate);
    return seed === null ? fitted : { pose: candidate, seed };
  };
}
