import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import { safeCoordinates } from "./safeCoordinates";

/**
 * Whether the welded surface has a closed, consistently directed boundary, so
 * it encloses a solid.
 */
export function hasDirectedCycle({ triangles, values }: ICollisionTriangleSurface): boolean {
  if (triangles.length < 12) return false;
  const welds: Map<string, number> = new Map();
  const indices: Map<number, number> = new Map();
  const boundary: Map<string, number> = new Map();
  function weld(vertex: number): number | undefined {
    const cached: number | undefined = indices.get(vertex);
    if (cached !== undefined) return cached;
    const point: IAutoMovieVector3 = values[vertex]!;
    if (!safeCoordinates(point)) return undefined;
    const key: string = `${point.x},${point.y},${point.z}`;
    const id: number = welds.get(key) ?? welds.size;
    welds.set(key, id);
    indices.set(vertex, id);
    return id;
  }
  function edge(a: number, b: number): void {
    const key: string = a < b ? `${a},${b}` : `${b},${a}`;
    const winding: number = (boundary.get(key) ?? 0) + (a < b ? 1 : -1);
    if (winding === 0) boundary.delete(key);
    else boundary.set(key, winding);
  }
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number | undefined = weld(triangles[i]!);
    const b: number | undefined = weld(triangles[i + 1]!);
    const c: number | undefined = weld(triangles[i + 2]!);
    if (a === undefined || b === undefined || c === undefined) return false;
    if (a === b || b === c || c === a) return false;
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  return boundary.size === 0;
}
