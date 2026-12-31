import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { boundMove } from "../influence/boundMove";
import type { IJointSwing } from "./IJointSwing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseKnown } from "./ILooseKnown";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { countWayWork } from "./countWayWork";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareJointLeaves } from "./prepareJointLeaves";
import { swingJoint } from "./swingJoint";

/**
 * Find independent leaves before stepping. An unknown trajectory disqualifies
 * the entire chain of candidate pairs that relies on it for clearance.
 * A prescribed mover can be shared because it receives no velocity change.
 *
 * @returns Solutions by child rigid number, or null to keep the original system.
 */
export function listJointSwings(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  steps: number,
  budget: { left: number },
  known: ILooseKnown,
): ReadonlyMap<number, IJointSwing> | null {
  const { rigids, solids, movers } = one;
  if (span.start === start && span.pushes.length > 0) return null;
  if (known.independent?.span !== span) known.independent = prepareJointLeaves(one, span);
  const { leaves, contacts } = known.independent;
  if (!leaves.length) return null;
  const blocked: Set<number> = new Set();
  for (const { a, b } of from.spots) {
    blocked.add(solids[a].rigid);
    blocked.add(solids[b].rigid);
  }
  for (const key of from.loosed) {
    blocked.add(solids[Math.floor(key / solids.length)].rigid);
    blocked.add(solids[key % solids.length].rigid);
  }

  function single({ times, repeats }: IAutoMovieStagedCurve): boolean {
    const a = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right", repeats?.count);
    const b = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, end, "left", repeats?.count);
    return a.piece === b.piece && a.pass === b.pass && a.outside === b.outside &&
      (!a.outside || a.seconds === b.seconds);
  }
  // Multiple leaves and led solids can share a mover. The proof holds
  // only between these two seconds, including the chosen sides of knots.
  const speeds: (number | null | undefined)[] = [];
  function speedOf(mover: number): number | null {
    if (mover < 0) return null;
    const knownSpeed: number | null | undefined = speeds[mover];
    if (knownSpeed !== undefined) return knownSpeed;
    const { move } = movers[mover];
    let result: number | null = null;
    if (single(move.place) && single(move.attitude)) {
      const { speed, turning, acceleration } = boundMove(move, start, end);
      if (turning === 0 && acceleration === 0) result = speed;
    }
    speeds[mover] = result;
    return result;
  }
  const swings: Map<number, IJointSwing> = new Map();
  // Never spend more pieces on one leaf than its original number of substeps.
  const available: number = Math.min(budget.left, countWayWork(0, steps, 0));
  for (const joint of leaves) {
    const { child, mover } = joint;
    if (blocked.has(child) || (leaves.length < rigids.length && contacts.has(child))) continue;
    const speed: number | null = speedOf(mover);
    if (speed === null) continue;
    const prior: IJointSwing.IError | null | undefined = from.swingErrors?.get(child);
    if (prior === null) continue;
    const swing: IJointSwing | null = swingJoint(
      one, joint, from, start, end, speed, prior ?? null, available,
    );
    if (swing) swings.set(child, swing);
  }
  if (!swings.size) return null;
  // Only a wholly analytic rigid scene can rely on two solved trajectories.
  // For a mixed solve, retain all potential contact edges for the entire span.
  const pairs: readonly ILooseMeet[] = swings.size === rigids.length && !one.meshes ? span.meets : [];
  if (pairs.length > 0) {
    if (!one.clearance || !one.links) return null;
    const uncertain: Set<number> = new Set();
    one.work?.debit("operations", pairs.length);
    const readings = one.clearance.readBatch(
      pairs.map(({ a, b }) => ({ type: "apart", a, b, gap: 0 })),
      placeLooseLinks(one, from.places, from.rigids, start),
      undefined,
      (index) => uncertain.add(index),
    );
    function travel(solid: number): number {
      const { rigid } = solids[solid];
      if (rigid >= 0) return swings.get(rigid)?.travel ?? Infinity;
      const speed: number | null = speedOf(one.carriers[solid]);
      return speed === null ? Infinity : upperProduct(speed, upperSum(end, -start));
    }
    for (const [i, { a, b }] of pairs.entries()) {
      const gap: number = readings[i]?.near ?? -Infinity;
      if (uncertain.has(i) || !(gap < Infinity && gap > upperSum(one.distance, upperSum(travel(a), travel(b))))) {
        for (const child of contacts) swings.delete(child);
        break;
      }
    }
  } else if (contacts.size)
    for (const child of contacts) swings.delete(child);
  if (!swings.size) return null;
  let pieces: number = 0;
  for (const { arcs } of swings.values()) pieces += arcs.length;
  const cost: number = countWayWork(span.meets.length, pieces, pairs.length);
  if (cost > budget.left) return null;
  budget.left -= cost;
  return swings;
}
