import type { IAutoMovieMark, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Put every segment end of a cube on a new centre, in place. The drawing sets
 * the ends apart in pixels, see `sizeInspectionCubes`.
 */
export function placeInspectionCube(
  mark: IAutoMovieMark,
  centre: IAutoMovieVector3,
): void {
  if (mark.shape.type !== "segments") return;
  const points: number[] = mark.shape.points;
  for (let at: number = 0; at < points.length; at += 3) {
    points[at] = centre.x;
    points[at + 1] = centre.y;
    points[at + 2] = centre.z;
  }
}
