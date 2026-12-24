import * as THREE from "three";

import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";
import type { ISurfaceOutlinePoint } from "./ISurfaceOutlinePoint";
import { signedTriangleArea2 } from "./signedTriangleArea2";

/**
 * Cut a surface's outline, a simple polygon in the face's XZ plane, into
 * triangles.
 */
export function cutSurfaceOutline(
  outline: readonly ISurfaceOutlinePoint[],
): ISurfaceOutlineCell[] {
  const contour: THREE.Vector2[] = outline.map(
    (point: ISurfaceOutlinePoint): THREE.Vector2 =>
      new THREE.Vector2(point.x, point.z),
  );
  return THREE.ShapeUtils.triangulateShape(contour, []).map(
    ([i, j, k]: number[]): ISurfaceOutlineCell => {
      // Each clip triangle counter-clockwise in XZ, so inside is the left.
      const [a, b, c]: [THREE.Vector2, THREE.Vector2, THREE.Vector2] = [
        contour[i!]!,
        contour[j!]!,
        contour[k!]!,
      ];
      return signedTriangleArea2(a, b, c) >= 0 ? { a, b, c } : { a, b: c, c: b };
    },
  );
}
