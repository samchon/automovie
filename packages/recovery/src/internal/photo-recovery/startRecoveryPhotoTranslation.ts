import {
  AutoMovieGeometryMatrix3,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapDesignFit,
} from "../contracts";

import { solveRecoveryMapDesign } from "../camera-sparse-fit/solveRecoveryMapDesign";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Find the shift of a camera of known orientation that brings two or more
 * points closest to their rays.
 *
 * A point `R X + t` lies on the unit ray `r` where `r x (R X + t)` vanishes,
 * which is linear in `t`.
 *
 * @param rays Unit directions in the camera frame.
 * @param points World points paired with the rays.
 * @param weights Weight of each point.
 * @param minimumRatio Least ratio of the singular values of the three shifts.
 * @throws When the rays are too parallel or a point comes to lie behind the camera.
 */
export function startRecoveryPhotoTranslation(
  rotation: readonly number[],
  rays: readonly Readonly<AutoMovieVector3Tuple>[],
  points: readonly Readonly<AutoMovieVector3Tuple>[],
  weights: readonly number[],
  minimumRatio: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps">,
): { translation: AutoMovieVector3Tuple; designRatio: number } {
  const turned: AutoMovieVector3Tuple[] = points.map(
    (point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
      AutoMovieGeometryMatrix3.apply(rotation, point),
  );
  const rows: number[][] = [];
  const right: number[] = [];
  for (const [i, ray] of rays.entries()) {
    const skew: readonly number[] = AutoMovieGeometryMatrix3.skew(ray);
    const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
      ray,
      turned[i]!,
    );
    for (let row: number = 0; row < 3; row++) {
      rows.push(
        [0, 1, 2].map(
          (column: number): number => weights[i]! * skew[3 * row + column]!,
        ),
      );
      right.push(-weights[i]! * across[row]!);
    }
  }
  const fit: IAutoMovieRecoveryMapDesignFit = solveRecoveryMapDesign(
    rows,
    right,
    minimumRatio,
    0,
    budget,
  );
  const translation: AutoMovieVector3Tuple = [
    fit.step[0]!,
    fit.step[1]!,
    fit.step[2]!,
  ];
  for (const [i, ray] of rays.entries())
    if (
      AutoMovieGeometrySolidVector.dot(ray, AutoMovieGeometrySolidVector.add(turned[i]!, translation)) <=
      0
    )
      throw new RecoverySolverRefusal("seed", `camera-location: point ${i} has no positive fitted depth`);
  return { translation, designRatio: fit.designRatio };
}
