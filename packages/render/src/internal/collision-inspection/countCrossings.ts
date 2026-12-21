import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import type { ISign } from "./ISign";
import { canCross } from "./canCross";
import { collisionCrossing } from "./collisionCrossing";

/**
 * Count the surface crossings of a ray from the point, or undefined when a
 * crossing cannot be certified.
 */
export function countCrossings(
  surface: ICollisionTriangleSurface,
  node: IHierarchy,
  point: IAutoMovieVector3,
): number | undefined {
  if (!canCross(node, point)) return 0;
  if (node.type === "branch") {
    const left: number | undefined = countCrossings(surface, node.left, point);
    if (left === undefined) return undefined;
    const right: number | undefined = countCrossings(
      surface,
      node.right,
      point,
    );
    return right === undefined ? undefined : left + right;
  }
  const { triangles, values } = surface;
  const list = node.triangles;
  let winding: number = 0;
  for (let k: number = 0; k < list.length; ++k) {
    const entry = list[k]!;
    if (!canCross(entry, point)) continue;
    const i: number = 3 * entry.ordinal;
    const sign: ISign | undefined = collisionCrossing(
      values[triangles[i]!]!,
      values[triangles[i + 1]!]!,
      values[triangles[i + 2]!]!,
      point,
    );
    if (sign === undefined) return undefined;
    winding += sign;
  }
  return winding;
}
