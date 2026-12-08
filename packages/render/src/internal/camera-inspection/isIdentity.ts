import type { IAutoMovieInspectionCamera } from "@automovie/interface";

import { isMatrix } from "./isMatrix";

/**
 * Whether a decoded value is exactly a projection identity: raster, two
 * matrices and layers.
 */
export function isIdentity(
  value: unknown,
): value is IAutoMovieInspectionCamera.IProjectionIdentity {
  if (value === null || typeof value !== "object") return false;
  const {
    width,
    height,
    worldToView,
    viewToClip,
    layers,
    ...extra
  }: Partial<
    Record<keyof IAutoMovieInspectionCamera.IProjectionIdentity, unknown>
  > = value;
  return (
    Object.keys(extra).length === 0 &&
    typeof width === "number" &&
    typeof height === "number" &&
    isMatrix(worldToView) &&
    isMatrix(viewToClip) &&
    typeof layers === "number"
  );
}
