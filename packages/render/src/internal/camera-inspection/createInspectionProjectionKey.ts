import type { IAutoMovieInspectionCamera } from "@automovie/interface";

/**
 * Key dimensions, camera matrices and layers.
 *
 * Return null without a projection identity.
 */
export function createInspectionProjectionKey(
  identity: IAutoMovieInspectionCamera.IProjectionIdentity | undefined,
): string | null {
  if (identity === undefined) return null;
  const { width, height, worldToView, viewToClip, layers } = identity;
  return JSON.stringify([width, height, worldToView, viewToClip, layers]);
}
