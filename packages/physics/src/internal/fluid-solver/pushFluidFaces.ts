import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { IFluidAxis } from "./IFluidAxis";
import { pushFluidFace } from "./pushFluidFace";

/**
 * Push the fluid through the faces across one axis for a step, and take what passes from the
 * cell that it leaves.
 *
 * An open edge is a dry cell at the height of the bed next to it. Fluid spills over it and
 * nothing seeps back.
 *
 * @returns Whether every speed is finite.
 */
export function pushFluidFaces(
  { grid: { columns, rows }, solver, bed, solid }: IAutoMovieFluidDomain,
  depth: Float64Array,
  axis: IFluidAxis,
): boolean {
  const { stepX, stepZ } = axis;
  const { dryDepth: dry, fixedStepDuration: dt } = solver;
  const damping: number = 1 + dt * solver.drag;
  const pull: number = dt * solver.gravity;
  for (let row: number = 0; row < rows + stepZ; ++row)
    for (let column: number = 0; column < columns + stepX; ++column)
      if (
        !pushFluidFace(
          columns,
          rows,
          dry,
          damping,
          pull,
          bed,
          solid,
          depth,
          axis,
          row,
          column,
        )
      )
        return false;
  return true;
}
