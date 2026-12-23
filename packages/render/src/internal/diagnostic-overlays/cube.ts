import type { IAutoMovieMark, IAutoMovieVector3 } from "@automovie/interface";

import { EDGES } from "./EDGES";
import { placeInspectionCube } from "./placeInspectionCube";

/**
 * The twelve edges of one cube on a measured world point, closed to it until
 * the drawing opens them in pixels.
 */
export function cube(
  centre: IAutoMovieVector3,
  index: number,
  color: number,
): IAutoMovieMark {
  const points: number[] = new Array<number>(EDGES.length * 6);
  const mark: IAutoMovieMark = {
    path: `production/diagnostic/${index}`,
    kind: "production/diagnostic",
    label: "production error",
    color,
    shape: { type: "segments", points },
    flagged: true,
    anchor: null,
  };
  placeInspectionCube(mark, centre);
  return mark;
}
