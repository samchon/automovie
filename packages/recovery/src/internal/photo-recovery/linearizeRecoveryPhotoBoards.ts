import type { IRecoveryPhotoBoardDesign } from "./IRecoveryPhotoBoardDesign";
import type { IRecoveryPhotoBoardProjection } from "./IRecoveryPhotoBoardProjection";
import type { IRecoveryPhotoBoardTrial } from "./IRecoveryPhotoBoardTrial";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { projectRecoveryBoardCorner } from "./projectRecoveryBoardCorner";

/**
 * Stack one shared lens block followed by independent six-axis poses.
 *
 * Use one Cauchy weight per pixel pair. The scalar objective is
 * c² log(1 + ‖r‖²/c²) / 2, with the first-order correction applied to
 * residual and derivative alike. Preserve the same support for every retry.
 * https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/corrector.cc
 */
export function linearizeRecoveryPhotoBoards(
  trial: IRecoveryPhotoBoardTrial,
  lens: IRecoveryPhotoLens,
  freeLens: boolean,
): IRecoveryPhotoBoardDesign | null {
  const shared: number = freeLens ? (lens.distortion === null ? 5 : 9) : 0;
  const width: number = shared + 6 * trial.rays.length;
  const rows: number[][] = [];
  const right: number[] = [];
  let at: number = 0;
  for (const [index, group] of trial.rays.entries())
    for (const ray of group) {
      const p: IRecoveryPhotoBoardProjection | null = projectRecoveryBoardCorner(
        ray,
        lens,
        freeLens,
      );
      if (p === null) return null;
      const weight: number = 1 / Math.sqrt(1 + trial.residuals[at + 2]!);
      for (const axis of [0, 1] as const) {
        const row: number[] = new Array<number>(width).fill(0);
        for (let k: number = 0; k < shared; k++)
          row[k] = p.lens[axis][k]! * weight;
        for (let k: number = 0; k < 6; k++)
          row[shared +
          6 * index +
          k] = p.pose[axis][k]! * weight;
        rows.push(row);
        right.push(trial.residuals[at + axis]! * weight);
      }
      at += 3;
    }
  return { rows, right };
}
