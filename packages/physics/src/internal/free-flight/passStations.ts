import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Candidate times in order for the launch or for the completed flight. With a given
 * path minimise |P|, where P is the target minus the path. With the launch open, minimise
 * |P|/t for the parabola from rest. On a piece of duration h and share u, the stationary
 * equations are P·Pᵤ = 0 and P·(t Pᵤ - h P) = 0. Both are polynomials of degree at most six.
 * Keep the left value of each knot and the first representable second on its right.
 */
export function* passStations(
  target: IAutoMovieStagedCurve,
  begins: number,
  end: number,
  path: IAutoMovieStagedCurve | {
    readonly origin: IAutoMovieVector3;
    readonly gravity: IAutoMovieVector3;
    readonly velocity?: IAutoMovieVector3;
  },
  launch: number = begins,
): Generator<number> {
  const given = "times" in path || !!path.velocity;
  const place = new Float64Array(3), rate = new Float64Array(3);
  const own = "times" in path ? new Float64Array(6) : null;
  const speed = own?.subarray(3);
  let from = begins;
  while (from < end) {
    const targetPart = part(target);
    const flight = "times" in path ? part(path) : null;
    const to = Math.min(targetPart.end, flight?.end ?? end, end);
    if (to <= from) return;
    const h = to - from, t = from - begins;
    if (from > launch && (from > begins || targetPart.seconds === 0 || (targetPart.outside && target.terminal))) {
      const right = Math.max(AutoMovieGeometryMath.adjacentFloat64(from, true),
        launch + AutoMovieGeometryMath.adjacentFloat64(from - launch, true));
      if (right < to) yield right;
    }
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(target, from, "right", place, rate);
    if ("times" in path) AutoMovieGeometryCubicPieceOperations.readStagedCurve(path, from, "right", own!, speed);
    const slope = new Array<number>(given ? 6 : 7).fill(0);
    for (const [axis, key] of (["x", "y", "z"] as const).entries()) {
      const v = "times" in path ? speed![axis]! : path.velocity?.[key] ?? 0;
      const g = "times" in path ? acceleration(flight!, axis) : path.gravity[key];
      const x = "times" in path ? own![axis]! : path.origin[key];
      const a = acceleration(targetPart, axis);
      const cubic = third(targetPart, axis) - (flight ? third(flight, axis) : 0);
      const p = [
        place[axis]! - x - (flight ? 0 : t * (v + t * g / 2)),
        h * (rate[axis]! - v - (flight ? 0 : t * g)),
        h * h * (a - g) / 2,
        cubic === 0 ? 0 : h * h * h * cubic,
      ];
      const q = given ? [p[1]!, 2 * p[2]!, 3 * p[3]!] : [
        t * p[1]! - h * p[0]!, 2 * t * p[2]!, 3 * t * p[3]! + h * p[2]!, 2 * h * p[3]!,
      ];
      for (let i = 0; i < p.length; ++i)
        for (let j = 0; j < q.length; ++j) slope[i + j]! += p[i]! * q[j]!;
    }
    // Most short flight steps are entirely on one side of a minimum.
    const change = slope.slice(1).reduce((sum, c) => sum + Math.abs(c), 0);
    // A constant relative velocity gives one projection. In particular a
    // stationary endpoint needs no isolation or bisection towards zero.
    if (slope.every((c, i) => i < 2 || c === 0)) {
      if (slope[1] !== 0) {
        const at = from + (-slope[0]! / slope[1]!) * h;
        if (at > from && at < to) yield at;
      }
      yield to;
      from = to;
      continue;
    }
    const roots = Math.abs(slope[0]!) > 2 * change ? []
      : AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial(slope);
    const value = (u: number): number => slope.reduceRight((sum, c) => sum * u + c);
    for (const [index, root] of roots.entries()) {
      // Geometry returns candidates at the resolution of a view. Refine each change
      // of sign until the two times are adjacent, even on a long piece.
      let lo = index ? (roots[index - 1]! + root) / 2 : 0;
      let hi = index + 1 < roots.length ? (root + roots[index + 1]!) / 2 : 1;
      const negative = value(lo) < 0;
      let share = root;
      if (value(root) !== 0 && negative !== (value(hi) < 0)) {
        for (;;) {
          share = lo + (hi - lo) / 2;
          if (share <= lo || share >= hi) break;
          const at = value(share);
          if (at === 0) break;
          if ((at < 0) === negative) lo = share;
          else hi = share;
        }
      }
      const at = from + share * h;
      if (at > from && at < to) yield at;
    }
    yield to;
    from = to;
  }

  function part({ times, repeats, coefficients }: IAutoMovieStagedCurve): IPart {
    const { piece, pass, seconds, outside } =
      AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, from, "right", repeats?.count);
    const knot = outside ? (from < times[0]! ? times[0]! : end)
      : AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, piece + 1, pass);
    return { coefficients, base: 12 * piece, seconds, outside, end: knot };
  }
}

function acceleration(span: IPart, axis: number): number {
  return span.outside ? 0 : AutoMovieGeometryCubicPieceOperations.cubicAcceleration(
    span.coefficients, span.base + 4 * axis, span.seconds,
  );
}

function third(span: IPart, axis: number): number {
  return span.outside ? 0 : span.coefficients[span.base + 4 * axis + 3]!;
}

interface IPart {
  readonly coefficients: Float64Array;
  readonly end: number;
  readonly base: number;
  readonly seconds: number;
  readonly outside: boolean;
}
