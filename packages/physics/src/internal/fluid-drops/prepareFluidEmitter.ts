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
  // Launches a lifetime apart can reuse a slot. Allow one more birth
  // for rounding at the boundary and allocate only slots actually read.
  const capacity = Math.ceil(emitter.lifetime * emitter.rate) + 1;
  const launched = new Map<number, {
    readonly index: number;
    readonly direction: IAutoMovieVector3;
  }>();
  return {
    declared: emitter,
    cell,
    x: origin.x + (column + 0.5) * cellX,
    bedY: origin.y + domain.bed[cell]!,
    z: origin.z + (row + 0.5) * cellZ,
    halfGravity: 0.5 * domain.solver.gravity,
    launch: (index: number): IAutoMovieVector3 => {
      const slot = index % capacity;
      const known = launched.get(slot);
      if (known?.index === index) return known.direction;
      const launch: IAutoMovieVector3 = jitterFluidDropDirection(
        axis,
        emitter.seed,
        emitter.spread,
        index,
      );
      launched.set(slot, { index, direction: launch });
      return launch;
    },
  };
}
