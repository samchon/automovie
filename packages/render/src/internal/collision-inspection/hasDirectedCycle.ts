import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import { safeCoordinates } from "./safeCoordinates";

/**
 * Whether the welded surface has a closed, consistently directed boundary, so
 * it encloses a solid.
 */
export function hasDirectedCycle(
  { triangles, values }: ICollisionTriangleSurface,
): boolean {
  if (triangles.length < 12) return false;
  const stride: number = values.length + 1;
  const numeric: boolean = stride <= 67_108_864;

  // Fast path: check directed edge balance directly in raw vertex indices
  // without string coordinate welding. When every drawn vertex has safe
  // coordinates, no triangle has coincident corners and raw-index edges balance,
  // any quotient by exact coordinate equality remains a balanced directed cycle.
  const checked: Uint8Array = new Uint8Array(values.length);
  const rawBoundary: Map<number | string, number> = new Map();
  function rawEdge(a: number, b: number): void {
    const low: number = a < b ? a : b;
    const high: number = a < b ? b : a;
    const key: number | string = numeric
      ? low * stride + high
      : `${low},${high}`;
    const winding: number = (rawBoundary.get(key) ?? 0) + (a < b ? 1 : -1);
    if (winding === 0) rawBoundary.delete(key);
    else rawBoundary.set(key, winding);
  }
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    const pa: IAutoMovieVector3 = values[a]!;
    const pb: IAutoMovieVector3 = values[b]!;
    const pc: IAutoMovieVector3 = values[c]!;
    if (checked[a] === 0) {
      if (!safeCoordinates(pa)) return false;
      checked[a] = 1;
    }
    if (checked[b] === 0) {
      if (!safeCoordinates(pb)) return false;
      checked[b] = 1;
    }
    if (checked[c] === 0) {
      if (!safeCoordinates(pc)) return false;
      checked[c] = 1;
    }
    if (
      (pa.x === pb.x && pa.y === pb.y && pa.z === pb.z) ||
      (pb.x === pc.x && pb.y === pc.y && pb.z === pc.z) ||
      (pc.x === pa.x && pc.y === pa.y && pc.z === pa.z)
    )
      return false;
    rawEdge(a, b);
    rawEdge(b, c);
    rawEdge(c, a);
  }
  if (rawBoundary.size === 0) return true;

  const welds: Map<string, number> = new Map();
  const indices: Int32Array = new Int32Array(values.length);
  indices.fill(-1);
  const boundary: Map<number | string, number> = new Map();
  function weld(vertex: number): number {
    const cached: number = indices[vertex]!;
    if (cached >= 0) return cached;
    const point: IAutoMovieVector3 = values[vertex]!;
    const key: string = `${point.x},${point.y},${point.z}`;
    let id: number | undefined = welds.get(key);
    if (id === undefined) {
      id = welds.size;
      welds.set(key, id);
    }
    indices[vertex] = id;
    return id;
  }
  function edge(a: number, b: number): void {
    const low: number = a < b ? a : b;
    const high: number = a < b ? b : a;
    const key: number | string = numeric
      ? low * stride + high
      : `${low},${high}`;
    const winding: number = (boundary.get(key) ?? 0) + (a < b ? 1 : -1);
    if (winding === 0) boundary.delete(key);
    else boundary.set(key, winding);
  }
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = weld(triangles[i]!);
    const b: number = weld(triangles[i + 1]!);
    const c: number = weld(triangles[i + 2]!);
    if (a === b || b === c || c === a) return false;
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  return boundary.size === 0;
}
