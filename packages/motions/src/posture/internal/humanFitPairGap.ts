import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone } from "@automovie/interface";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";
import { AutoMovieEngineMath } from "@automovie/engine";

/*
 * A pair's gap at a posture.
 * Parameter bones: The posed bones.
 * Parameter pair: The pair.
 * Returns: The gap and the closest points.
 */
export function humanFitPairGap(
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  pair: IHumanFitPairsPair,
): IHumanFitPairsGap {
  const w: ReturnType<
    typeof AutoMovieEngineMath.closestPointsBetweenSegments
  > = AutoMovieEngineMath.closestPointsBetweenSegments(
    bones.get(pair.a.bone)!.worldPosition,
    bones.get(pair.a.end)!.worldPosition,
    bones.get(pair.b.bone)!.worldPosition,
    bones.get(pair.b.end)!.worldPosition,
  );
  return {
    distance: w.distance - pair.a.radius - pair.b.radius,
    a: w.pointA,
    b: w.pointB,
  };
}
