import type { IAutoMovieMark, IAutoMovieVector3 } from "@automovie/interface";

import { EDGES } from "./EDGES";
import { HALF_SIDE_METRES } from "./HALF_SIDE_METRES";

/**
 * Rewrite a cube's segment coordinates in place around a new centre.
 */
export function placeInspectionCube(
  mark: IAutoMovieMark,
  centre: IAutoMovieVector3,
): void {
  if (mark.shape.type !== "segments") return;
  const points: number[] = mark.shape.points;
  EDGES.forEach(
    (
      [ax, ay, az, bx, by, bz]: readonly [
        number,
        number,
        number,
        number,
        number,
        number,
      ],
      edge: number,
    ): void => {
      const at: number = edge * 6;
      points[at] = centre.x + ax * HALF_SIDE_METRES;
      points[at + 1] = centre.y + ay * HALF_SIDE_METRES;
      points[at + 2] = centre.z + az * HALF_SIDE_METRES;
      points[at + 3] = centre.x + bx * HALF_SIDE_METRES;
      points[at + 4] = centre.y + by * HALF_SIDE_METRES;
      points[at + 5] = centre.z + bz * HALF_SIDE_METRES;
    },
  );
}
