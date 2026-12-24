import { AutoMovieGeometryBinary64Operations as Binary } from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieSweptCapsuleCollision as Sweep,
} from "@automovie/interface";

export function certifySweepInterval(
  first: Sweep.ISpan, second: Sweep.ISpan, allowance: number,
  start: number, end: number, lo: number, hi: number, time: number,
): "clear" | "violation" | "split" {
  const grid = Binary.finiteBinary64Grid([
    first.radius,
    second.radius,
    allowance,
    start,
    end,
    lo,
    hi,
    time,
    ...[first, second].flatMap((span) => [span.a0, span.a1, span.b0, span.b1].flatMap(coordinates)),
  ]);
  const duration = grid[4]! - grid[3]!;
  const gap = (grid[0]! + grid[1]! - grid[2]!) * duration;
  if (gap <= 0n) return "clear";
  function at(offset: number, t: bigint): Vector {
    return grid.slice(offset, offset + 3).map((value, i) =>
      (grid[4]! - t) * value + (t - grid[3]!) * grid[offset + i + 3]!);
  }
  const t = grid[7]!;
  const { direction, denominator } = closest(
    at(8, t),
    at(14, t),
    at(20, t),
    at(26, t),
  );
  const square = dot(direction, direction);
  if (square < gap * gap * denominator * denominator) return "violation";
  // JoltPhysics 7f019b73 GJKClosestPoint.h:228-241. Test the support
  // difference on this axis. Affine endpoint projections attain their
  // extrema at interval endpoints, and each spine is their convex hull.
  for (const bound of [grid[5]!, grid[6]!]) {
    const left = [at(8, bound), at(14, bound)];
    const right = [at(20, bound), at(26, bound)];
    for (const a of left) for (const b of right) {
      const projection = dot(direction, difference(b, a));
      if (projection < 0n || projection * projection < gap * gap * square)
        return "split";
    }
  }
  return "clear";
}
type Vector = readonly bigint[];

type Fraction = readonly [bigint, bigint];

function difference(a: Vector, b: Vector): Vector {
  return a.map((value, i) => value - b[i]!);
}

function dot(a: Vector, b: Vector): bigint {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function clamp(n: bigint, d: bigint): Fraction {
  return n <= 0n || d === 0n ? [0n, 1n] : n >= d ? [1n, 1n] : [n, d];
}

// FCL ae86ecde capsule_capsule-inl.h:79-148. Keep each segment coordinate
// rational until the squared distance comparison, including parallel spans.
function closest(p: Vector, q: Vector, r: Vector, s: Vector) {
  const u = difference(q, p);
  const v = difference(s, r);
  const w = difference(p, r);
  const a = dot(u, u);
  const b = dot(u, v);
  const c = dot(u, w);
  const e = dot(v, v);
  const f = dot(v, w);
  let [x, m] = e === 0n ? clamp(-c, a) : clamp(b * f - c * e, a * e - b * b);
  const y = b * x + f * m;
  const n = e * m;
  if (e !== 0n && (y < 0n || y > n)) [x, m] = clamp((y > n ? b : 0n) - c, a);
  const [z, k] = clamp(y, n);
  return {
    direction: w.map((value, i) => (v[i]! * z - value * k) * m - u[i]! * x * k),
    denominator: m * k,
  };
}

function coordinates(point: IAutoMovieVector3): number[] {
  return [point.x, point.y, point.z];
}
