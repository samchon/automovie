import { AutoMovieGeometryMath } from "@automovie/geometry";

import { log1pRecovery } from "../least-squares/log1pRecovery";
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
  const halfLoss2: number = 0.5 * lossPx * lossPx;
  for (let index: number = 0; index < views.length; index++) {
    const view: IRecoveryPhotoBoardFit = views[index]!;
    const pose = state.poses[index]!;
    const group: IRecoveryPhotoBoardRay[] = [];
    rays.push(group);
    for (const corner of view.corners) {
      const ray: IRecoveryPhotoBoardRay | null =
        sampleRecoveryBoardCorner(corner.site, pose, state.lens);
      if (ray === null) return null;
      const dx: number = corner.pixel[0] - ray.sample.pixel[0];
      const dy: number = corner.pixel[1] - ray.sample.pixel[1];
      const norm: number = AutoMovieGeometryMath.hypot(dx, dy);
      const ratio: number = norm / lossPx;
      const squared: number = ratio * ratio;
      cost += halfLoss2 * log1pRecovery(squared);
      // Detects arithmetic overflow in the accumulated Cauchy cost.
      if (cost === Infinity) return null;
      if (norm > maximumErrorPx) maximumErrorPx = norm;
      residuals.push(dx, dy, squared);
      group.push(ray);
    }
  }
  return { rays, residuals, cost, maximumErrorPx };
}
