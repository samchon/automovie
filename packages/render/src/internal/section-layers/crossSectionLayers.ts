import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieMeshSectionChain } from "@automovie/interface";

import type { ISectionCrossing } from "./ISectionCrossing";

/**
 * Find every point where the contours of two different layers cross.
 *
 * A line sweeps along the first coordinate and holds the segments that it
 * passes, so that a segment is compared with those beside it only. Two segments
 * cross where each has its ends on both sides of the other by an exact
 * predicate. A point on the line counts as left of it, so a contour through a
 * corner of another one crosses it once and not on both of the corner's
 * segments.
 *
 * @reference J. L. Bentley, T. A. Ottmann, "Algorithms for Reporting and
 *   Counting Geometric Intersections", IEEE Transactions on Computers C-28(9),
 *   1979: the sweep over sorted segments.
 * @reference J. R. Shewchuk, "Adaptive Precision Floating-Point Arithmetic and
 *   Fast Robust Geometric Predicates", Discrete & Computational Geometry 18,
 *   1997: the exact side of a line.
 */
export function crossSectionLayers(
  layers: readonly (readonly IAutoMovieMeshSectionChain[])[],
): ISectionCrossing[] {
  const segments: ISegment[] = layers
    .flatMap((
      contours: readonly IAutoMovieMeshSectionChain[],
      layer: number,
    ): ISegment[] =>
      contours.flatMap((contour: IAutoMovieMeshSectionChain): ISegment[] => split(contour, layer)))
    .sort((a: ISegment, b: ISegment): number => a.low[0] - b.low[0]);
  const crossings: ISectionCrossing[] = [];
  const beside: ISegment[] = [];
  for (const next of segments) {
    let write: number = 0;
    for (let i: number = 0; i < beside.length; ++i) {
      const other: ISegment = beside[i]!;
      if (other.high[0] < next.low[0]) continue;
      beside[write++] = other;
      if (
        other.layer === next.layer ||
        other.high[1] < next.low[1] ||
        next.high[1] < other.low[1]
      )
        continue;
      const [a, b] = other.layer < next.layer ? [other, next] : [next, other];
      const point: Point | null = meet(a, b);
      if (point !== null) crossings.push({ layers: [a.layer, b.layer], point });
    }
    beside.length = write;
    beside.push(next);
  }
  return crossings;
}

type Point = readonly [number, number];

/** One piece of a contour with its bounds. */
interface ISegment {
  readonly layer: number;
  readonly from: Point;
  readonly to: Point;
  readonly low: Point;
  readonly high: Point;
}

function split(
  { points, closed }: IAutoMovieMeshSectionChain,
  layer: number,
): ISegment[] {
  const count: number = closed ? points.length : points.length - 1;
  return Array.from({ length: count }, (_: unknown, i: number): ISegment => {
    const [from, to]: [Point, Point] = [
      points[i]!,
      points[(i + 1) % points.length]!,
    ];
    return {
      layer,
      from,
      to,
      low: [Math.min(from[0], to[0]), Math.min(from[1], to[1])],
      high: [Math.max(from[0], to[0]), Math.max(from[1], to[1])],
    };
  });
}

function meet(a: ISegment, b: ISegment): Point | null {
  const from: number = side(b, a.from);
  const to: number = side(b, a.to);
  if (from >= 0 === to >= 0) return null;
  if (side(a, b.from) >= 0 === side(a, b.to) >= 0) return null;
  const share: number = from / (from - to);
  return [
    a.from[0] + share * (a.to[0] - a.from[0]),
    a.from[1] + share * (a.to[1] - a.from[1]),
  ];
}

/** The signed side of a segment's line on which a point lies. */
function side({ from, to }: ISegment, point: Point): number {
  return AutoMovieGeometryBinary64Operations.orient2d(
    from[0],
    from[1],
    to[0],
    to[1],
    point[0],
    point[1],
  );
}
