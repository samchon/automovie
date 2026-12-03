import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  IPreparedHumanColliderSegmentMinimum as IPreparedSegment,
} from "./IPreparedHumanColliderSegmentMinimum";
import {
  prepareHumanColliderSegmentMinimum as prepareSegmentMinimum,
} from "./prepareHumanColliderSegmentMinimum";

/** Read the whole placed profile's lowest Y without allocating a result array. */
export function prepareHumanColliderPlacementLowest(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
): (bones: IAutoMovieResolvedBones) => number {
  const demanded = segments.map(
    (segment): IPreparedSegment => ({
      index: AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone],
      minimum: prepareSegmentMinimum(segment),
    }),
  );
  return (bones): number => {
    let lowest: number = Infinity;
    for (const { index, minimum } of demanded) {
      const posed: IAutoMovieResolvedBone | undefined = bones[index];
      if (posed !== undefined) lowest = Math.min(lowest, minimum(posed));
    }
    return lowest;
  };
}
