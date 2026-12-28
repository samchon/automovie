import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { buildSurfaceTree } from "./buildSurfaceTree";

/**
 * Index the world-space triangles supplied by Geometry, including rim walls
 * and any underside. Keep the measured height error with the tree so each
 * distance includes the same uncertainty as the static surface query.
 *
 * @returns The covered portion even for a partial rule, or null for no face.
 */
export function buildGroundTree(
  ground: IAutoMovieEnvironmentGroundGeometry,
  tell?: (finding: IAutoMovieGeometryError) => void,
): { readonly tree: Float64Array; readonly isWhole: boolean } | null {
  let valid = true;
  const drawn = AutoMovieGeometryPhysics.listGroundCorners(ground, (finding) => {
    valid = false;
    tell?.(finding);
  });
  if (drawn === null) return null;
  const tree = buildSurfaceTree(drawn.corners);
  tree[5] = drawn.spread;
  return { tree, isWhole: valid && drawn.isWhole };
}
