import type { IHumanInteractionMeshStepRow } from "./IHumanInteractionMeshStepRow";
import { humanInteractionMeshStepDot } from "./humanInteractionMeshStepDot";

/*
 * Weight a unit barrier to balance the starting deformation gradient.
 * Parameter size: The coordinate dimension.
 * Parameter rows: Sparse energy terms before multiplying their barrier rows.
 * Parameter first: The first barrier term in those rows.
 * Returns: The scalar minimising the combined gradient norm.
 */
export function balanceHumanInteractionMeshStep(
  size: number,
  rows: readonly IHumanInteractionMeshStepRow[],
  first: number,
): number {
  const elastic: Float64Array = new Float64Array(size);
  const barrier: Float64Array = new Float64Array(size);
  for (let i: number = 0; i < rows.length; i++) {
    const row: IHumanInteractionMeshStepRow = rows[i]!;
    const to: Float64Array = i < first ? elastic : barrier;
    for (let j: number = 0; j < row.index.length; j++)
      to[row.index[j]!]! += row.slope * row.coef[j]!;
  }
  const squared: number = humanInteractionMeshStepDot(barrier, barrier);
  return squared === 0 ? 0 : -humanInteractionMeshStepDot(barrier, elastic) / squared;
}
