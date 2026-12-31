import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFluidAxis } from "./IFluidAxis";

/**
 * Push fluid through one face at `(row, column)` along an axis, updating its
 * velocity, upwind donor and flux in place.
 *
 * @returns Whether the face velocity and flux remained finite.
 */
export function pushFluidFace(
  columns: number,
  rows: number,
  dry: number,
  damping: number,
  pull: number,
  bed: readonly number[],
  solid: readonly boolean[],
  depth: Float64Array,
  axis: IFluidAxis,
  row: number,
  column: number,
): boolean {
  const { stepX, stepZ, width, across, velocity, flux, donor } = axis;
  const face: number = row * (columns + stepX) + column;
  const cell: number = row * columns + column;
  const before: number = row >= stepZ && column >= stepX
    ? cell - stepZ * columns - stepX
    : -1;
  const after: number = row < rows && column < columns ? cell : -1;
  let speed: number = 0;
  if (
    !(
      (before < 0 && axis.wallBefore) ||
      (after < 0 && axis.wallAfter) ||
      (before >= 0 && solid[before] === true) ||
      (after >= 0 && solid[after] === true)
    )
  ) {
    const depthBefore: number = before >= 0 ? depth[before]! : 0;
    const depthAfter: number = after >= 0 ? depth[after]! : 0;
    const levelBefore: number = bed[before >= 0 ? before : after]! + depthBefore;
    const levelAfter: number = bed[after >= 0 ? after : before]! + depthAfter;
    if (
      (depthBefore > dry || levelAfter > levelBefore) &&
      (depthAfter > dry || levelBefore > levelAfter)
    ) {
      // Opposing overflows in the pressure gradient or damping can erase the sign.
      if (
        AutoMovieGeometryMath.overflowsBinary64(levelBefore) ||
        AutoMovieGeometryMath.overflowsBinary64(levelAfter)
      )
        return false;
      const difference: number = levelAfter - levelBefore;
      if (
        AutoMovieGeometryMath.overflowsBinary64(difference) ||
        AutoMovieGeometryMath.overflowsBinary64(pull)
      )
        return false;
      const driven: number = velocity[face]! - (pull * difference) / width;
      if (AutoMovieGeometryMath.overflowsBinary64(driven)) return false;
      speed = driven / damping;
    }
  }
  if (axis.unchanged && !Object.is(speed, velocity[face]))
    axis.unchanged = false;
  velocity[face] = speed;
  const from: number = speed > 0 ? before : speed < 0 ? after : -1;
  donor[face] = from;
  // Detect flux overflow before multiplying an underflowed factor by infinity.
  const flow: number = from >= 0 ? speed * depth[from]! : 0;
  if (
    from >= 0 &&
    (AutoMovieGeometryMath.overflowsBinary64(flow) ||
      AutoMovieGeometryMath.overflowsBinary64(across))
  )
    return false;
  const fluxVal: number = from >= 0 ? flow * across : 0;
  if (AutoMovieGeometryMath.overflowsBinary64(fluxVal)) return false;
  flux[face] = fluxVal;
  return true;
}
