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
 * @reference [Symplect3D layered cloth](https://github.com/tuzuminami/symplect3d/blob/1bfbfcf293618f26cea98778cfa5623e21dc80d5/src/cloth/layered.rs#L1576-L1590)
 *   bounds drift by the largest corner displacement on each side. Here only
 *   zero drift on both sides also reproduces the rounded separating direction.
 * @param way Metres that a point goes in the step at most.
 * @param drift Maximum displacement since the search after subtracting a shared translation, including roundoff.
 */
export function listClose(
  given: IGiven,
  { corners, edges, cornerGaps, edgeGaps, places, apart }: Omit<ILooseWatch, "room">,
  way: number,
  drift: number = Infinity,
): readonly ILooseClose[] {
  const { one, sweep: { before, workspace } } = given;
  workspace?.doubles(3);
  workspace?.work.debit("operations", (corners.length + edges.length) / 2);
  const { facets, edges: lines } = one.meshes!;
  const collector: ICloseCollector = createCloseCollector(given, way);
  const weights: Float64Array = new Float64Array(3);
  const reach: number = 2 * upperSum(way, drift);
  const travel: number = 2 * way;
  // The snapshot predates the subtraction of any common translation. Match
  // the actual binary64 inputs, including signed zeros. With unchanged radii
  // and no greater travel both rounded collector thresholds can only decrease.
  const words: readonly number[] | undefined =
    apart && apart.radii === given.radii && way <= apart.way &&
    reach < Infinity && travel < reach ? apart.words : undefined;
  function rejected(index: number): boolean {
    return ((words![Math.floor(index / 32)] ?? 0) & (1 << (index % 32))) !== 0;
  }
  function unchanged(point: number): boolean {
    const i: number = 3 * point;
    return Object.is(before[i], places[i]) &&
      Object.is(before[i + 1], places[i + 1]) &&
      Object.is(before[i + 2], places[i + 2]);
  }
  for (let at: number = 0; at < corners.length; at += 2) {
    const gap: number = cornerGaps?.[at / 2] ?? -Infinity;
    if (gap > reach) continue;
    const point: number = corners[at]!;
    const facet: number = corners[at + 1]!;
    if (words && gap > travel && rejected(at / 2) &&
      unchanged(point) && unchanged(facets[3 * facet]!) &&
      unchanged(facets[3 * facet + 1]!) && unchanged(facets[3 * facet + 2]!))
      continue;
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
    const gap: number = edgeGaps?.[at / 2] ?? -Infinity;
    if (gap > reach) continue;
    const edge: number = edges[at]!;
    const other: number = edges[at + 1]!;
    const a: number = lines[2 * edge]!;
    const b: number = lines[2 * edge + 1]!;
    const c: number = lines[2 * other]!;
    const d: number = lines[2 * other + 1]!;
    if (words && gap > travel && rejected((corners.length + at) / 2) &&
      unchanged(a) && unchanged(b) && unchanged(c) && unchanged(d))
      continue;
    // An edge without a length has no distance here. Its ends count as points.
    const distSq: number = nearestShares(before, a, b, c, d, weights);
    collector.addEdge(edge, other, distSq, weights);
  }
  return collector.close;
}

/** What of a small step this asks. */
interface IGiven extends Pick<ILooseRun, "one" | "meshes" | "radii"> {
  readonly glues: readonly ILooseGlue[];
  readonly sweep: Pick<ILooseSweep, "before" | "workspace">;
  readonly from: Pick<ILooseState, "swept">;
}
