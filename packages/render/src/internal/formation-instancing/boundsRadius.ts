import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFormationBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Radius of a slot-origin bounds box about its centroid: the farthest of the
 * eight corners, and never less than one centimetre so a single-slot chunk
 * still has a sphere to cull.
 */
export function boundsRadius(
  bounds: IAutoMovieFormationBounds,
  centroid: IAutoMovieVector3,
): number {
  return Math.max(
    0.01,
    ...[bounds.min.x, bounds.max.x].flatMap((x: number): number[] =>
      [bounds.min.y, bounds.max.y].flatMap((y: number): number[] =>
        [bounds.min.z, bounds.max.z].map((z: number): number =>
          AutoMovieGeometryMath.hypot(x - centroid.x, y - centroid.y, z - centroid.z),
        ),
      ),
    ),
  );
}
