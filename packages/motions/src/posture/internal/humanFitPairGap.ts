import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
} from "@automovie/engine";

/*
 * A pair's gap at a posture.
 * Parameter bones: The posed bones.
 * Parameter pair: The pair.
 * Returns: The gap and the closest points.
 */
export function humanFitPairGap(
  bones: IAutoMovieResolvedBones,
  pair: IHumanFitPairsPair,
): IHumanFitPairsGap {
  const w: IAutoMovieClosestSegmentPoints = AutoMovieEngineMath.closestPointsBetweenSegments(
    bones[AutoMovieEngineBoneIndex[pair.a.bone]]!.worldPosition,
    bones[AutoMovieEngineBoneIndex[pair.a.end]]!.worldPosition,
    bones[AutoMovieEngineBoneIndex[pair.b.bone]]!.worldPosition,
    bones[AutoMovieEngineBoneIndex[pair.b.end]]!.worldPosition,
  );
  return {
    distance: w.distance - pair.a.radius - pair.b.radius,
    a: w.pointA,
    b: w.pointB,
  };
}
