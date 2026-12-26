import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import { searchMeshes } from "./searchMeshes";

/**
 * Certify a straight trial between two poses of one sheet.
 *
 * Subtract common translation. With the remaining motion bounded by d,
 * every pair closes by at most 2d and each edge changes by at most 2d.
 * The change of the cross product is at most 2d (|u| + |v| + 2d).
 * A possible self contact or inversion leaves the trial undecided.
 */
export function sheetStepClear(
  one: ILooseCase,
  span: ILooseMeshSpan,
  from: Float64Array,
  to: Float64Array,
): boolean {
  let travel: number = 0;
  let scale: number = 0;
  for (let at: number = 0; at < from.length; at += 3) {
    let way: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const i: number = at + k;
      scale = Math.max(scale, Math.abs(from[i]!), Math.abs(to[i]!));
      way += Math.abs((to[i]! - from[i]!) - (to[k]! - from[k]!));
    }
    travel = Math.max(travel, way);
  }
  // Two subtractions per coordinate, three differences and two additions.
  const wide: number = travel + 32 * (Number.EPSILON * scale + Number.MIN_VALUE);
  const { facets } = one.meshes!;
  for (let i: number = 0; i < facets.length; i += 3) {
    const a: number = 3 * facets[i]!;
    const b: number = 3 * facets[i + 1]!;
    const c: number = 3 * facets[i + 2]!;
    const ux: number = from[b]! - from[a]!;
    const uy: number = from[b + 1]! - from[a + 1]!;
    const uz: number = from[b + 2]! - from[a + 2]!;
    const vx: number = from[c]! - from[a]!;
    const vy: number = from[c + 1]! - from[a + 1]!;
    const vz: number = from[c + 2]! - from[a + 2]!;
    const area: number = Math.max(Math.abs(uy * vz - uz * vy), Math.abs(uz * vx - ux * vz), Math.abs(ux * vy - uy * vx));
    const edges: number = Math.abs(ux) + Math.abs(uy) + Math.abs(uz) + Math.abs(vx) + Math.abs(vy) + Math.abs(vz);
    if (area > 2 * wide * (edges + 2 * wide) + Number.MIN_VALUE) continue;
    return false;
  }
  if (span.crosses.size === 0) return true;
  // A rejected trial must not change the traversal order of the dynamic solve.
  const { corners, edges } = searchMeshes(one, { crosses: span.crosses }, from, wide);
  return corners.length === 0 && edges.length === 0;
}
