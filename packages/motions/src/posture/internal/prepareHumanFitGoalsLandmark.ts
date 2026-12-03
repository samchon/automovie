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
export function prepareHumanFitGoalsLandmark(
  points: IAutoMovieMotionHumanFitGoals.Landmark,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  if (points.length === 0)
    return (): IAutoMovieVector3 => {
      throw new Error("A landmark needs at least one point");
    };
  const parts: IPart[] = points.map(
    (point): IPart => ({
      index: AutoMovieEngineBoneIndex[point.bone],
      bone: point.bone,
      point: point.point,
    }),
  );
  const share: number = 1 / points.length;
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const part of parts) {
      const bone: IAutoMovieResolvedBone | undefined = bones[part.index];
      if (bone === undefined)
        throw new Error(`A landmark's bone ${part.bone} is absent`);
      const placed: IAutoMovieVector3 =
        part.point === undefined
          ? bone.worldPosition
          : AutoMovieEngineVector3.add(
              bone.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(
                bone.worldRotation,
                part.point,
              ),
            );
      sum.x = sum.x + placed.x;
      sum.y = sum.y + placed.y;
      sum.z = sum.z + placed.z;
    }
    return AutoMovieEngineVector3.scale(sum, share);
  };
}

/*
 * One point of the landmark, with its bone's place in the posed list.
 */
interface IPart {
  index: number;
  bone: string;
  point: IAutoMovieVector3 | undefined;
}
