import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The signed affine forms of a region part in neutral coordinates.
 *
 * For joint sums `a` of `n` joints and `b` of `m` joints, the way between the
 * two places is `D / nm` with `D = nb - ma`. A corner `p` lies beyond a share
 * `s` of it when `m (np - a) D - s D²` is not negative. On one grid of
 * integers this needs no division, so neighbouring faces agree exactly.
 *
 * @returns Nothing where a joint is missing or two places coincide.
 */
export function prepareGarmentBounds(
  joints: IAutoMovieGarmentWearer["joints"],
  part: IAutoMovieGarmentCoverage.IPart,
): Bound[] | null {
  if (!part.bounds.length) return null;
  const planes: Bound[] = [];
  for (const { type, from, to, share } of part.bounds) {
    const places: (IAutoMovieVector3 | undefined)[] = [...from, ...to].map(
      (name) => joints[name],
    );
    if (!from.length || !to.length || places.includes(undefined)) return null;
    const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
      [...places.flatMap((p): number[] => [p!.x, p!.y, p!.z]), share, 1],
    );
    const n: bigint = BigInt(from.length);
    const m: bigint = BigInt(to.length);
    const unit: bigint = grid[grid.length - 1]!;
    const wanted: bigint = grid[grid.length - 2]!;
    const start: bigint[] = [0n, 0n, 0n];
    const end: bigint[] = [0n, 0n, 0n];
    for (let i: number = 0; i < places.length; ++i)
      for (let axis: number = 0; axis < 3; ++axis)
        (i < from.length ? start : end)[axis]! += grid[3 * i + axis]!;
    const way: bigint[] = start.map((a, axis) => n * end[axis]! - m * a);
    const square: bigint = way.reduce((sum, d) => sum + d * d, 0n);
    if (!square) return null;
    const sign: bigint = type === "beyond" ? 1n : -1n;
    // Multiply the entire form by unit cubed, with positions in metres.
    const scale: bigint = sign * m * n * unit * unit;
    const origin: bigint = way.reduce((sum, d, i) => sum + d * start[i]!, 0n);
    planes.push([
      scale * way[0]!,
      scale * way[1]!,
      scale * way[2]!,
      -sign * (m * unit * origin + wanted * square),
    ]);
  }
  return planes;
}

type Bound = readonly [bigint, bigint, bigint, bigint];
