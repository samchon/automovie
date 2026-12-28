import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMetaball } from "@automovie/interface";

import type { IRecoveryLeastSquaresModel } from "../least-squares/IRecoveryLeastSquaresModel";
import type { IRecoveryLeastSquaresStep } from "../least-squares/IRecoveryLeastSquaresStep";
import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballObjective } from "./IMetaballObjective";
import { METABALL_HARDNESS_PRIOR_WEIGHT } from "./METABALL_HARDNESS_PRIOR_WEIGHT";
import { differentiateMetaballDistance } from "./differentiateMetaballDistance";
import { shiftMetaballHardness } from "./shiftMetaballHardness";

/**
 * Linearize the distances by the unknowns of the freed balls.
 *
 * A sample only couples the balls that act on it, so the normal matrix is
 * summed over those. Its columns are brought to unit length before it is
 * damped. An unknown that acts on no sample keeps its value.
 *
 * @param free Indices of the balls that may change, five unknowns each, or
 *   four under a stated hardness.
 */
export function factorMetaballField(
  balls: readonly IAutoMovieMetaball.IBall[],
  free: readonly number[],
  evaluation: IMetaballEvaluation,
  objective: IMetaballObjective,
  baseline?: IMetaballEvaluation,
): IRecoveryLeastSquaresModel<number[]> {
  const { probes, tolerance, hardness }: IMetaballObjective = objective;
  const size: number = hardness === null ? 5 : 4;
  const width: number = size * free.length;
  const matrix: number[][] = Array.from({ length: width }, (): number[] =>
    new Array<number>(width).fill(0),
  );
  const right: number[] = new Array<number>(width).fill(0);
  for (const [at, probe] of probes.entries()) {
    // Only measurements certified outside every moving support are shared.
    if (evaluation.distances[at] === baseline?.distances[at]) continue;
    const { centroid, weight } = probe;
    const scale: number = Math.sqrt(probes.length * weight) / tolerance;
    const residual: number = scale * evaluation.distances[at]!.value;
    const columns: number[] = [];
    const slopes: number[] = [];
    for (const [order, index] of free.entries()) {
      const row: number[] | null = differentiateMetaballDistance(
        evaluation.distances[at]!,
        index,
        balls[index]!,
        centroid,
      );
      if (row === null) continue;
      for (let k: number = 0; k < size; ++k) {
        columns.push(size * order + k);
        slopes.push(scale * row[k]!);
      }
    }
    for (let i: number = 0; i < columns.length; ++i) {
      const target: number[] = matrix[columns[i]!]!;
      const slope: number = slopes[i]!;
      right[columns[i]!] = right[columns[i]!]! - slope * residual;
      for (let j: number = 0; j < columns.length; ++j)
        target[columns[j]!] = target[columns[j]!]! + slope * slopes[j]!;
    }
  }
  if (hardness === null)
    for (const [order, index] of free.entries()) {
      const k: number = size * order + 4;
      matrix[k]![k] = matrix[k]![k]! + METABALL_HARDNESS_PRIOR_WEIGHT;
      right[k] =
        right[k]! -
        METABALL_HARDNESS_PRIOR_WEIGHT *
          shiftMetaballHardness(balls[index]!.strength);
    }
  const lengths: number[] = matrix.map((row: number[], i: number): number =>
    Math.sqrt(row[i]!) || 1,
  );
  const normal: number[][] = matrix.map((row: number[], i: number): number[] =>
    row.map((value: number, j: number): number =>
      i === j ? 1 : value / lengths[i]! / lengths[j]!,
    ),
  );
  const target: number[] = right.map(
    (value: number, i: number): number => value / lengths[i]!,
  );
  function solve(damping: number): IRecoveryLeastSquaresStep<number[]> {
    const step: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
      normal.map((row: number[], i: number): number[] =>
        row.map((value: number, j: number): number => (i === j
          ? 1 + damping
          : value)),
      ),
      target,
    );
    // Without a pivot the step is refused, and the refinement damps it more.
    if (step === null)
      return { step: new Array<number>(width).fill(0), length: 1, predicted: 0 };
    // With (H + s) z = b, the model decreases by b.z - z.Hz / 2 = (b.z + s z.z) / 2.
    let along: number = 0;
    let square: number = 0;
    for (let i: number = 0; i < width; ++i) {
      along += target[i]! * step[i]!;
      square += step[i]! * step[i]!;
    }
    return {
      step: step.map((value: number, i: number): number => value / lengths[i]!),
      length: Math.sqrt(square),
      predicted: (along + damping * square) / 2,
    };
  }
  return {
    gradient: target.reduce(
      (most: number, value: number): number => Math.max(most, Math.abs(value)),
      0,
    ),
    solve,
  };
}
