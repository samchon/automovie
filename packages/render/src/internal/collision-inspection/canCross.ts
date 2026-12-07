import type {
  IAutoMovieSpatialQueryEntry,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Whether a ray from the point can cross the entry's bounds. */
export function canCross(
  { low, high }: Pick<IAutoMovieSpatialQueryEntry, "low" | "high">,
  point: IAutoMovieVector3,
): boolean {
  return (
    point.x <= high[0]! &&
    point.y >= low[1]! &&
    point.y <= high[1]! &&
    point.z >= low[2]! &&
    point.z <= high[2]!
  );
}
