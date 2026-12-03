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

/** Read the whole placed profile's lowest Y without allocating a result array. */
export function prepareHumanColliderPlacementLowest(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
): (bones: IAutoMovieResolvedBones) => number {
  const demanded = segments.map((segment): IPreparedSegment => ({
    index: AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone],
    minimum: prepareSegmentMinimum(segment),
  }));
  return (bones): number => {
    let lowest: number = Infinity;
    for (const { index, minimum } of demanded) {
      const posed: IAutoMovieResolvedBone | undefined = bones[index];
      if (posed !== undefined) lowest = Math.min(lowest, minimum(posed));
    }
    return lowest;
  };
}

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
      index,
      groups: groups ?? [0],
      minimum: prepareSegmentMinimum(segment),
    });
  }
  return (bones: IAutoMovieResolvedBones): number[] => {
    const result: number[] = new Array<number>(count).fill(Infinity);
    for (const { index, groups, minimum } of demanded) {
      const posed: IAutoMovieResolvedBone | undefined = bones[index];
      if (posed === undefined) continue;
      const lowest: number = minimum(posed);
      for (const group of groups)
        result[group] = Math.min(result[group]!, lowest);
    }
    return result;
  };
}

/** Bind the scalar shape bounds of one segment in their original order. */
function prepareSegmentMinimum(
  segment: IAutoMovieMotionHumanColliders.ISegment,
): IPreparedSegment["minimum"] {
  const lows = segment.shapes.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowestFromParent(shape),
  );
  const first = lows[0];
  if (first === undefined) return () => Infinity;
  return (posed): number => {
    const origin: IAutoMovieVector3 = posed.worldPosition;
    const offset: number = AutoMovieEngineQuaternion.rotateVectorY(
      posed.worldRotation,
      segment.offset,
    );
    const position: number = origin.y + offset;
    const rotation: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEngineQuaternion.multiply(posed.worldRotation, segment.rotation);
    let lowest: number = first(position, rotation);
    for (let i = 1; i < lows.length; ++i)
      lowest = Math.min(lowest, lows[i]!(position, rotation));
    return lowest;
  };
}

interface IPreparedSegment {
  index: number;
  minimum(bone: IAutoMovieResolvedBone): number;
}

/*
 * A demanded segment, its bone's place in the posed list and its groups.
 */
interface IDemanded extends IPreparedSegment {
  groups: readonly number[];
}
