import type { IAutoMovieInspectionCamera } from "@automovie/interface";

/**
 * Calculate an equality key for a recorded raster and camera projection. The
 * key includes the pixel dimensions, both applied matrices and the layer
 * mask. Use it to compare exact camera state across stored and current
 * views.
 *
 * @param identity A camera record's `projectionIdentity`, absent for an older
 *   record.
 * @returns The canonical key, or null when the record has no identity.
 */
export function createInspectionProjectionKey(
  identity: IAutoMovieInspectionCamera.IProjectionIdentity | undefined,
): string | null {
  if (identity === undefined) return null;
  const { width, height, worldToView, viewToClip, layers } = identity;
  return JSON.stringify([width, height, worldToView, viewToClip, layers]);
}
