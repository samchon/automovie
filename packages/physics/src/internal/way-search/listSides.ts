import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { placePoint } from "../clearance/placePoint";
import { turnDirection } from "../clearance/turnDirection";
import type { IWayRun } from "./IWayRun";
import type { IWaySearch } from "./IWaySearch";
import { squareDirection } from "./squareDirection";

/**
 * List the directions in which a pair can be led apart, the one nearest to the shortest way out
 * first.
 *
 * Nothing is won along the motion of one through the other: it changes the second and not the
 * side. So they lie square to what the points of the deepest second have moved against each other
 * while the pair was too near. Where that is less than the depth, one goes into the other and comes
 * back the same way, and only the shortest way out counts.
 *
 * @param normal World direction of the shortest way out. The pair stands at the deepest second.
 * @param points The points of both links there, in the world.
 */
export function listSides(
  { ease, pairs, places, props, seconds }: IWaySearch,
  { deepest, from, to }: IWayRun,
  normal: Float64Array,
  points: readonly [IAutoMovieVector3, IAutoMovieVector3],
): readonly Float64Array[] {
  const { a, b } = pairs[deepest.index]!.pair;
  const none: Float64Array = new Float64Array(ease.length);
  const [first, last] = ([[a.link, points[0]], [b.link, points[1]]] as const).map(
    ([link, { x, y, z }]) => {
      const local: Float64Array = new Float64Array(3);
      turnDirection(
        places,
        7 * link,
        -1,
        x - places[7 * link]!,
        y - places[7 * link + 1]!,
        z - places[7 * link + 2]!,
        local,
      );
      return local;
    },
  );
  // The axes of the first link, for when neither the way out nor the motion gives a direction.
  const axes: readonly Float64Array[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(
    ([x, y, z]) => {
      const axis: Float64Array = new Float64Array(3);
      turnDirection(places, 7 * a.link, 1, x!, y!, z!, axis);
      return axis;
    },
  );
  const before: Float64Array = spread(from);
  const motion: Float64Array = spread(to).map(
    (value, axis) => value - before[axis]!,
  );
  const [up, side] = squareDirection(
    normal,
    AutoMovieGeometryMath.hypot(motion[0]!, motion[1]!, motion[2]!) < deepest.missing
      ? new Float64Array(3)
      : motion,
    axes,
  );
  return Array.from({ length: SIDES }, (_, number) => {
    const angle: number = (2 * Math.PI * number) / SIDES;
    return up.map((value, axis) =>
      AutoMovieGeometryMath.cos(angle) * value + AutoMovieGeometryMath.sin(angle) * side[axis]!);
  });

  /** From the point of A to that of B on the declared way. */
  function spread(at: number): Float64Array {
    props.pose(seconds[at]!, none, places);
    const one: Float64Array = new Float64Array(3);
    const other: Float64Array = new Float64Array(3);
    placePoint(places, 7 * a.link, first!, 0, one);
    placePoint(places, 7 * b.link, last!, 0, other);
    return other.map((value, axis) => value - one[axis]!);
  }
}

/**
 * Octant azimuth stencil (8 directions at 45° intervals, dimensionless) around
 * the relative motion plane, forming a positive-spanning pattern-search set
 * (Kolda, Lewis and Torczon, *Optimization by Direct Search*, SIAM Review
 * 45(3), 2003).
 */
const SIDES: number = 8;
