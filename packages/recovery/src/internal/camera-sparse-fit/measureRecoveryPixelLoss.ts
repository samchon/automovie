import { AutoMovieGeometryMath } from "@automovie/geometry";

import { log1pRecovery } from "../least-squares/log1pRecovery";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import type { IRecoveryPixelLoss } from "./IRecoveryPixelLoss";

/**
 * Measure the loss of one pixel error that must stay shorter than a limit.
 *
 * With `s = 1 - |r|^2 / L^2`, the barrier `-log(s)` has the slope `k r` and the
 * curvature `k I + k^2 r r^T` for `k = 2 / (L^2 s)`. The curvature of the soft
 * loss is taken as its weight, as without a limit. The sum has `r` as an
 * eigenvector, which gives its root directly.
 *
 * @param limit Length the error may not reach. `Infinity` for none.
 * @param weight Weight of the barrier.
 * @param bend Weight in the curvature of the barrier.
 */
export function measureRecoveryPixelLoss(
  x: number,
  y: number,
  scale: number,
  limit: number,
  weight: number,
  bend: number,
): IRecoveryPixelLoss {
  const norm: number = AutoMovieGeometryMath.hypot(x, y);
  const soft: ReturnType<typeof measureRecoverySoftLoss> = measureRecoverySoftLoss(
    norm,
    scale,
  );
  const ratio: number = norm / limit;
  const k: number = 2 / (limit * limit * (1 - ratio) * (1 + ratio));
  const across: number = soft.weight * soft.weight + bend * k;
  const radial = k * norm;
  const along: number = across + bend * (radial * radial);
  const slope: number = soft.weight * soft.weight + weight * k;
  const a: number = Math.sqrt(across);
  const b: number = Math.sqrt(along);
  const [u, v]: readonly [number, number] = norm > 0
    ? [x / norm, y / norm]
    : [0, 0];
  const c: number = b - a;
  return {
    objective: soft.cost,
    cost: soft.cost - weight * log1pRecovery(-ratio * ratio),
    root: [
      [a + c * u * u, c * u * v],
      [c * u * v, a + c * v * v],
    ],
    right: [(-slope / b) * x, (-slope / b) * y],
  };
}
