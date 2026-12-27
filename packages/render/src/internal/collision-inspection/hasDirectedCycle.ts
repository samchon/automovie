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

  // Fast path: check directed edge balance directly in raw vertex indices
  // without string coordinate welding. When every drawn vertex has safe
  // coordinates, no triangle has coincident corners and raw-index edges balance,
  // any quotient by exact coordinate equality remains a balanced directed cycle.
  const checked: Uint8Array = new Uint8Array(values.length);
  const raw: IEdgeBalance = balanceEdges(stride);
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
    raw.add(a, b);
    raw.add(b, c);
    raw.add(c, a);
  }
  if (raw.closed()) return true;

  const welds: Map<string, number> = new Map();
  const indices: Int32Array = new Int32Array(values.length);
  indices.fill(-1);
  const welded: IEdgeBalance = balanceEdges(stride);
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
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = weld(triangles[i]!);
    const b: number = weld(triangles[i + 1]!);
    const c: number = weld(triangles[i + 2]!);
    if (a === b || b === c || c === a) return false;
    welded.add(a, b);
    welded.add(b, c);
    welded.add(c, a);
  }
  return welded.closed();
}

/** The edges that run once more one way than back. */
interface IEdgeBalance {
  add(a: number, b: number): void;

  /** Whether every edge runs as often back as forth. */
  closed(): boolean;
}

/** @param stride More than the greatest vertex number. */
function balanceEdges(stride: number): IEdgeBalance {
  function balance<Key>(
    keyOf: (low: number, high: number) => Key,
  ): IEdgeBalance {
    const open: Map<Key, number> = new Map();
    return {
      add: (a, b): void => {
        const key: Key = a < b ? keyOf(a, b) : keyOf(b, a);
        const winding: number = (open.get(key) ?? 0) + (a < b ? 1 : -1);
        if (winding === 0) open.delete(key);
        else open.set(key, winding);
      },
      closed: (): boolean => open.size === 0,
    };
  }
  // A pair of larger numbers does not fit in the whole numbers of a double.
  return stride <= 67_108_864
    ? balance((low, high): number => low * stride + high)
    : balance((low, high): string => `${low},${high}`);
}
