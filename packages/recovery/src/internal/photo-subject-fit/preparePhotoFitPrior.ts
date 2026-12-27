import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";

/**
 * Turn the prior into rows of unit deviation.
 *
 * For a covariance `L L^T` the rows are those of `L^-1`.
 *
 * @returns Null when the covariance is not that of any population.
 */
export function preparePhotoFitPrior(
  { parameters, priorCovariance }: IPhotoSubjectModel,
): IPhotoFitProblem["prior"] | null {
  const known: number[] = parameters.flatMap(
    (item: IPhotoSubjectModel.IParameter, j: number): number[] => (item.prior
      ? [j]
      : []),
  );
  const covariance: readonly (readonly number[])[] = priorCovariance ?? known.map((
    j: number,
  ): number[] =>
    known.map((k: number): number => (k === j ? (parameters[j]!.prior!.deviation * parameters[j]!.prior!.deviation) : 0)));
  if (
    covariance.length !== known.length ||
    covariance.some((
    row: readonly number[],
  ): boolean => row.length !== known.length)
  )
    return null;
  const root: number[][] = [];
  const inverse: number[][] = [];
  for (let i: number = 0; i < known.length; i++) {
    const row: number[] = [];
    for (let k: number = 0; k <= i; k++) {
      let value: number = covariance[i]![k]!;
      // Variances of opposite sign give the pair no bound and fail the acceptance.
      const paired: boolean = Math.abs(value - covariance[k]![i]!) <=
        known.length * Number.EPSILON * Math.sqrt(covariance[i]![i]! * covariance[k]![k]!);
      if (!paired) return null;
      for (let s: number = 0; s < k; s++)
        value -= row[s]! * (root[k] ??
        row)[s]!;
      // A pivot that overflowed fails the acceptance.
      const definite: boolean = value > 0 && value < Infinity;
      if (k === i && !definite) return null;
      row.push(k === i ? Math.sqrt(value) : value / root[k]![k]!);
    }
    root.push(row);
    const solved: number[] = known.map((_: number, c: number): number => {
      let value: number = c === i ? 1 : 0;
      for (let s: number = 0; s < i; s++) value -= row[s]! * inverse[s]![c]!;
      return value / row[i]!;
    });
    inverse.push(solved);
  }
  return inverse.map((solved: number[]): { row: number[]; right: number } => {
    const row: number[] = parameters.map((): number => 0);
    let right: number = 0;
    for (const [c, j] of known.entries()) {
      row[j] = solved[c]!;
      right += solved[c]! * parameters[j]!.prior!.mean;
    }
    return { row, right };
  });
}
