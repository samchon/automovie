import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * World mean with the original ordered sums in one owned accumulator; no
 * borrowed bone or point vector is changed.
 */
export function humanFitGoalsLandmark(
  bones: IAutoMovieResolvedBones,
  points: IAutoMovieMotionHumanFitGoals.Landmark,
): IAutoMovieVector3 {
  if (points.length === 0)
    throw new Error("A landmark needs at least one point");
  const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const point of points) {
    const bone: IAutoMovieResolvedBone | undefined = bones[AutoMovieEngineBoneIndex[point.bone]];
    if (bone === undefined)
      throw new Error(`A landmark's bone ${point.bone} is absent`);
    const placed: IAutoMovieVector3 =
      point.point === undefined
        ? bone.worldPosition
        : AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              bone.worldRotation,
              point.point,
            ),
          );
    sum.x = sum.x + placed.x;
    sum.y = sum.y + placed.y;
    sum.z = sum.z + placed.z;
  }
  return AutoMovieEngineVector3.scale(sum, 1 / points.length);
}
