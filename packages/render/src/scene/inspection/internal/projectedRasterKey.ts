import type { IAutoMovieInspectionCamera } from "@automovie/interface";

/*
 * A canonical exact-projection key for stored and current cameras. The
 * fields are written in a fixed order so two records with equal raster,
 * matrices and layers produce one string.
 */
export function projectedRasterKey(
  identity: IAutoMovieInspectionCamera.IProjectionIdentity | undefined,
): string | null {
  if (identity === undefined) return null;
  const { width, height, worldToView, viewToClip, layers } = identity;
  return JSON.stringify([width, height, worldToView, viewToClip, layers]);
}
