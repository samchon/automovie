import type { IAutoMovieVector3 } from "@automovie/interface";

/** Whether both optional points are present and exactly equal. */
export function sameInspectionPoint(
  left: IAutoMovieVector3 | undefined,
  right: IAutoMovieVector3 | undefined,
): boolean {
  return (
    left !== undefined &&
    right !== undefined &&
    left.x === right.x &&
    left.y === right.y &&
    left.z === right.z
  );
}
