import { upperSum } from "../clearance/upperSum";
import type { ICloseCollector } from "./ICloseCollector";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseState } from "./ILooseState";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseWatch } from "./ILooseWatch";
import { createCloseCollector } from "./createCloseCollector";
import { nearestOnFacet } from "./nearestOnFacet";
import { nearestShares } from "./nearestShares";

/**
 * List what of sheets, volumes and cords may touch in a small step, by where both are nearest at its begin.
 *
 * Nothing goes through another part within a step, so the side on which both lie at its begin is the side of both
 * at its end too. Within a connected piece, neighbours nearer at rest than their thickness touch at that
 * distance. Separate pieces of the same sheet keep their full thickness.
 *
 * Most of what a list names is too far in this step. That is told by the distance alone, before anything else is read.
 *
 * @param way Metres that a point goes in the step at most.
 * @param drift Maximum displacement since the search after subtracting a shared translation, including roundoff.
 */
export function listClose(
  given: IGiven,
  { corners, edges, cornerGaps, edgeGaps }: Pick<ILooseWatch, "corners" | "edges" | "cornerGaps" | "edgeGaps">,
  way: number,
  drift: number = Infinity,
): readonly ILooseClose[] {
  const { one, sweep: { before } } = given;
  const { facets, edges: lines } = one.meshes!;
  const collector: ICloseCollector = createCloseCollector(given, way);
  const weights: Float64Array = new Float64Array(3);
  const reach: number = 2 * upperSum(way, drift);
  for (let at: number = 0; at < corners.length; at += 2) {
    if (cornerGaps && cornerGaps[at / 2]! > reach) continue;
    const point: number = corners[at]!;
    const facet: number = corners[at + 1]!;
    const distSq: number = nearestOnFacet(
      before,
      point,
      facets,
      facet,
      weights,
    );
    collector.addCorner(point, facet, distSq, weights);
  }
  for (let at: number = 0; at < edges.length; at += 2) {
    if (edgeGaps && edgeGaps[at / 2]! > reach) continue;
    const edge: number = edges[at]!;
    const other: number = edges[at + 1]!;
    const a: number = lines[2 * edge]!;
    const b: number = lines[2 * edge + 1]!;
    const c: number = lines[2 * other]!;
    const d: number = lines[2 * other + 1]!;
    // An edge without a length has no distance here. Its ends count as points.
    const distSq: number = nearestShares(before, a, b, c, d, weights);
    collector.addEdge(edge, other, distSq, weights);
  }
  return collector.close;
}

/** What of a small step this asks. */
interface IGiven extends Pick<ILooseRun, "one" | "meshes" | "radii"> {
  readonly glues: readonly ILooseGlue[];
  readonly sweep: Pick<ILooseSweep, "before">;
  readonly from: Pick<ILooseState, "swept">;
}
