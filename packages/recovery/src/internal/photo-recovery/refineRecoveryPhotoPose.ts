import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { stepRecoveryMapPose } from "../camera-calibration/stepRecoveryMapPose";
import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryPhotoPoseFit } from "./IRecoveryPhotoPoseFit";
import type { IRecoveryPhotoPoseProblem } from "./IRecoveryPhotoPoseProblem";

/**
 * Fit a camera to the pixels of known points.
 *
 * An exact orientation stays as it is and only the shift moves. An uncertain
 * one adds the turn away from it as three residuals.
 *
 * @param initial A pose with every point in front of the camera.
 * @throws When the pose leaves the numbers or the iterations run out.
 */
export function refineRecoveryPhotoPose(
  initial: IAutoMovieRecoveryMapPose,
  problem: IRecoveryPhotoPoseProblem,
): IRecoveryPhotoPoseFit {
  const { points, pixels, weights, intrinsic, orientation, maxSingularSweeps } = problem;
  const free: number[] = orientation?.weight === null
    ? [3, 4, 5]
    : [0, 1, 2, 3, 4, 5];
  const known: { rotation: readonly number[]; weight: number } | null =
    orientation !== null && orientation.weight !== null
      ? { rotation: orientation.rotation, weight: orientation.weight }
      : null;
  function evaluate(pose: IAutoMovieRecoveryMapPose): IEvaluation | null {
    const rows: number[][] = [];
    const residuals: number[] = [];
    for (const [i, point] of points.entries()) {
      const seen: IAutoMovieRecoveryMapProjection | null = projectRecoveryMapPoint(
        pose,
        point,
        intrinsic,
      );
      if (seen === null) return null;
      for (let axis: number = 0; axis < 2; axis++) {
        rows.push(
          free.map(
            (column: number): number => weights[i]! * seen.cameraJacobian[axis]![column]!,
          ),
        );
        residuals.push(weights[i]! * (seen.pixel[axis]! - pixels[i]![axis]!));
      }
    }
    if (known !== null) {
      // The turn is an eigenvector of its own derivative, so the gradient is exact.
      const turn: number[] = measureTurn(pose.rotation, known.rotation);
      for (let axis: number = 0; axis < 3; axis++) {
        rows.push(
          free.map((column: number): number => (column === axis
            ? known.weight
            : 0)),
        );
        residuals.push(known.weight * turn[axis]!);
      }
    }
    return {
      rows,
      residuals,
      cost: residuals.reduce(
        (sum: number, value: number): number => sum + (value * value) / 2,
        0,
      ),
    };
  }
  const measured: IEvaluation | null = evaluate(initial);
  if (measured === null)
    throw new RecoverySolverRefusal("seed", "camera-location: a point lies behind the first pose");
  // The start has proved that the points hold the camera, so only rounding is left to refuse.
  const floor: number = 8 *
    Number.EPSILON *
    Math.max(measured.rows.length, free.length);
  const fit: IRecoveryLeastSquaresFit<IAutoMovieRecoveryMapPose, IEvaluation> = refineRecoveryLeastSquares(
    initial,
    measured,
    {
      evaluate,
      factor: (
        _: IAutoMovieRecoveryMapPose,
        { rows, residuals }: IEvaluation,
      ): IRecoveryDesignStep =>
        factorRecoveryDesignStep(
          { rows, right: residuals.map((value: number): number => -value) },
          floor,
          { maxSingularSweeps },
        ),
      move: (
        pose: IAutoMovieRecoveryMapPose,
        step: number[],
      ): IAutoMovieRecoveryMapPose => {
        const whole: number[] = [0, 0, 0, 0, 0, 0];
        for (const [k, column] of free.entries()) whole[column] = step[k]!;
        return stepRecoveryMapPose(pose, whole);
      },
    },
    problem.maxIterations,
    RECOVERY_LEAST_SQUARES_RULES,
  );
  if (fit.termination === "nonfinite" || fit.termination === "iteration-budget")
    throw new RecoverySolverRefusal(
      fit.termination === "nonfinite" ? "nonfinite" : "exhausted",
      "camera-location: the fit did not end within its iterations",
    );
  const { rows, residuals, cost }: IEvaluation = fit.evaluation;
  const compact: number[][] = invertNormal(rows, maxSingularSweeps);
  const inverse: number[][] = [0, 1, 2, 3, 4, 5].map((): number[] => [
    0, 0, 0, 0, 0, 0,
  ]);
  for (const [a, row] of free.entries())
    for (
    const [b, column] of
    free.entries()
  )
    inverse[row]![column] =
    compact[a]![b]!;
  return {
    pose: fit.state,
    cost,
    errorsPx: points.map((
      _: Readonly<AutoMovieVector3Tuple>,
      i: number,
    ): number =>
      Math.hypot(residuals[2 * i]!, residuals[2 * i + 1]!) / weights[i]!),
    heldOutErrorsPx: points.map((
      _: Readonly<AutoMovieVector3Tuple>,
      i: number,
    ): number | null => {
      const error: number | null = withhold(
        [rows[2 * i]!, rows[2 * i + 1]!],
        [residuals[2 * i]!, residuals[2 * i + 1]!],
        compact,
        problem.minimumRatio,
      );
      return error === null ? null : error / weights[i]!;
    }),
    inverse,
  };
}

/** `(A^T A)^-1` from the singular values of the column-normalized rows. */
function invertNormal(
  rows: readonly (readonly number[])[],
  maxSweeps: number,
): number[][] {
  const width: number = rows[0]!.length;
  const scales: number[] = Array.from(
    { length: width },
    (_: unknown, k: number): number =>
      Math.hypot(...rows.map((row: readonly number[]): number => row[k]!)),
  );
  const factor: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
    rows.map((row: readonly number[]): number[] =>
      row.map((value: number, k: number): number => value / scales[k]!),
    ),
    maxSweeps,
  );
  return scales.map((first: number, a: number): number[] =>
    scales.map((second: number, b: number): number =>
      factor.singularValues.reduce(
        (sum: number, sigma: number, s: number): number =>
          sum + (factor.rightColumns[s]![a]! / sigma) * (factor.rightColumns[s]![b]! / sigma),
        0,
      ) / first / second),
  );
}

/**
 * Error of one point against the camera that the others fix.
 *
 * With the leverage `H = A_i (A^T A)^-1 A_i^T` of its two rows, leaving it out
 * changes its residual to `(I - H)^-1 r`.
 */
function withhold(
  rows: readonly [readonly number[], readonly number[]],
  residual: readonly [number, number],
  inverse: readonly (readonly number[])[],
  minimumRatio: number,
): number | null {
  function lever(a: readonly number[], b: readonly number[]): number {
    return a.reduce((sum: number, x: number, i: number): number =>
      sum + x * b.reduce((inner: number, y: number, j: number): number => inner + inverse[i]![j]! * y, 0), 0);
  }
  const p: number = 1 - lever(rows[0], rows[0]),
    q: number = -lever(rows[0], rows[1]),
    s: number = 1 - lever(rows[1], rows[1]);
  // The smaller eigenvalue is the share of the point's own direction that others hold.
  const least: number = (p + s) / 2 - Math.hypot((p - s) / 2, q);
  if (least <= Math.max(minimumRatio * minimumRatio, 64 * Number.EPSILON))
    return null;
  const determinant: number = p * s - q * q;
  return Math.hypot(
    (s * residual[0] - q * residual[1]) / determinant,
    (p * residual[1] - q * residual[0]) / determinant,
  );
}

/** The turn in radians about the camera axes that leads from `known` to `rotation`. */
function measureTurn(
  rotation: readonly number[],
  known: readonly number[],
): number[] {
  const m: readonly number[] = AutoMovieGeometryMatrix3.multiply(
    rotation,
    AutoMovieGeometryMatrix3.transpose(known),
  );
  const axis: number[] = [
    (m[7]! - m[5]!) / 2,
    (m[2]! - m[6]!) / 2,
    (m[3]! - m[1]!) / 2,
  ];
  const sine: number = Math.hypot(...axis);
  const angle: number = Math.atan2(sine, (m[0]! + m[4]! + m[8]! - 1) / 2);
  return axis.map((value: number): number => (sine === 0
    ? value
    : (value / sine) * angle));
}

interface IEvaluation {
  readonly rows: number[][];
  readonly residuals: number[];
  readonly cost: number;
}
