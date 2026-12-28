import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieQrDesignReduction,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import type { IRecoveryDesignDirection } from "../least-squares/IRecoveryDesignDirection";
import type { IRecoveryLeastSquaresStep } from "../least-squares/IRecoveryLeastSquaresStep";
import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { reduceRecoveryDesign } from "../least-squares/reduceRecoveryDesign";
import { solveRecoveryDampedStep } from "../least-squares/solveRecoveryDampedStep";
import type { IPhotoFitDesign } from "./IPhotoFitDesign";
import type { IPhotoFitEvaluation } from "./IPhotoFitEvaluation";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import type { IPhotoFitState } from "./IPhotoFitState";
import { differentiatePhotoFit } from "./differentiatePhotoFit";

/**
 * Linearize the differences at one trial.
 *
 * A parameter at a limit is held while the slope pushes it outward. A direction
 * whose singular value is below half the digits of the largest one is
 * undetermined: a derivative by differences cannot tell it from zero. The step
 * leaves such a direction alone.
 */
export function factorPhotoFit(
  problem: IPhotoFitProblem,
  state: IPhotoFitState,
  evaluation: IPhotoFitEvaluation,
): IPhotoFitDesign {
  const { residuals, weights } = evaluation;
  const unresolvedCameras: number[] = [];
  const columns: number[][] = differentiatePhotoFit(problem, state, evaluation, unresolvedCameras);
  const width: number = columns.length;
  const scales: number[] = [];
  const held: boolean[] = [];
  let gradient: number = 0;
  for (const [j, column] of columns.entries()) {
    for (const [i, weight] of weights.entries())
      column[i] =
      column[i]! * weight;
    const scale: number = AutoMovieGeometryMath.norm(column);
    const slope: number = scale > 0
      ? column.reduce(
          (sum: number, value: number, i: number): number => sum + (value / scale) * residuals[i]! * weights[i]!,
          0,
        )
      : 0;
    const { minimum, maximum } = problem.model.parameters[j] ?? {};
    const value: number | undefined = state.values[j];
    const stopped: boolean = value !== undefined &&
      ((slope > 0 &&
      value === minimum) ||
      (slope < 0 &&
      value === maximum));
    scales.push(scale);
    held.push(stopped);
    if (!stopped) gradient = Math.max(gradient, Math.abs(slope));
  }
  const active: number[] = columns.flatMap(
    (_: number[], j: number): number[] => (scales[j]! > 0 && !held[j] ? [j] : []),
  );
  const rows: number[][] = residuals.map((_: number, i: number): number[] =>
    active.map((j: number): number => columns[j]![i]! / scales[j]!),
  );
  const right: number[] = residuals.map(
    (value: number, i: number): number => -value * weights[i]!,
  );
  while (rows.length < active.length) {
    rows.push(active.map((): number => 0));
    right.push(0);
  }
  // Only the accepted design is described. Keep its active columns
  // compact until that read, excluding priors and padding throughout.
  const observations: number = residuals.length - problem.prior.length;
  const directions: IRecoveryDesignDirection[] = [];
  if (active.length > 0) {
    const small: IAutoMovieQrDesignReduction | null = rows.length >= 2 * active.length
      ? reduceRecoveryDesign(rows, right)
      : null;
    const target: readonly number[] = small?.right ?? right;
    const factors: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
      small?.rows ?? rows,
      SWEEPS,
    );
    const least: number = factors.singularValues[0]! *
      Math.sqrt(Number.EPSILON);
    for (const [k, sigma] of factors.singularValues.entries()) {
      const singular: number = sigma > least ? sigma : 0;
      directions.push({
        vector: spread(factors.rightColumns[k]!, active, width),
        singular,
        pull: singular > 0
          ? factors.leftColumns[k]!.reduce(
              (sum: number, value: number, i: number): number => sum + value * target[i]!,
              0,
            )
          : 0,
      });
    }
  }
  for (let j: number = 0; j < width; j++)
    if (scales[j] === 0)
      directions.push({ vector: spread([1], [j], width), singular: 0, pull: 0 });
  function solve(damping: number): IRecoveryLeastSquaresStep<number[]> {
    return solveRecoveryDampedStep(directions, scales, damping);
  }
  return {
    gradient,
    solve,
    unresolvedCameras,
    held,
    scales,
    directions,
    get observed(): readonly (readonly number[])[] {
      const data = rows.slice(0, observations);
      return active.length === width
        ? data
        : data.map((row) => spread(row, active, width));
    },
  };
}

/**
 * Passes of the singular value decomposition, `NSWEEP` of LAPACK's `dgesvj`.
 *
 * @reference [LAPACK](https://github.com/Reference-LAPACK/lapack): the number of sweeps
 */
const SWEEPS: number = 30;

/** Place the entries of the active unknowns among all of them. */
function spread(
  values: readonly number[],
  active: readonly number[],
  width: number,
): number[] {
  const result: number[] = new Array<number>(width).fill(0);
  for (const [k, j] of active.entries()) result[j] = values[k]!;
  return result;
}
