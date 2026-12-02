import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanColliderPlacementMinimaSelection } from "./IHumanColliderPlacementMinimaSelection";

/*
 * Place the demanded segments and reduce their scalar bounds.
 * Parameter segments: The neutral segments, in their order.
 * Parameter selection: The groups the minima are of; the whole list when absent.
 * Returns: The reader of each group's minimum from posed bones.
 */
export function prepareHumanColliderPlacementMinima(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
  selection?: IHumanColliderPlacementMinimaSelection,
): (bones: IAutoMovieResolvedBones) => number[] {
  const count: number = selection?.count ?? 1;
  const demanded: IDemanded[] = [];
  for (const segment of segments) {
    const index: number =
      AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone];
    const groups: readonly number[] | undefined = selection?.membership[index];
    if (selection !== undefined && groups === undefined) continue;
    demanded.push({
      segment,
      index,
      groups: groups ?? [0],
      lows: segment.shapes.map((shape) =>
        AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowestFromParent(shape),
      ),
    });
  }
  return (bones: IAutoMovieResolvedBones): number[] => {
    const result: number[] = new Array<number>(count).fill(Infinity);
    for (const { segment, index, groups, lows } of demanded) {
      const posed: IAutoMovieResolvedBone | undefined = bones[index];
      if (posed === undefined) continue;
      const origin: IAutoMovieVector3 = posed.worldPosition;
      const offset: number = AutoMovieEngineQuaternion.rotateVectorY(
        posed.worldRotation,
        segment.offset,
      );
      const position: number = origin.y + offset;
      const rotation: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          posed.worldRotation,
          segment.rotation,
        );
      for (const read of lows) {
        const low: number = read(position, rotation);
        for (const group of groups)
          result[group] = Math.min(result[group]!, low);
      }
    }
    return result;
  };
}

/*
 * A demanded segment, its bone's place in the posed list and its groups.
 */
interface IDemanded {
  segment: IAutoMovieMotionHumanColliders.ISegment;
  index: number;
  groups: readonly number[];
  lows: readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowestFromParent
  >[];
}
