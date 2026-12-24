import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidEmitter,
} from "@automovie/interface";

import type { IPreparedFluidEmitter } from "./IPreparedFluidEmitter";

const lengthVector3 = AutoMovieGeometryVector3.length;

/** Bind the world-space bed position and normalized launch axis of one emitter. */
export function prepareFluidEmitter(
  domain: IAutoMovieFluidDomain,
  emitter: IAutoMovieFluidEmitter,
): IPreparedFluidEmitter {
  const { columns, cellX, cellZ, origin }: IAutoMovieFluidDomain["grid"] =
    domain.grid;
  const { column, row, direction }: IAutoMovieFluidEmitter = emitter;
  const cell: number = row * columns + column;
  const length: number = lengthVector3(direction);
  return {
    declared: emitter,
    cell,
    x: origin.x + (column + 0.5) * cellX,
    bedY: origin.y + domain.bed[cell]!,
    z: origin.z + (row + 0.5) * cellZ,
    axis: {
      x: direction.x / length,
      y: direction.y / length,
      z: direction.z / length,
    },
    halfGravity: 0.5 * domain.solver.gravity,
  };
}
