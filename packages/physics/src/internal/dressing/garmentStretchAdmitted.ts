import { AutoMovieGeometryBinary64Operations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * For each material direction d, |draw d|² <= (1 + stretch)² |flat d|².
 * Test the two diagonal entries and determinant of the difference of Gram
 * matrices. Reject collapsed triangles. Binary64 admits a triangle whose margins exceed
 * its rounding. Any other is judged exactly, on the common dyadic grid.
 */
export function garmentStretchAdmitted(
  topology: IAutoMovieGarmentTopology,
  draw: ArrayLike<number>,
  stretch: number,
): boolean {
  if (stretch < 0) return false;
  // Physical placement or binary32 conversion can overflow before the exact grid is built.
  for (let i: number = 0; i < draw.length; ++i)
    if (AutoMovieGeometryMath.overflowsBinary64(draw[i]!)) return false;
  for (let i: number = 0; i < topology.indices.length; i += 3) {
    if (admittedBeyondRounding(topology, draw, stretch, i)) continue;
    const values: number[] = [1, stretch];
    for (let j: number = 0; j < 3; ++j) {
      const k: number = topology.indices[i + j]!;
      values.push(
        topology.flat[k]!.x,
        topology.flat[k]!.y,
        draw[3 * k]!,
        draw[3 * k + 1]!,
        draw[3 * k + 2]!,
      );
    }
    const grid: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
      values,
    );
    const scale: bigint = grid[0]! * grid[0]!;
    const extended: bigint = grid[0]! + grid[1]!;
    const limit: bigint = extended * extended;
    function gram(first: number, last: number, a: number, b: number): bigint {
      let sum: bigint = 0n;
      for (let j: number = first; j < last; ++j)
        sum += (grid[a + j]! - grid[j]!) * (grid[b + j]! - grid[j]!);
      return sum;
    }
    const xx: bigint = gram(4, 7, 5, 5);
    const xy: bigint = gram(4, 7, 5, 10);
    const yy: bigint = gram(4, 7, 10, 10);
    if (xx * yy <= xy * xy) return false;
    const a: bigint = limit * gram(2, 4, 5, 5) - scale * xx;
    const b: bigint = limit * gram(2, 4, 5, 10) - scale * xy;
    const c: bigint = limit * gram(2, 4, 10, 10) - scale * yy;
    if (a < 0n || c < 0n || a * c < b * b) return false;
  }
  return true;
}

/**
 * Whether a triangle passes by more than the rounding of its margins.
 *
 * Every entry sums at most three products of two differences, so it errs by less than eight
 * roundings of 2^-53 of the sum of its magnitudes, and by a few more after the factor of the
 * limit. By Cauchy and Schwarz the squared mixed entries stay under the product of the straight
 * ones. No margin therefore errs by 2^-45 of the magnitudes it is measured against. A square of
 * a difference of binary32 values does not underflow, and what overflows compares as not passed.
 */
function admittedBeyondRounding(
  { flat, indices }: IAutoMovieGarmentTopology,
  draw: ArrayLike<number>,
  stretch: number,
  at: number,
): boolean {
  const [i, j, k]: [number, number, number] = [
    indices[at]!,
    indices[at + 1]!,
    indices[at + 2]!,
  ];
  const u: number = flat[j]!.x - flat[i]!.x;
  const v: number = flat[j]!.y - flat[i]!.y;
  const s: number = flat[k]!.x - flat[i]!.x;
  const t: number = flat[k]!.y - flat[i]!.y;
  const ax: number = draw[3 * j]! - draw[3 * i]!;
  const ay: number = draw[3 * j + 1]! - draw[3 * i + 1]!;
  const az: number = draw[3 * j + 2]! - draw[3 * i + 2]!;
  const bx: number = draw[3 * k]! - draw[3 * i]!;
  const by: number = draw[3 * k + 1]! - draw[3 * i + 1]!;
  const bz: number = draw[3 * k + 2]! - draw[3 * i + 2]!;
  const limit: number = (1 + stretch) * (1 + stretch);
  const xx: number = ax * ax + ay * ay + az * az;
  const xy: number = ax * bx + ay * by + az * bz;
  const yy: number = bx * bx + by * by + bz * bz;
  const first: number = limit * (u * u + v * v);
  const mixed: number = limit * (u * s + v * t);
  const second: number = limit * (s * s + t * t);
  if (
    !(Math.min(xx, yy) > LEAST && Math.max(xx, yy, first, second) < MOST)
  )
    return false;
  const [a, b, c]: [number, number, number] = [
    first - xx,
    mixed - xy,
    second - yy,
  ];
  const [across, along]: [number, number] = [first + xx, second + yy];
  return xx * yy - xy * xy > ROUNDING * xx * yy &&
    a > ROUNDING * across &&
    c > ROUNDING * along &&
    a * c - b * b > ROUNDING * across * along;
}

/** 2^-45, as the bound of the margins above. */
const ROUNDING: number = 1 / 35_184_372_088_832;

/** Bounds within which squared edge lengths and their products neither underflow nor overflow binary64. */
const LEAST: number = 1e-200;
const MOST: number = 1e140;
