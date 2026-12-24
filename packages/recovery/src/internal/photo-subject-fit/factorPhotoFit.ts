import type {
  IAutoMovieQrDesignReduction,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import type { IRecoveryLeastSquaresStep } from "../least-squares/IRecoveryLeastSquaresStep";
import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import { reduceRecoveryDesign } from "../least-squares/reduceRecoveryDesign";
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
  const columns: number[][] = differentiatePhotoFit(problem, state, evaluation);
  const width: number = columns.length;
  const scales: number[] = [];
  const held: boolean[] = [];
  let gradient: number = 0;
  for (const [j, column] of columns.entries()) {
    for (const [i, weight] of weights.entries())
      column[i] =
      column[i]! * weight;
    const scale: number = Math.hypot(...column);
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
  const observed: number[][] = rows.slice(0, residuals.length - problem.prior.length)
    .map((row: number[]): number[] => spread(row, active, width));
  const directions: { vector: number[]; singular: number }[] = [];
  const pulls: number[] = [];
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
      });
      pulls.push(
        singular > 0
          ? factors.leftColumns[k]!.reduce(
              (sum: number, value: number, i: number): number => sum + value * target[i]!,
              0,
            )
          : 0,
      );
    }
  }
  for (let j: number = 0; j < width; j++)
    if (scales[j] === 0) {
      directions.push({ vector: spread([1], [j], width), singular: 0 });
      pulls.push(0);
    }
  function solve(damping: number): IRecoveryLeastSquaresStep<number[]> {
    const step: number[] = new Array<number>(width).fill(0);
    let length: number = 0;
    let predicted: number = 0;
    for (const [k, { vector, singular }] of directions.entries()) {
      if (singular === 0) continue;
      const coefficient: number = pulls[k]! *
        (singular /
        (singular * singular +
        damping));
      const change: number = singular * coefficient;
      length = Math.hypot(length, coefficient);
      predicted += change * (pulls[k]! - change / 2);
      for (const [j, value] of vector.entries())
        if (scales[j]! > 0)
        step[j] = step[j]! + (coefficient *
        value) / scales[j]!;
    }
    return { step, length, predicted };
  }
  return { gradient, solve, held, scales, directions, observed };
}

/**
 * Passes of the singular value decomposition, `NSWEEP` of LAPACK's `dgesvj`.
 *
 * https://github.com/Reference-LAPACK/lapack/blob/5337c64e638212e4277ce2a7be83104e82d22e9c/SRC/dgesvj.f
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
