import { Box3, MathUtils, Matrix4, Vector4 } from "three";

import type { ICameraPixelRectangle } from "./ICameraPixelRectangle";

/**
 * The delivery rectangle enclosing box corners, with a safe whole-frame
 * fallback.
 */
export function projectedRectangle(
  bounds: Box3,
  projection: Matrix4,
  clip: boolean = true,
): ICameraPixelRectangle {
  const corner: Vector4 = new Vector4();
  let minX: number = Infinity;
  let minY: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  const minBx: number = bounds.min.x;
  const maxBx: number = bounds.max.x;
  const minBy: number = bounds.min.y;
  const maxBy: number = bounds.max.y;
  const minBz: number = bounds.min.z;
  const maxBz: number = bounds.max.z;
  for (let mask: number = 0; mask < 8; ++mask) {
    corner
      .set(
        (mask & 1) === 0 ? minBx : maxBx,
        (mask & 2) === 0 ? minBy : maxBy,
        (mask & 4) === 0 ? minBz : maxBz,
        1,
      )
      .applyMatrix4(projection);
    if (corner.w <= 0) return { minX: -1, minY: -1, maxX: 1, maxY: 1 };
    const nx: number = corner.x / corner.w;
    const ny: number = corner.y / corner.w;
    if (nx < minX) minX = nx;
    if (ny < minY) minY = ny;
    if (nx > maxX) maxX = nx;
    if (ny > maxY) maxY = ny;
  }
  return clip
    ? {
        minX: MathUtils.clamp(minX, -1, 1),
        minY: MathUtils.clamp(minY, -1, 1),
        maxX: MathUtils.clamp(maxX, -1, 1),
        maxY: MathUtils.clamp(maxY, -1, 1),
      }
    : { minX, minY, maxX, maxY };
}
