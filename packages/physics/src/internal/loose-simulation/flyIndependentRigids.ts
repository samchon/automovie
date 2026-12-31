import { STATE } from "../free-flight/STATE";
import { readWays } from "../free-flight/readWays";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFlight } from "./ILooseFlight";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { boundFlown } from "./boundFlown";
import { leavesOf } from "./leavesOf";
import { listNearPairs } from "./listNearPairs";
import { prepareNearing } from "./prepareNearing";
import { reachesOthers } from "./reachesOthers";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { tryLooseFlight } from "./tryLooseFlight";
import { turnsEvenly } from "./turnsEvenly";

/**
 * Partition independent free-flying rigid bodies in mixed scenes (where cloth
 * or meshes are also present) and precompute their free-flight
 * trajectories across `[start, end]`.
 *
 * Returns a reader `(second, outRigids) => void` when every rigid body is an
 * independent free-flight island (no active joint, hold, push, watch, contact,
 * or mesh wall coupling during `[start, end]`), or `null` when rigid stepping
 * is still required.
 */
export function flyIndependentRigids(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  drift?: ILooseFlight["drift"],
): (((second: number, outRigids: Float64Array) => void) & {
  readonly flight: ILooseFlight;
  readonly seconds: ReadonlySet<number>;
}) | null {
  const { rigids, joints, solids, movers, carriers } = one;
  if (
    rigids.length === 0 ||
    joints.some(({ off }) => off === null) ||
    rigids.some(({ watch }) => watch) ||
    span.system.holds.some((node) => node >= 0) ||
    (start === span.start && span.pushes.length > 0) ||
    !turnsEvenly(one, from, start, end)
  )
    return null;
  // Reject if any solid of a rigid body interacts with a mesh wall, mesh hold, or cord pair.
  if (span.meshes) {
    for (const wall of span.meshes.walls.values())
      if (solids[wall.solid]!.rigid >= 0) return null;
    for (const holdIndex of span.meshes.holds) {
      const { a, b, over } = one.holds[holdIndex]!;
      for (const end of [a, ...(over ?? []), b])
        for (const leaf of leavesOf(end))
          if (
            leaf.rigid >= 0 ||
            (leaf.site !== undefined && leaf.site.root.rigid >= 0) ||
            (leaf.along?.axes !== undefined && leaf.along.axes.root.rigid >= 0)
          )
            return null;
    }
  }
  if (span.pairs.some(({ solid }) => solids[solid]!.rigid >= 0)) return null;
  const frames: readonly Float64Array[] = solids.map(
    ({ rigid, shift }, solid) =>
      rigid < 0
        ? readMover(movers[carriers[solid]!]!, null, start, "right")
        : readRigidFrame(one, from.rigids, rigid, start, shift),
  );
  const near = listNearPairs(one, span, from, frames, start, end - start, {
    pointStart: 0,
    pointEnd: one.strung,
    includeRigids: true,
  });
  if (near.meets.length > 0 || near.pairs.length > 0) return null;

  const seconds: Set<number> = new Set();
  const flight = tryLooseFlight(one, span, from, start, end, seconds, drift);
  if (!flight) return null;
  const { ways } = flight;
  if (span.meets.length > 0) {
    const nearing: number = prepareNearing(one, from, start, end, { first: 0, last: 0, rigids: true })({
      places: from.places,
      speeds: null,
      rigids: from.rigids,
      flown: ways.map((way, number) => boundFlown(way, rigids[number]!.reach, flight.drift.get(number)?.surface)),
    });
    if (reachesOthers(one, span, from, frames, start, end - start, near, nearing)) return null;
  }
  function read(second: number, outRigids: Float64Array): void {
    for (let number: number = 0; number < ways.length; ++number)
      readWays(ways[number]!, second, outRigids.subarray(STATE * number, STATE * (number + 1)));
  }
  return Object.assign(read, { flight, seconds });
}
