import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type {
  IAutoMovieMeshPlaneContour,
  IAutoMovieMeshPlaneIntersection,
} from "../contracts";

/**
 * Find the saved curve of every open contour of a cut.
 *
 * A saved curve starts and ends exactly where its contour does, in either
 * direction. Of several curves with the same two ends, the one whose joints lie
 * nearest to the contour belongs to it.
 *
 * @param contours The contours of the cut.
 * @param curves The saved open curves of the section.
 * @returns For each contour the number of its curve, with the points in the
 *   curve's direction, or null.
 */
export function findRecoverySavedArcs(
  contours: readonly IAutoMovieMeshPlaneContour[],
  curves: readonly IAutoMovieCubicBezierCurve64[],
): (IRecoverySavedArc | null)[] {
  const taken: Set<number> = new Set();
  return contours.map((
    { closed, pts }: IAutoMovieMeshPlaneContour,
  ): IRecoverySavedArc | null => {
    if (closed || pts.length < 2) return null;
    let found: IRecoverySavedArc | null = null,
      nearest: number = Infinity;
    for (const [ordinal, { spans }] of curves.entries()) {
      if (taken.has(ordinal) || spans.length === 0) continue;
      const first: Readonly<AutoMovieVector3Tuple> = spans[0]![0],
        last: Readonly<AutoMovieVector3Tuple> = spans.at(-1)![3];
      const reversed: boolean = !same(first, pts[0]!.p);
      if (
        !same(first, (reversed ? pts.at(-1)! : pts[0]!).p) || !same(last, (reversed ? pts[0]! : pts.at(-1)!).p)
      )
        continue;
      const away: number = Math.max(0, ...spans.slice(1).map((
        [joint],
      ): number => distance(joint, pts)));
      if (found !== null && away >= nearest) continue;
      nearest = away;
      found = { ordinal, points: reversed ? [...pts].reverse() : pts };
    }
    if (found !== null) taken.add(found.ordinal);
    return found;
  });
}

function same(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): boolean {
  return a.every((x: number, axis: number): boolean => x === b[axis]);
}

function distance(
  point: Readonly<AutoMovieVector3Tuple>,
  pts: readonly IAutoMovieMeshPlaneIntersection[],
): number {
  let nearest: number = Infinity;
  for (let i: number = 1; i < pts.length; i++) {
    const a: AutoMovieVector3Tuple = pts[i - 1]!.p,
      b: AutoMovieVector3Tuple = pts[i]!.p;
    const along: number[] = b.map(
      (x: number, axis: number): number => x - a[axis]!,
    ),
      to: number[] = point.map(
        (x: number, axis: number): number => x - a[axis]!,
      );
    const square: number = along.reduce(
      (sum: number, x: number): number => sum + x * x,
      0,
    );
    const t: number = square === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            to.reduce((sum: number, x: number, axis: number): number => sum + x * along[axis]!, 0) / square,
          ),
        );
    nearest =
      Math.min(nearest, AutoMovieGeometryMath.norm(to.map((
      x: number,
      axis: number,
    ): number => x - t * along[axis]!)));
  }
  return nearest;
}

interface IRecoverySavedArc {
  ordinal: number;
  points: IAutoMovieMeshPlaneIntersection[];
}
