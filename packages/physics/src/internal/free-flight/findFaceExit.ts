import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { addPolynomials } from "./addPolynomials";
import { findRoots } from "./findRoots";
import { valuePolynomial } from "./valuePolynomial";

/**
 * Find the first second at which a point that moves along a face passes one of its edges.
 *
 * Across the direction of an edge the way is a cubic of the seconds, so each crossing is a
 * root of it.
 *
 * @param edges Both ends of each edge, six numbers each.
 * @param normal Unit normal of the face.
 * @param to Last second.
 * @returns The second, or `null` when it stays on the face.
 */
export function findFaceExit(
  { times, coefficients }: IAutoMovieStagedCurve,
  edges: Float64Array,
  [nx, ny, nz]: readonly [number, number, number],
  to: number,
): number | null {
  for (
    let piece: number = 0;
    piece + 1 < times.length && times[piece] < to;
    ++piece
  ) {
    const way: readonly (readonly number[])[] = [0, 1, 2].map((axis) => [
      ...coefficients.subarray(12 * piece + 4 * axis, 12 * piece + 4 * axis + 4),
    ]);
    const length: number = Math.min(times[piece + 1], to) - times[piece];
    let first: number = Infinity;
    for (let at: number = 0; at < edges.length; at += 6) {
      const [ax, ay, az, bx, by, bz] = edges.subarray(at, at + 6);
      const [ux, uy, uz]: [number, number, number] = [
        bx - ax,
        by - ay,
        bz - az,
      ];
      const measure = (direction: readonly number[]): readonly number[] =>
        direction.reduce<readonly number[]>(
          (sum, share, axis) =>
            addPolynomials(
              sum,
              addPolynomials(way[axis], [[ax, ay, az][axis]], -1),
              share,
            ),
          [0],
        );
      const across: readonly number[] = measure([
        uy * nz - uz * ny,
        uz * nx - ux * nz,
        ux * ny - uy * nx,
      ]);
      const along: readonly number[] = measure([ux, uy, uz]);
      for (const root of findRoots(across, 0, length)) {
        const share: number = valuePolynomial(along, root);
        if (share >= 0 && share <= ux * ux + uy * uy + uz * uz)
          first = Math.min(first, root);
      }
    }
    if (first < Infinity) return times[piece] + first;
  }
  return null;
}
