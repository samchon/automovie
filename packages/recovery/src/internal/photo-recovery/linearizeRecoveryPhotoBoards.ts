import type { IRecoveryPhotoBoardDesign } from "./IRecoveryPhotoBoardDesign";
import type { IRecoveryPhotoBoardProjection } from "./IRecoveryPhotoBoardProjection";
import type { IRecoveryPhotoBoardTrial } from "./IRecoveryPhotoBoardTrial";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { projectRecoveryBoardCorner } from "./projectRecoveryBoardCorner";

/**
 * Stack one shared lens block followed by independent six-axis poses. The lens
 * block has one column for every group of parameters that move together.
 *
 * Use one Cauchy weight per pixel pair. The scalar objective is
 * c² log(1 + ‖r‖²/c²) / 2, with the first-order correction applied to
 * residual and derivative alike. Preserve the same support for every retry.
 * https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/corrector.cc
 *
 * @reference [Ceres Solver](https://github.com/ceres-solver/ceres-solver): the
 * correction of a robust loss
 */
export function linearizeRecoveryPhotoBoards(
  trial: IRecoveryPhotoBoardTrial,
  lens: IRecoveryPhotoLens,
  columns: readonly (readonly number[])[],
): IRecoveryPhotoBoardDesign | null {
  const shared: number = columns.length;
  const width: number = shared + 6 * trial.rays.length;
  const rows: number[][] = [];
  const right: number[] = [];
  let at: number = 0;
  const rayGroups = trial.rays;
  for (let index: number = 0; index < rayGroups.length; index++) {
    const group = rayGroups[index]!;
    const poseOffset: number = shared + 6 * index;
    for (let r: number = 0; r < group.length; r++) {
      const p: IRecoveryPhotoBoardProjection | null = projectRecoveryBoardCorner(
        group[r]!,
        lens,
        shared > 0,
      );
      if (p === null) return null;
      const weight: number = 1 / Math.sqrt(1 + trial.residuals[at + 2]!);
      for (let axis: number = 0; axis < 2; axis++) {
        const row: number[] = new Array<number>(width).fill(0);
        const lensAxis = axis === 0 ? p.lens[0] : p.lens[1];
        for (let k: number = 0; k < shared; k++)
          for (const parameter of columns[k]!)
            row[k] = row[k]! + lensAxis[parameter]! * weight;
        const poseAxis = axis === 0 ? p.pose[0] : p.pose[1];
        for (let k: number = 0; k < 6; k++)
          row[poseOffset + k] = poseAxis[k]! * weight;
        rows.push(row);
        right.push(trial.residuals[at + axis]! * weight);
      }
      at += 3;
    }
  }
  return { rows, right };
}
