import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { turnRecoveryMatrix } from "./turnRecoveryMatrix";

/**
 * Fit the rotation that carries the rays of one view onto those of another.
 *
 * It minimizes the squared distances between the unit rays, whose solution is
 * the rotation nearest to the sum of their outer products.
 *
 * @returns The row-major rotation, or null for rays along one direction.
 * @see https://doi.org/10.1107/S0567739476001873
 */
export function fitRecoveryCameraTurn(
  first: readonly Readonly<AutoMovieVector3Tuple>[],
  second: readonly Readonly<AutoMovieVector3Tuple>[],
  maxSweeps: number,
): number[] | null {
  const sum: number[] = new Array<number>(9).fill(0);
  first.forEach((ray: Readonly<AutoMovieVector3Tuple>, at: number): void => {
    for (let row: number = 0; row < 3; row++)
      for (let column: number = 0; column < 3; column++)
        sum[3 * row + column] = sum[3 * row + column]! + second[at]![row]! * ray[column]!;
  });
  return turnRecoveryMatrix(sum, { maxEntries: 9, maxSweeps, orthogonalityTolerance: 1e-12 });
}
