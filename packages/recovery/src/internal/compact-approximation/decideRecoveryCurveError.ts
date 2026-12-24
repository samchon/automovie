import type { IRecoveryErrorCell } from "./IRecoveryErrorCell";
import type { IRecoveryErrorVerdict } from "./IRecoveryErrorVerdict";

/**
 * Decide whether an enclosed error stays within a tolerance.
 *
 * A part whose bound is within the tolerance is done, and one point above the
 * tolerance rejects the fit. Every other part is halved, which brings its bound
 * and its points together. No number of samples is chosen: the halving ends by
 * the decision, or where binary64 has no parameter between the ends, and then
 * the fit is rejected.
 *
 * @param cells The parts that cover the interval.
 * @param split Halve a part at the parameter; null rejects the fit.
 */
export function decideRecoveryCurveError<Cell extends IRecoveryErrorCell>(
  cells: readonly Cell[],
  toleranceMm: number,
  split: (cell: Cell, middle: number) => [Cell, Cell] | null,
): IRecoveryErrorVerdict {
  const pending: Cell[] = [...cells];
  const coarse: number[] = [];
  let sample: number = 0,
    bound: number = 0;
  while (pending.length > 0) {
    const cell: Cell = pending.pop()!;
    sample = Math.max(sample, cell.sample);
    if (cell.sample - cell.residual > toleranceMm)
      return { accepted: false, sample, bound, coarse: [] };
    if (cell.bound + cell.residual <= toleranceMm) {
      bound = Math.max(bound, cell.bound + cell.residual);
      continue;
    }
    const middle: number = (cell.start + cell.end) / 2;
    if (cell.residual > 0 && cell.residual >= cell.bound - cell.sample) {
      coarse.push(middle);
      continue;
    }
    const parts: [Cell, Cell] | null =
      middle > cell.start && middle < cell.end ? split(cell, middle) : null;
    if (parts === null) return { accepted: false, sample, bound, coarse: [] };
    pending.push(...parts);
  }
  return { accepted: coarse.length === 0, sample, bound, coarse };
}
