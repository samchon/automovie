import type { IAutoMovieInspectionGrid } from "@automovie/interface";

import type { IFloorText } from "./IFloorText";
import { MAXIMUM_GRID_STEPS } from "./MAXIMUM_GRID_STEPS";
import { parseInspectionRequestFloor } from "./parseInspectionRequestFloor";

/**
 * The grid a text spells: `x0,z0,x1,z1` with optional `@step=` and `@y=`.
 */
export function parseInspectionRequestGrid(
  text: string | null | undefined,
): IAutoMovieInspectionGrid | null {
  if (text === null || text === undefined) return null;
  const read: IFloorText | null = parseInspectionRequestFloor(text, [
    "step",
    "y",
  ]);
  const step: number = read?.options.get("step") ?? 1;
  if (
    read === null ||
    read.min.x >= read.max.x ||
    read.min.z >= read.max.z ||
    step <= 0 ||
    (read.max.x - read.min.x) / step > MAXIMUM_GRID_STEPS ||
    (read.max.z - read.min.z) / step > MAXIMUM_GRID_STEPS
  )
    throw new Error(
      `Inspection grid "${text}" is not x0,z0,x1,z1 in metres with x0 < x1 and z0 < z1, optional @step= a positive spacing of at most ${MAXIMUM_GRID_STEPS} steps along each axis and @y= the floor height`,
    );
  return {
    min: read.min,
    max: read.max,
    y: read.options.get("y") ?? 0,
    step,
  };
}
