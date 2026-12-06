import type { IAgainst } from "./IAgainst";
import type { IExternalSubject } from "./IExternalSubject";
import type { IHumanClearanceFramed } from "./IHumanClearanceFramed";
import type { IMeasuredPlacement } from "./IMeasuredPlacement";
import type { IShapeDistance } from "./IShapeDistance";

/**
 * The least signed distance between two sets of framed shapes, metres;
 * Infinity when either holds none.
 */
export function findLeastHumanClearance(
  a: readonly IMeasuredPlacement[],
  b: readonly IHumanClearanceFramed[],
  subject: number,
  external: IExternalSubject | undefined,
): number {
  let best: number = Infinity;
  for (const p of a) {
    const readers: IAgainst = (external?.against[p.prepared.place] ??
      p.prepared.own[subject])!;
    for (let k: number = 0; k < p.shapes.length; ++k)
      for (let j: number = 0; j < b.length; ++j) {
        const q: IHumanClearanceFramed = b[j]!;
        const pairs: readonly IShapeDistance[] = readers[q.prepared ?? j]![k]!;
        for (const distance of pairs)
          best = Math.min(best, distance(p.pose, q.pose));
      }
  }
  return best;
}
