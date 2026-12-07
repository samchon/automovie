import type {
  IAutoMovieInspectionGrid,
  IAutoMovieMark,
} from "@automovie/interface";

import { INSPECTION_KINDS } from "../inspection-identity/INSPECTION_KINDS";
import { format } from "./format";
import { multiples } from "./multiples";

/**
 * Build the marks of a metre grid on the stage floor.
 *
 * Every whole multiple of the step inside the rectangle, its edges included,
 * gets one line across the rectangle at the floor height: the line at x = v,
 * running along z, has path `grid/x<v>`, and the line at z = v has path
 * `grid/z<v>`. A label reads the last name of a path, so each line is labelled
 * by its own coordinate. The lines through zero are the `grid/axis` kind and
 * the others the `grid` kind; the world origin is a `grid/origin` point when
 * the rectangle holds it. Only the kinds `asks` admits are built.
 *
 * Coordinates are metres in the scene root's frame, which is the world frame of
 * a built scene. The parser bounds the line count.
 */
export function measureInspectionGrid(
  grid: IAutoMovieInspectionGrid,
  asks: (kind: string) => boolean,
): IAutoMovieMark[] {
  const marks: IAutoMovieMark[] = [];
  function line(axis: "x" | "z", value: number): void {
    const kind: string = value === 0 ? "grid/axis" : "grid";
    if (!asks(kind)) return;
    marks.push({
      path: `grid/${axis}${format(value)}`,
      kind,
      label: INSPECTION_KINDS[kind]!.label,
      color: INSPECTION_KINDS[kind]!.color,
      shape: {
        type: "segments",
        points:
          axis === "x"
            ? [value, grid.y, grid.min.z, value, grid.y, grid.max.z]
            : [grid.min.x, grid.y, value, grid.max.x, grid.y, value],
      },
      flagged: false,
      anchor: null,
    });
  }
  for (const value of multiples(grid.min.x, grid.max.x, grid.step))
    line("x", value);
  for (const value of multiples(grid.min.z, grid.max.z, grid.step))
    line("z", value);
  if (
    asks("grid/origin") &&
    grid.min.x <= 0 &&
    0 <= grid.max.x &&
    grid.min.z <= 0 &&
    0 <= grid.max.z
  )
    marks.push({
      path: "grid/origin",
      kind: "grid/origin",
      label: INSPECTION_KINDS["grid/origin"]!.label,
      color: INSPECTION_KINDS["grid/origin"]!.color,
      shape: { type: "points", points: [0, grid.y, 0] },
      flagged: false,
      anchor: null,
    });
  return marks;
}
