import {
  AutoMovieGeometryDenseLinearAlgebraOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionDesign,
} from "../contracts";

import { rotateRecoveryCameraFrame } from "../camera-calibration/rotateRecoveryCameraFrame";
import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresStep } from "../least-squares/IRecoveryLeastSquaresStep";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { solveRecoveryThreePointPose } from "./solveRecoveryThreePointPose";
import { turnRecoveryMatrix } from "./turnRecoveryMatrix";

/**
 * Find the camera poses that bring three or more world points closest to their
 * rays.
 *
 * The distance of a point from its ray is linear in the rotation and the
 * translation. The best translation is therefore a linear function of the
 * rotation, and what remains is `|M r|^2` over the nine entries `r` of a
 * rotation. As in the method of Terzakis and Lourakis, the singular vectors of
 * `M`, in both signs and turned into the nearest rotations, are the starts of a
 * local search on the rotations. The poses of the widest triangle among the
 * points are further starts, which few or exact points need. Each of them is
 * followed to its minimum or to one already found, since a flat or distant set
 * can have two. No arrangement of
 * the points is assumed: a set that leaves a turn open, such as points on one
 * line, is refused by the rank at the minimum.
 *
 * @param rays Unit directions in the camera frame.
 * @param points World points paired with the rays.
 * @param minimumRatio Least ratio of the singular values of the three turns.
 * @returns The best minimum with every point in front along its ray, the other
 *   ones, and the number of starts that reached none.
 * @throws When the points leave the pose open, none has all points in front, or
 *   no search ended within its budget.
 * @see https://doi.org/10.1007/978-3-030-58452-8_28
 */
export function solveRecoveryPointPose(
  rays: readonly Readonly<AutoMovieVector3Tuple>[],
  points: readonly Readonly<AutoMovieVector3Tuple>[],
  minimumRatio: number,
  budget: Pick<IAutoMovieRecoveryCameraMapBudget, "maxSingularSweeps" | "maxRefinementIterations">,
): IAutoMovieRecoveryResectionDesign {
  const count: number = points.length;
  if (count < 3)
    throw new RecoverySolverRefusal("missingEvidence", "camera-resection: at least three points required");
  const { maxSingularSweeps } = budget;
  const centre: number[] = [0, 1, 2].map((k: number): number =>
    points.reduce(
      (sum: number, point: Readonly<AutoMovieVector3Tuple>): number => sum + point[k]! / count,
      0,
    ),
  );
  const radius: number = Math.sqrt(
    points.reduce(
      (sum: number, point: Readonly<AutoMovieVector3Tuple>): number => {
        const distance: number = AutoMovieGeometryMath.hypot(
          point[0] - centre[0]!,
          point[1] - centre[1]!,
          point[2] - centre[2]!,
        );
        return sum + (distance * distance) / count;
      },
      0,
    ),
  );
  if (radius <= 0)
    throw new RecoverySolverRefusal("singular", "camera-resection: all points are one");
  const local: number[][] = points.map(
    (point: Readonly<AutoMovieVector3Tuple>): number[] =>
      point.map(
        (value: number, k: number): number => (value - centre[k]!) / radius,
      ),
  );
  // Q = I - f f^T takes the part of a vector across the ray f.
  const across: number[][] = rays.map((
    f: Readonly<AutoMovieVector3Tuple>,
  ): number[] =>
    Array.from({ length: 9 }, (_: unknown, at: number): number => {
      const row: number = Math.floor(at / 3),
        column: number = at % 3;
      return (row === column ? 1 : 0) - f[row]! * f[column]!;
    }),
  );
  const whole: number[][] = [0, 1, 2].map((row: number): number[] =>
    [0, 1, 2].map((column: number): number =>
      across.reduce(
        (sum: number, q: number[]): number => sum + q[3 * row + column]!,
        0,
      ),
    ),
  );
  const pull: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
    whole,
    maxSingularSweeps,
  );
  if (pull.numericalRank !== 3)
    throw new RecoverySolverRefusal("singular", "camera-resection: parallel rays leave the distance open");
  // t = P r minimizes the distances for the rotation r.
  const shift: number[][] = [0, 1, 2].map((): number[] =>
    new Array<number>(9).fill(0),
  );
  for (let i: number = 0; i < count; i++)
    for (let k: number = 0; k < 3; k++) {
      const column: number[] = [0, 1, 2].map(
        (row: number): number => across[i]![3 * row + k]!,
      );
      for (let row: number = 0; row < 3; row++) {
        let solved: number = 0;
        for (let s: number = 0; s < 3; s++)
          solved +=
            (pull.rightColumns[s]![row]! *
              pull.leftColumns[s]!.reduce((
                sum: number,
                value: number,
                j: number,
              ): number => sum + value * column[j]!, 0)) /
            pull.singularValues[s]!;
        for (let j: number = 0; j < 3; j++)
          shift[row]![3 * k +
          j] = shift[row]![3 * k +
          j]! - solved * local[i]![j]!;
      }
    }
  const design: number[][] = [];
  for (let i: number = 0; i < count; i++)
    for (let row: number = 0; row < 3; row++)
      design.push(
        Array.from({ length: 9 }, (_: unknown, at: number): number => {
          const k: number = Math.floor(at / 3);
          let value: number = across[i]![3 * row + k]! * local[i]![at % 3]!;
          for (let j: number = 0; j < 3; j++)
            value += across[i]![3 * row + j]! * shift[j]![at]!;
          return value;
        }),
      );
  const factors: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
    design,
    maxSingularSweeps,
  );

  /** The coordinates of `M r` in its left singular vectors. */
  function project(rotation: readonly number[]): number[] {
    return factors.singularValues.map(
      (sigma: number, k: number): number =>
        sigma * factors.rightColumns[k]!.reduce((
          sum: number,
          value: number,
          i: number,
        ): number => sum + value * rotation[i]!, 0),
    );
  }
  function evaluate(rotation: number[]): IEvaluation {
    const residual: number[] = project(rotation);
    return {
      residual,
      cost: residual.reduce(
        (sum: number, value: number): number => sum + (value * value) / 2,
        0,
      ),
    };
  }
  const found: IAutoMovieRecoveryResectionDesign.IMinimum[] = [];
  // Only identical starts have identical damping histories. A nearby trial
  // can still cross a basin boundary or put a point behind the camera.
  const completed: number[][] = [];
  let refusal: RecoverySolverRefusal | null = null;
  let unfinishedSearches: number = 0;
  const triangle: number[] = spanRecoveryTriangle(points);
  const starts: (number[] | null)[] = [
    ...solveRecoveryThreePointPose(
      triangle.map((i: number): Readonly<AutoMovieVector3Tuple> => rays[i]!),
      triangle.map((i: number): Readonly<AutoMovieVector3Tuple> => points[i]!),
    ).map(({ rotation }: IAutoMovieRecoveryMapPose): number[] => rotation),
    ...factors.rightColumns.flatMap((
      column: readonly number[],
    ): (number[] | null)[] =>
      [1, -1].map((sign: number): number[] | null =>
        turnRecoveryMatrix(column.map((value: number): number => sign * value), maxSingularSweeps),
      ),
    ),
  ];
  if (starts.every((start: number[] | null): boolean => start === null))
    throw new RecoverySolverRefusal("singular", "camera-resection: the points fix fewer than two directions");
  for (const initial of starts) {
    if (initial === null) continue;
    if (completed.some((start: number[]): boolean =>
      start.every((value: number, at: number): boolean => Object.is(value, initial[at])),
    )) continue;
    let designRatio: number = 0;
    let fit: IRecoveryLeastSquaresFit<number[], IEvaluation>;
    try {
      fit = refineRecoveryLeastSquares<number[], IEvaluation, number[]>(
        initial,
        evaluate(initial),
        {
          evaluate,
          factor: (
            rotation: number[],
            { residual }: IEvaluation,
          ): IRecoveryDesignStep => {
            const columns: number[][] = [0, 1, 2].map((
              axis: number,
            ): number[] => {
              const turn: number[] = AutoMovieGeometryMatrix3.skew([0, 1, 2].map((
                k: number,
              ): number => (k === axis ? 1 : 0)));
              return project(AutoMovieGeometryMatrix3.multiply(turn, rotation));
            });
            const step: IRecoveryDesignStep = factorRecoveryDesignStep(
              {
                rows: residual.map((_: number, k: number): number[] => columns.map((
                  column: number[],
                ): number => column[k]!)),
                right: residual.map((value: number): number => -value),
              },
              minimumRatio,
              budget,
            );
            designRatio = step.designRatio;
            // Near a minimum with nonzero residuals the curvature of the turn
            // persists. Gauss-Newton alone can approach it only linearly.
            // For a left turn w, [w]^2 R = (w w^T - |w|^2 I) R, so the
            // missing Hessian term is sym(P) - tr(P) I for P = (M^T r) R^T.
            const adjoint: number[] = rotation.map((
              _: number,
              i: number,
            ): number =>
              residual.reduce((sum: number, r: number, k: number): number =>
                sum + r * factors.singularValues[k]! * factors.rightColumns[k]![i]!, 0),
            );
            const p: number[] = AutoMovieGeometryMatrix3.multiply(
              adjoint, AutoMovieGeometryMatrix3.transpose(rotation),
            );
            const trace: number = p[0]! + p[4]! + p[8]!;
            function dot(a: number[], b: number[]): number {
              return a.reduce((sum: number, x: number, i: number): number => sum + x * b[i]!, 0);
            }
            const right: number[] = columns.map((column: number[]): number => -dot(column, residual));
            const diagonal: number[] = columns.map((column: number[]): number => dot(column, column));
            const hessian: number[][] = columns.map((
              a: number[],
              i: number,
            ): number[] =>
              columns.map((b: number[], j: number): number =>
                (i === j ? diagonal[i]! - trace : dot(a, b)) + (p[3 * i + j]! + p[3 * j + i]!) / 2,
              ),
            );
            function solve(
              damping: number,
            ): IRecoveryLeastSquaresStep<number[]> {
              const turn = AutoMovieGeometryDenseLinearAlgebraOperations.prepareDenseCholesky(
                hessian,
                diagonal.map((value: number): number => value * damping),
              );
              // Outside a convex basin use the rank-checked Gauss-Newton model.
              if (turn === null) return step.solve(damping);
              const delta: number[] = turn(right);
              const squared: number = delta.reduce((
                sum: number,
                x: number,
                i: number,
              ): number =>
                sum + x * x * diagonal[i]!, 0);
              return {
                step: delta,
                length: Math.sqrt(squared),
                predicted: (dot(delta, right) + damping * squared) / 2,
              };
            }
            return { ...step, solve };
          },
          move: rotateRecoveryCameraFrame,
        },
        budget.maxRefinementIterations,
        // The last step is taken as far as binary64 lowers the distances.
        { ...RECOVERY_LEAST_SQUARES_RULES, cost: Number.EPSILON },
      );
    } catch (error: unknown) {
      const stopped: RecoverySolverRefusal | null = readRecoverySolverRefusal(
        error,
      );
      if (stopped === null) throw error;
      refusal = stopped;
      unfinishedSearches++;
      continue;
    }
    if (
      fit.termination === "nonfinite" ||
      fit.termination === "iteration-budget"
    ) {
      refusal =
        fit.termination === "nonfinite"
          ? new RecoverySolverRefusal("nonfinite", "camera-resection: a search left the range of the numbers")
          : new RecoverySolverRefusal("exhausted", "camera-resection: a search did not end within its budget");
      unfinishedSearches++;
      continue;
    }
    const rotation: number[] = fit.state;
    completed.push(initial);
    const moved: number[] = shift.map(
      (row: number[]): number => radius * row.reduce((
        sum: number,
        value: number,
        i: number,
      ): number => sum + value * rotation[i]!, 0),
    );
    const turned: number[] = AutoMovieGeometryMatrix3.apply(rotation, centre);
    const pose: IAutoMovieRecoveryMapPose = {
      rotation,
      translation: [
        moved[0]! - turned[0]!,
        moved[1]! - turned[1]!,
        moved[2]! - turned[2]!,
      ],
    };
    const front: boolean = points.every((
      point: Readonly<AutoMovieVector3Tuple>,
      i: number,
    ): boolean => {
      const at: number[] = AutoMovieGeometryMatrix3.apply(rotation, point);
      return at.reduce((sum: number, value: number, k: number): number => sum + (value + pose.translation[k]!) * rays[i]![k]!, 0) > 0;
    });
    if (!front) continue;
    // Merge repeated solutions only after both poses have passed cheirality.
    if (found.some(({ pose: other }): boolean => {
      let distance: number = 0;
      for (let i: number = 0; i < rotation.length; i++)
        distance = AutoMovieGeometryMath.hypot(distance, rotation[i]! - other.rotation[i]!);
      return distance <= Math.sqrt(RECOVERY_LEAST_SQUARES_RULES.step);
    })) continue;
    found.push({
      pose,
      designRatio,
      rayError: radius * Math.sqrt((2 * fit.evaluation.cost) / count),
    });
  }
  const [best, ...alternatives]: IAutoMovieRecoveryResectionDesign.IMinimum[] = found.sort(
    (
      a: IAutoMovieRecoveryResectionDesign.IMinimum,
      b: IAutoMovieRecoveryResectionDesign.IMinimum,
    ): number => a.rayError - b.rayError,
  );
  if (best === undefined)
    throw refusal ??
      new RecoverySolverRefusal("singular", "camera-resection: no pose has every point in front of the camera");
  return { ...best, alternatives, unfinishedSearches };
}

/** Three points far apart: a far pair and the point that spans most with it. */
function spanRecoveryTriangle(
  points: readonly Readonly<AutoMovieVector3Tuple>[],
): number[] {
  const { cross, dot, sub } = AutoMovieGeometrySolidVector;
  /** The index of the largest value over all points. */
  function select(
    measure: (point: Readonly<AutoMovieVector3Tuple>) => AutoMovieVector3Tuple,
  ): number {
    let best: number = 0,
      largest: number = -1;
    points.forEach(
      (point: Readonly<AutoMovieVector3Tuple>, i: number): void => {
        const value: AutoMovieVector3Tuple = measure(point);
        if (dot(value, value) > largest) {
          largest = dot(value, value);
          best = i;
        }
      },
    );
    return best;
  }
  const first: number = select(
    (point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
      sub(point, points[0]!),
  );
  const second: number = select(
    (point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
      sub(point, points[first]!),
  );
  const side: AutoMovieVector3Tuple = sub(points[second]!, points[first]!);
  return [
    first,
    second,
    select((point: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
      cross(side, sub(point, points[first]!)),
    ),
  ];
}

interface IEvaluation {
  readonly residual: number[];
  readonly cost: number;
}
