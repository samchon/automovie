import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseFault } from "./ILooseFault";
import type { ILooseMotion } from "./ILooseMotion";
import type { ILooseWatch } from "./ILooseWatch";
import { contactOffset } from "./contactOffset";
import { findCubicCrossing } from "./findCubicCrossing";
import { listClose } from "./listClose";
import { meshSweepCost } from "./meshSweepCost";
import { searchMeshes } from "./searchMeshes";
import { upperLooseTravel } from "./upperLooseTravel";

/**
 * Check the accepted world cubics of a point and face or two edges.
 *
 * The response limited the projected chord. A rebound or the previous
 * velocity can carry a vertex across that plane and back. Reuse the
 * response pairs only if their search covered all four cubic controls.
 * Otherwise widen the geometric query without changing the time step.
 */
export function findMeshCrossing(
  given: Parameters<typeof listClose>[0],
  after: Float64Array,
  motion: ILooseMotion,
  chord: number,
  known: IKnown,
  budget: { left: number },
): ILooseFault | null {
  const { one, meshes, sweep: { before } } = given;
  const { initial, final, start, end } = motion;
  const { points, facets } = one.meshes!;
  if (!meshes.crosses.size || !points.length) return null;
  // Subtract a common translation independently at each control.
  // The inner two controls differ from the endpoints by h v / 3.
  const third: number = upperDiv(upperSum(end, -start), 3);
  const ref: number = 3 * points[0];
  let way: number = chord;
  for (const point of points) {
    const i: number = 3 * point;
    way = Math.max(way,
      upperProduct(third, upperLooseTravel(initial, i, initial, ref)),
      upperSum(chord, upperProduct(third, upperLooseTravel(final, i, final, ref))),
    );
  }
  if (way === 0) return null;
  if (way === Infinity)
    return { value: end, passes: true, reason: `mesh travel overflowed between seconds ${start} and ${end}` };
  let close: readonly ILooseClose[] = known.close;
  if (way > known.way) {
    const reuse: boolean = upperSum(known.drift, way) <= known.watch.slack;
    const watch = reuse ? known.watch : searchMeshes(one, meshes, before, way);
    if (reuse && !watch.corners.length && !watch.edges.length) return null;
    budget.left -= meshSweepCost(
      reuse ? 0 : facets.length, 0, reuse ? 0 : points.length, (watch.corners.length + watch.edges.length) / 2,
    );
    if (budget.left < 0) return null;
    close = listClose(given, watch, way, reuse ? known.drift : 0);
  }
  if (!close.length) return null;
  budget.left -= meshSweepCost(0, 0, points.length, close.length);
  if (budget.left < 0) return null;
  let earliest: ILooseFault | null = null;
  for (const { points: vertices, shares, own, up, cross, gap, need } of close) {
    if (cross.rule.kind === "passes") continue;
    // Preserve the side even where the permitted depth spans the full
    // thickness. An established or yielding contact keeps its force law.
    const near: number = gap > need && (cross.rule.give === null || cross.rule.layers.length > 0)
      ? Math.max(0, upperSum(need, -one.distance)) : 0;
    const share: number | null = findCubicCrossing(
      vertices, own, before, after, motion, near, one.time,
      (places) => places === before ? up : [
        contactOffset(places, vertices, shares, own, 0),
        contactOffset(places, vertices, shares, own, 1),
        contactOffset(places, vertices, shares, own, 2),
      ],
    );
    if (share === null || (earliest && earliest.value <= share)) continue;
    earliest = {
      value: share,
      passes: true,
      reason: `mesh points ${vertices.slice(0, own).join(", ")} and ${vertices.slice(own).join(", ")} may have crossed between seconds ${start} and ${end} starting at share ${share}`,
    };
    if (share === 0) break;
  }
  return earliest;
}

/** Coverage of the pair list used for the response at the start of this step. */
interface IKnown {
  readonly watch: Omit<ILooseWatch, "room">;
  readonly drift: number;
  readonly way: number;
  readonly close: readonly ILooseClose[];
}
