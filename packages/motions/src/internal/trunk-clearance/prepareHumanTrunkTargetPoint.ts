import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { prepareAuthoredHumanTrunkPose } from "../../posture/internal/prepareAuthoredHumanTrunkPose";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/** Evaluate one surface point on the prepared trunk posture. */
export function prepareHumanTrunkTargetPoint(
  context: IAutoMovieMotionHumanActionContext,
  name: AutoMovieHumanoidRegion,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const region: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions[name];
  const requested: readonly AutoMovieHumanoidBone[] = [region.bone];
  const index: number = AutoMovieEngineBoneIndex[region.bone];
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
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, region.point),
    );
  };
}
