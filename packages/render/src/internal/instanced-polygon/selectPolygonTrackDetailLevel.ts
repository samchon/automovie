import { DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS } from "./DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS";
import type { IPolygonTrackDetailThresholds } from "./IPolygonTrackDetailThresholds";
import type { PolygonTrackDetailLevel } from "./PolygonTrackDetailLevel";

/**
 * Choose an individually performed actor's detail level from its projected
 * pixel height at shot preparation.
 *
 * Follows Unreal Skeletal Mesh LOD bone reduction and Update Rate
 * Optimization: the detail level is fixed once at shot preparation rather than
 * popping per frame.
 */
export function selectPolygonTrackDetailLevel(
  projectedPixels: number,
  thresholds: IPolygonTrackDetailThresholds = DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS,
): PolygonTrackDetailLevel {
  if (projectedPixels >= thresholds.fullPixels) return "full";
  if (projectedPixels >= thresholds.bodyPixels) return "body";
  return "distant";
}
