import { AutoMovieGeometryMath, AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryScenePointEvaluation,
  IAutoMovieRecoverySceneTriangulation,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { evaluateRecoveryScenePoint } from "../camera-scene/evaluateRecoveryScenePoint";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/** Triangulate a track from observations in already registered views. */
export function triangulateRecoverySceneTrack(
  observations: readonly IAutoMovieRecoveryMapObservation[],
  poses: readonly (IAutoMovieRecoveryMapPose | null)[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
): IAutoMovieRecoverySceneTriangulation {
  if (
    observations.length < 2 ||
    observations.length * 8 > budget.maxLinearEntries ||
    new Set(
      observations.map(
        (observation: IAutoMovieRecoveryMapObservation): number =>
          observation.viewIndex,
      ),
    ).size !== observations.length
  )
    return {
      point: null,
      reasons: ["insufficient-distinct-point-observations"],
    };
  const rows: number[][] = [];
  for (const observation of observations) {
    const pose: IAutoMovieRecoveryMapPose | null | undefined =
      poses[observation.viewIndex];
    const chart: IAutoMovieRecoveryCameraChartCreation.IResult | undefined =
      charts[observation.viewIndex];
    if (!pose || !chart)
      return { point: null, reasons: ["unregistered-point-observation"] };
    const ray: [number, number, number] = AutoMovieGeometryMatrix3.apply(
      chart.inverse,
      [...observation.pixel, 1],
    );
    for (let axis: number = 0; axis < 2; axis++)
      rows.push([
        ...Array.from(
          { length: 3 },
          (_: unknown, column: number): number =>
            (ray[axis]! / ray[2]) * pose.rotation[6 + column]! -
            pose.rotation[3 * axis + column]!,
        ),
        (ray[axis]! / ray[2]) * pose.translation[2] - pose.translation[axis]!,
      ]);
  }
  let factors: IAutoMovieSingularDecomposition;
  try {
    factors = AutoMovieGeometryMath.decomposeSingularMatrix(rows, {
      maxEntries: budget.maxLinearEntries,
      maxSweeps: budget.maxSingularSweeps,
      orthogonalityTolerance: 1e-12,
    });
  } catch (error: unknown) {
    const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(error);
    if (refusal === null) throw error;
    return {
      point: null,
      reasons: [`point-design-refusal: ${refusal.message}`],
    };
  }
  if (
    factors.singularValues[2]! / factors.singularValues[0]! <
      policy.minimumDesignSingularRatio ||
    factors.singularValues[3]! / factors.singularValues[2]! >
      policy.maximumDltNullRatio
  )
    return { point: null, reasons: ["unresolved-point-design"] };
  const homogeneous: number[] = factors.rightColumns[3]!;
  if (homogeneous[3] === 0)
    return { point: null, reasons: ["point-at-infinity"] };
  const point: [number, number, number] = [
    homogeneous[0]! / homogeneous[3]!,
    homogeneous[1]! / homogeneous[3]!,
    homogeneous[2]! / homogeneous[3]!,
  ];
  // A near-zero homogeneous weight overflows the point it divides.
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (point.some((value: number): boolean => Math.abs(value) === Infinity))
    return { point: null, reasons: ["overflowed-point"] };
  const measured: IAutoMovieRecoveryScenePointEvaluation =
    evaluateRecoveryScenePoint(point, observations, poses, charts, policy);
  return {
    point: measured.accepted ? point : null,
    reasons: measured.reasons,
  };
}
