import type { IAutoMovieSoftColliderBox } from "@automovie/interface";

import type { SoftBodyEscape } from "./SoftBodyEscape";

/**
 * Prepare the escape through a box's strictly least-penetrated face; first-axis
 * and maximum-side ties preserve the original deterministic policy.
 */
export function prepareEscapeBox(
  collider: IAutoMovieSoftColliderBox,
): SoftBodyEscape {
  const min: number[] = [collider.min.x, collider.min.y, collider.min.z];
  const max: number[] = [collider.max.x, collider.max.y, collider.max.z];
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    for (let axis: number = 0; axis < 3; ++axis)
      if (
        predicted[base + axis] <= min[axis] ||
        predicted[base + axis] >= max[axis]
      )
        return;
    let bestAxis: number = 0;
    let bestDepth: number = Infinity;
    let bestTarget: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const low: number = predicted[base + axis] - min[axis];
      const high: number = max[axis] - predicted[base + axis];
      const depth: number = low < high ? low : high;
      if (depth < bestDepth) {
        bestDepth = depth;
        bestAxis = axis;
        bestTarget = low < high ? min[axis] : max[axis];
      }
    }
    predicted[base + bestAxis] = bestTarget;
  };
}
