import type { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareObstacle } from "./prepareObstacle";

export function readObstacle(
  point: IAutoMovieVector3,
  shape: IAutoMovieEnvironmentCollisionShape,
): number | null {
  const read: AutoMovieGeometryPhysics.SegmentDistance | null = prepareObstacle(
    shape,
  );
  if (!read) return null;
  const value: number = read(point, point);
  return Number.isFinite(value) ? value : null;
}
