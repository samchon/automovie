import type { IPolygonTrackDetailThresholds } from "./IPolygonTrackDetailThresholds";

/** Default projected-height thresholds for instanced polygon detail levels. */
export const DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS: IPolygonTrackDetailThresholds = {
  fullPixels: 120,
  bodyPixels: 36,
  distantRateDivisor: 2,
};
