import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS } from "./DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS";
import { HUMANOID_DIGIT_BONES } from "./HUMANOID_DIGIT_BONES";
import type { IFilteredPolygonTrackBones } from "./IFilteredPolygonTrackBones";
import type { IPolygonTrackDetailThresholds } from "./IPolygonTrackDetailThresholds";
import type { PolygonTrackDetailLevel } from "./PolygonTrackDetailLevel";

/**
 * Filter a bone list to the bones evaluated and drawn for `level` and report
 * the effective rate divisor.
 */
export function filterPolygonTrackBones<Bone extends string>(
  bones: readonly Bone[],
  level: PolygonTrackDetailLevel,
  thresholds: IPolygonTrackDetailThresholds = DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS,
): IFilteredPolygonTrackBones<Bone> {
  if (level === "full") return { bones: [...bones], rateDivisor: 1 };
  const kept: Bone[] = bones.filter(
    (bone: Bone): boolean =>
      !HUMANOID_DIGIT_BONES.has(bone as AutoMovieHumanoidBone),
  );
  return {
    bones: kept,
    rateDivisor: level === "distant" ? thresholds.distantRateDivisor : 1,
  };
}
