import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IPhotoFacePoseModel } from "./IPhotoFacePoseModel";

/**
 * Prepare the weighted least-squares affine camera of a fixed 3D basis.
 *
 * With centred model points Q_i, weights w_i and G = sum w_i Q_i Q_i^T, the 2 by
 * 3 matrix M minimizing sum w_i |M Q_i - q_i|^2 is sum q_i c_i^T with
 * c_i = w_i G^-1 Q_i. The coefficients sum to zero, so uncentred image points
 * give the same M. Scaling every weight leaves c_i unchanged.
 *
 * @throws Error when the basis spans no volume.
 */
export function preparePhotoFacePoseModel(
  basis: readonly (readonly [number, number, number, number, number])[],
): IPhotoFacePoseModel {
  let total: number = 0;
  const centre: [number, number, number] = [0, 0, 0];
  for (const [, weight, x, y, z] of basis) {
    total += weight;
    centre[0] += weight * x;
    centre[1] += weight * y;
    centre[2] += weight * z;
  }
  const points: [number, number, number][] = basis.map((
    [, , x, y, z],
  ): [number, number, number] =>
    [x - centre[0] / total, y - centre[1] / total, z - centre[2] / total]);
  const gram: number[][] = [0, 1, 2].map((r: number): number[] =>
    [0, 1, 2].map((c: number): number =>
      points.reduce(
        (sum: number, point: [number, number, number], i: number): number => sum + basis[i]![1] * point[r]! * point[c]!,
        0,
      ),
    ),
  );
  const solve: ((right: readonly number[]) => number[]) | null = AutoMovieGeometryMath.prepareLinearSystem(
    gram,
  );
  if (solve === null) throw new Error("The pose basis spans no volume.");
  return {
    ids: basis.map(([id]): number => id),
    coefficients: points.map(
      (
        point: [number, number, number],
        i: number,
      ): [number, number, number] => {
        const [a, b, c] = solve(
          point.map((value: number): number => basis[i]![1] * value),
        );
        return [a!, b!, c!];
      },
    ),
  };
}
