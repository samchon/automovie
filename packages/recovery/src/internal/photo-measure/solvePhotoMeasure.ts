import type { IPhotoRow } from "./IPhotoRow";
import type { IPhotoSolution } from "./IPhotoSolution";
import { preparePhotoFamilyMeasure } from "./preparePhotoFamilyMeasure";

/**
 * Least-squares value of one measure from the marked lengths of its family.
 *
 * Photos that show the measure alone give their weighted mean. Otherwise the
 * family's lengths are found together from `length^n = sum |c_k a_k|^n`, and
 * the measure has a value only if the photos separate it from the others.
 *
 * @returns Null where no row shows the measure.
 */
export function solvePhotoMeasure(
  rows: readonly IScaledRow[],
  axis: number,
): IPhotoSolution | "undetermined" | "contradicting" | null {
  return preparePhotoFamilyMeasure(rows)(axis);
}

/** A marked length in millimetres. */
interface IScaledRow {
  readonly row: IPhotoRow;
  readonly view: number;
  readonly length: number;
  readonly corrected: boolean;
}
