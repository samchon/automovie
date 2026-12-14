import {
  AutoMovieCoreGeometry,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Span } from "./mountCastObstruction-operations/Span";

/**
 * Enclose the obstructed part of one finite translation of a fixed convex
 * solid. Its intersecting placements are the line through the convex
 * configuration-space obstacle (the other solid plus the moving solid
 * reflected). A prefix and a suffix cast can each lose certification only
 * once as they grow. Use the exact hull of the two translated endpoints
 * (`AutoMovieCorePhysics.physicalShapeGjkCast`) and keep the last certified ends of their brackets.
 * The result still excludes unresolved GJK bounds and admits no overlap.
 * Parameter moving: The oriented solid at zero translation.
 * Parameter obstacle: The other solid in the same axes.
 * Parameter axis: The unit translation direction.
 * Parameter possible: The outer bounds on the obstructed interval.
 * Parameter precision: The greatest remaining bracket width in metres, also the
 * positive GJK early-exit target. Separation still requires a nonnegative
 * certified lower bound.
 * Parameter faces: Optional obstacle face normals. An outward-rounded projection
 * along one can certify separation when GJK cannot resolve the distance.
 * Returns: The excluded interval or undefined where the whole cast clears.
 */
export function mountCastObstruction(
  moving: AutoMovieCorePhysicsGjkTypes.ISolid,
  obstacle: AutoMovieCorePhysicsGjkTypes.ISolid,
  axis: IAutoMovieVector3,
  possible: Span,
  precision: number,
  faces?: readonly IAutoMovieVector3[],
): Span | undefined {
  const gjk: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjk> =
    AutoMovieCorePhysics.preparePhysicalShapeGjk(precision);
  function placed(distance: number): AutoMovieCorePhysicsGjkTypes.ISolid {
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      axis,
      distance,
    );
    return {
      points: moving.points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieCoreVector3.add(point, delta),
      ),
      radius: moving.radius,
    };
  }
  function clears(solid: AutoMovieCorePhysicsGjkTypes.ISolid): boolean {
    const result: AutoMovieCorePhysicsGjkTypes.IBound =
      gjk(solid, obstacle);
    if (result.lower >= 0) return true;
    return (
      result.upper > 0 &&
      (faces?.some(
        (normal: IAutoMovieVector3): boolean =>
          AutoMovieCoreGeometry.boundProjectionSeparation(
            solid.points,
            obstacle.points,
            normal,
          ) >
          solid.radius + obstacle.radius,
      ) ??
        false)
    );
  }
  function sweep(
    from: AutoMovieCorePhysicsGjkTypes.ISolid,
    to: AutoMovieCorePhysicsGjkTypes.ISolid,
  ): boolean {
    return clears(AutoMovieCorePhysics.physicalShapeGjkCast(from, to, 0));
  }
  const [lo, hi]: Span = possible;
  const first: AutoMovieCorePhysicsGjkTypes.ISolid = placed(lo);
  const last: AutoMovieCorePhysicsGjkTypes.ISolid = placed(hi);
  if (sweep(first, last)) return undefined;

  function boundary(
    end: AutoMovieCorePhysicsGjkTypes.ISolid,
    from: number,
    to: number,
  ): number {
    if (!clears(end)) return from;
    return AutoMovieCoreMath.bracketedBisection(
      (distance: number): boolean => sweep(end, placed(distance)),
      from,
      to,
      precision,
      "lower",
    );
  }
  const from: number = boundary(first, lo, hi);
  const to: number = boundary(last, hi, lo);
  return from < to ? [from, to] : undefined;
}
