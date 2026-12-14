import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareAuthoredHumanTrunkPose } from "../trunk-pose/prepareAuthoredHumanTrunkPose";

/** Evaluate one surface point on the prepared trunk posture. */
export function prepareHumanTrunkTargetPoint(
  context: IAutoMovieMotionHumanActionContext,
  name: AutoMovieHumanoidRegion,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const region: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions[name];
  const requested: readonly AutoMovieHumanoidBone[] = [region.bone];
  const index: number = AutoMovieCoreBoneIndex[region.bone];
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const bone: IAutoMovieResolvedBone = posed(
      authored(posture, posture.joints),
    )[index]!;
    return AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, region.point),
    );
  };
}
