import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHumanoidJointAxes,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematics,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmObstacles } from "../arm-clearance/HumanArmClearance";
import { readHumanArmObstacleBones } from "../arm-clearance/obstacles/readHumanArmObstacleBones";
import { prepareHumanArmOvershoot } from "../arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";

/**
 * Refine a hand's point contact with its wrist free to turn. An optional
 * anchor carries the world contact just measured on this same goal. Only a
 * correction that passes clearance and seed recovery supplies a new wrist.
 */
export function prepareFitHumanLimbKeyContact(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  fitted: IAutoMovieSeededChainFit,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  pointTolerance?: number,
  anchor?: IAutoMovieVector3,
  capture?: (frame: IAutoMovieRigidTransform) => void,
) => IAutoMovieSeededChainFit {
  const limb: AutoMovieHumanLimb = `${side}Arm`;
  const chain: IAutoMoviePlantChain = body.chains[limb]!.chain;
  const bones: AutoMovieHumanoidBone[] = [
    chain.upper,
    chain.lower,
    chain.effector,
  ];
  const joints: ReadonlySet<AutoMovieHumanoidBone> = new Set(bones);
  const readSeed: ReturnType<typeof prepareReadHumanLimbSeed> =
    prepareReadHumanLimbSeed(body, limb);
  const elbow: number = AutoMovieCoreBoneIndex[chain.lower];
  const wrist: number = AutoMovieCoreBoneIndex[chain.effector];
  const room: ReturnType<typeof prepareHumanArmOvershoot> = prepareHumanArmOvershoot(
    body,
    side,
  );
  interface IPlacement {
    read: ReturnType<typeof preparePoseBones>;
    obstacles: ReturnType<typeof prepareHumanArmObstacles>;
  }
  const placements: Map<readonly AutoMovieHumanoidBone[], IPlacement> = new Map();
  interface ISocket {
    point: IAutoMovieVector3;
    tolerance: number | undefined;
    fit: ReturnType<typeof AutoMovieCoreKinematics.prepareFitDigitToTarget>;
  }
  // Bind the anatomy and material point only. The core reader takes a new
  // pose and target for each descent and owns scratch during that call.
  let available: ISocket | undefined;
  function prepareSocket(
    point: IAutoMovieVector3,
    pointTolerance?: number,
  ): ISocket {
    const local: IAutoMovieVector3 = { x: point.x, y: point.y, z: point.z };
    return {
      point: local,
      tolerance: pointTolerance,
      fit: AutoMovieCoreKinematics.prepareFitDigitToTarget({
        skeleton: body.skeleton,
        rig: body.poseResolution,
        bones,
        ...(pointTolerance === undefined ? {} : { pointTolerance }),
        effector: {
          bone: chain.effector,
          point: local,
          normal: { x: 0, y: -1, z: 0 },
        },
        jointAxes: AutoMovieCoreHumanoidJointAxes,
        restFrames: AutoMovieCoreHumanoidRestFrame,
      }),
    };
  }
  return (
    fitted: IAutoMovieSeededChainFit,
    goal: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
    pointTolerance?: number,
    anchor?: IAutoMovieVector3,
    capture?: (frame: IAutoMovieRigidTransform) => void,
  ): IAutoMovieSeededChainFit => {
    if (goal.contact === undefined || goal.rotation === undefined)
      return fitted;
    const point: IAutoMovieVector3 = goal.contact;
    const target: IAutoMovieVector3 = anchor ?? AutoMovieCoreRigidTransform.preparePoint({
      position: goal.point,
      rotation: goal.rotation,
    })(point);
    const socket: ISocket = available !== undefined &&
      Object.is(available.point.x, point.x) &&
      Object.is(available.point.y, point.y) &&
      Object.is(available.point.z, point.z) &&
      Object.is(available.tolerance, pointTolerance)
      ? available : prepareSocket(point, pointTolerance);
    // The hinged wrist fit can lose the contact if the preferred hand turn
    // has no reachable wrist. Prioritize the actual hand point over its turn.
    available = undefined;
    const closed: IAutoMovieFitDigitToTarget.IResult = socket.fit(
      fitted.pose,
      target,
    );
    available = socket;
    if (
      closed.residual >
      (pointTolerance ??
      AutoMovieCoreFilmTolerance.REFINEMENT)
    )
      return fitted;
    const candidate: IAutoMoviePose = {
      ...fitted.pose,
      joints: [
        ...fitted.pose.joints.filter(({ bone }: IAutoMovieJointPose): boolean => !joints.has(bone)),
        ...closed.joints,
      ],
    };
    // The four obstacle subsets are canonical. The elbow and wrist also
    // need displayed frames even when this arm is absent from the subset.
    const names: readonly AutoMovieHumanoidBone[] = readHumanArmObstacleBones(
      placed,
    );
    let placement: IPlacement | undefined = placements.get(names);
    if (placement === undefined) {
      placement = {
        read: preparePoseBones(body, [...new Set([...names, chain.lower, chain.effector])]),
        obstacles: prepareHumanArmObstacles(body, placed),
      };
      placements.set(names, placement);
    }
    const shown: IAutoMovieResolvedBones = placement.read(candidate);
    const blockage: number = room(placement.obstacles(shown), undefined, goal.bend)(
      shown[elbow]!.worldPosition,
      shown[wrist]!.worldPosition,
    );
    if (blockage > 0) return fitted;
    const seed: IAutoMovieSwivelSeed | null = readSeed(candidate);
    if (seed === null) return fitted;
    capture?.(AutoMovieCoreRigidTransform.bone(shown[wrist]!));
    return { pose: candidate, seed };
  };
}
