import type {
  IAutoMovieInspectionGrid,
  IAutoMovieMark,
} from "@automovie/interface";

import { INSPECTION_KINDS } from "../inspection-identity/INSPECTION_KINDS";
import { INSPECTION_GRID_NAMED_LINES } from "./INSPECTION_GRID_NAMED_LINES";
import { format } from "./format";
import { multiples } from "./multiples";
import { spanGridLines } from "./spanGridLines";

/**
 * Build the named lines of a metre grid on the stage floor as marks.
 *
 * A line at a whole multiple of the step crosses the rectangle at the floor
 * height, its edges included: the line at x = v, running along z, has path
 * `grid/x<v>`, and the line at z = v has path `grid/z<v>`. A label reads the
 * last name of a path, so each line is labelled by its own coordinate. A side
 * of more than `INSPECTION_GRID_NAMED_LINES` lines names every tenth, hundredth
 * and so on, besides the lines `patterns` spell out. `createInspectionGrid`
 * draws all of them.
 *
 * The lines through zero are the `grid/axis` kind and the others the `grid`
 * kind; the world origin is a `grid/origin` point when the rectangle holds it.
 * Only the kinds `asks` admits are built. Coordinates are metres in the scene
 * root's frame, which is the world frame of a built scene.
 */
export function measureInspectionGrid(
  grid: IAutoMovieInspectionGrid,
  asks: (kind: string) => boolean,
  patterns: readonly string[],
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
  for (const axis of ["x", "z"] as const) {
    const { first, last }: ReturnType<typeof spanGridLines> = spanGridLines(
      grid.min[axis],
      grid.max[axis],
      grid.step,
    );
    let stride: number = 1;
    while ((last - first) / stride > INSPECTION_GRID_NAMED_LINES) stride *= 10;
    const values: Set<number> = new Set(
      multiples(grid.min[axis], grid.max[axis], grid.step, stride),
    );
    if (stride > 1)
      for (const pattern of patterns) {
        const spelled: RegExpExecArray | null = LINE.exec(pattern);
        if (spelled === null || spelled[1] !== axis) continue;
        const index: number = Math.round(Number(spelled[2]) / grid.step);
        const value: number = index === 0 ? 0 : index * grid.step;
        if (index >= first && index <= last && format(value) === spelled[2])
          values.add(value);
      }
    for (const value of [...values].sort((a, b) => a - b)) line(axis, value);
  }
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

/** A pattern that spells one line of a grid. */
const LINE: RegExp = /^!?grid\/([xz])(-?[\d.]+(?:e[-+]\d+)?)$/u;
