import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidEmitter,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedFluidEmitter } from "./IPreparedFluidEmitter";
import { jitterFluidDropDirection } from "./jitterFluidDropDirection";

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
  const axis: IAutoMovieVector3 = {
    x: direction.x / length,
    y: direction.y / length,
    z: direction.z / length,
  };
  // A drop lives through many pictures and keeps its launch in all of them.
  const launched: Map<number, IAutoMovieVector3> = new Map();
  return {
    declared: emitter,
    cell,
    x: origin.x + (column + 0.5) * cellX,
    bedY: origin.y + domain.bed[cell]!,
    z: origin.z + (row + 0.5) * cellZ,
    halfGravity: 0.5 * domain.solver.gravity,
    launch: (index: number): IAutoMovieVector3 => {
      const known: IAutoMovieVector3 | undefined = launched.get(index);
      if (known) return known;
      const launch: IAutoMovieVector3 = jitterFluidDropDirection(
        axis,
        emitter.seed,
        emitter.spread,
        index,
      );
      launched.set(index, launch);
      return launch;
    },
  };
}
