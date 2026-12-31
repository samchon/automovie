import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperSum } from "../clearance/upperSum";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseState } from "./ILooseState";
import { meshSweepCost } from "./meshSweepCost";
import type { preparePointTravel } from "./preparePointTravel";
import { readPairs } from "./readPairs";

/**
 * Find whether a point may have gone through a solid within a step, so that both of its ends lie outside.
 *
 * Opposed endpoint normals suggest a passage to the far side. A cubic can
 * also go through and return with equal normals. Check the bow of each
 * translated path separately when both endpoint gaps are positive. These
 * are tests for possible passages, not a minimum-distance calculation.
 *
 * @param pairs Single points of sheets and volumes with solids.
 * @param readings Their distances at the end, where nothing has pushed them out yet.
 * @param from State at the begin.
 * @param motion Accepted point and support motion after projection and damping.
 * @param frames The link of each solid at the begin and at the end.
 * @param since Upper displacement since the endpoint distance reading.
 * @param most Relative travel bound including that displacement.
 * @param budget Operations left for the additional initial distance reads.
 * @returns The greatest way over what it takes to go through, or 0 where that is not reached.
 */
export function measurePassing(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  readings: readonly AutoMoviePhysicsClearanceReading.IReading[],
  from: ILooseState,
  motion: () => ReturnType<typeof preparePointTravel>,
  frames: readonly (readonly [Float64Array, Float64Array])[],
  begin: number,
  since: number,
  most: number,
  budget: { left: number },
): number {
  const { solids, radii } = one;
  const rows: IRow[] = [];
  for (const [index, pair] of pairs.entries()) {
    const { item, solid, rule, slot } = pair;
    // What was let go is free there, and what passes meets no surface.
    if (rule.kind === "passes" || from.marks.get(slot)?.mark === 2) continue;
    const { near, normal }: AutoMoviePhysicsClearanceReading.IReading = readings[index]!;
    const { clearance, inner } = solids[solid]!;
    const keep: number = Math.max(radii[item]!, clearance);
    const beyond: number = lowerSum(near, keep);
    const through: number = beyond >= 0 ? lowerSum(2 * inner, beyond) : inner;
    const minimum: number = Math.min(keep, one.distance);
    if (most <= through && (near <= since || most <= minimum)) continue;
    const path = motion();
    const chordAndBow: number = path.travel(solid, item);
    const way: number = Math.min(most, upperSum(chordAndBow, since));
    const separated: boolean = near > since && way > minimum;
    if (way > through || separated)
      rows.push({
        pair, way, through, keep,
        reach: separated ? upperSum(chordAndBow, path.bow(solid, item)) : 0,
        margin: lowerSum(lowerSum(near, -since), minimum),
        side: turnInto(frames[solid][1], 0, normal.x, normal.y, normal.z),
      });
  }
  if (rows.length === 0) return 0;
  budget.left -= meshSweepCost(0, rows.length, 0, 0);
  if (budget.left < 0) return Infinity;

  const begun: readonly AutoMoviePhysicsClearanceReading.IReading[] = readPairs(
    one,
    rows.map(({ pair }) => pair),
    from.places,
    from.rigids,
    begin,
    most,
  );
  let passing: number = 0;
  for (const [index, { pair: { solid }, way, through, keep, reach, margin, side }] of rows.entries()) {
    const { near, normal } = begun[index]!;
    const away: number = lowerSum(near, keep);
    if (reach > 0 && near > 0) {
      // Test each end against the same allowed depth. Even a shallow
      // chord can change contact without reversing the surface normal.
      const first: number = lowerSum(near, Math.min(keep, one.distance));
      const both: number = lowerSum(first, margin);
      if (way > first && reach > both)
        passing = Math.max(passing, Math.min(upperDiv(way, first), upperDiv(reach, both)));
    }
    const across = lowerSum(through, away);
    // One that was inside already did not come in by this step.
    if (away < 0 || way <= across) continue;
    const [x, y, z] = turnInto(frames[solid]![0], 0, normal.x, normal.y, normal.z);
    if (x * side[0]! + y * side[1]! + z * side[2]! < 0) passing = Math.max(passing, upperDiv(way, across));
  }
  return passing;
}

/** A point that goes far enough to come out behind its solid. */
interface IRow {
  readonly pair: ILoosePair;

  /** Metres that it goes in the axes of the solid. */
  readonly way: number;

  /** Metres of these that lie in the solid and behind it. */
  readonly through: number;

  /** Metres that it keeps from the surface. */
  readonly keep: number;

  /** Relative chord plus twice the bow, or zero for an established endpoint contact. */
  readonly reach: number;

  /** Remaining final gap including the depth allowance after projection. */
  readonly margin: number;

  /** Normal of the surface nearest to it at the end, in the axes of the solid. */
  readonly side: readonly number[];
}

