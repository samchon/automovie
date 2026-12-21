import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoBoardRay } from "./IRecoveryPhotoBoardRay";
import type { IRecoveryPhotoBoardState } from "./IRecoveryPhotoBoardState";
import type { IRecoveryPhotoBoardTrial } from "./IRecoveryPhotoBoardTrial";
import { sampleRecoveryBoardCorner } from "./sampleRecoveryBoardCorner";

/**
 * Score the frozen anchor set. Each pair contributes
 * c² log(1 + ‖r‖² / c²) / 2. Only an accepted trial needs derivatives.
 */
export function evaluateRecoveryPhotoTrial(
  views: readonly IRecoveryPhotoBoardFit[],
  state: IRecoveryPhotoBoardState,
  lossPx: number,
): IRecoveryPhotoBoardTrial | null {
  const rays: IRecoveryPhotoBoardRay[][] = [];
  const residuals: number[] = [];
  let cost: number = 0;
  let maximumErrorPx: number = 0;
  for (const [index, view] of views.entries()) {
    const group: IRecoveryPhotoBoardRay[] = [];
    rays.push(group);
    for (const corner of view.corners) {
      const ray: IRecoveryPhotoBoardRay | null =
        sampleRecoveryBoardCorner(corner.site, state.poses[index]!, state.lens);
      if (ray === null) return null;
      const dx: number = corner.pixel[0] - ray.sample.pixel[0];
      const dy: number = corner.pixel[1] - ray.sample.pixel[1];
      const norm: number = Math.hypot(dx, dy);
      const squared: number = (norm / lossPx) ** 2;
      cost += 0.5 * lossPx * lossPx * Math.log1p(squared);
      // Detects arithmetic overflow in the accumulated Huber cost.
      if (cost === Infinity) return null;
      maximumErrorPx = Math.max(maximumErrorPx, norm);
      residuals.push(dx, dy, squared);
      group.push(ray);
    }
  }
  return { rays, residuals, cost, maximumErrorPx };
}
