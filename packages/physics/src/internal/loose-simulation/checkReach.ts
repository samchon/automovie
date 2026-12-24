import type { IAutoMovieStagingResult } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseSpan } from "./ILooseSpan";
import { LOOSE } from "./LOOSE";
import { readEnd } from "./readEnd";

/**
 * Refuse a cord that is pulled longer than it is, before it is solved.
 *
 * It compares each two neighbouring points of a cord that something led holds in all
 * directions with the length between them.
 *
 * @param places The present places, of which those of ties are up to date.
 * @param states Thirteen numbers for each rigid body.
 * @param lengths Metres of each piece without a pull.
 */
export function checkReach(
  { cords, ties, holds, movers, rigids, distance }: ILooseCase,
  { system }: ILooseSpan,
  places: Float64Array,
  states: Float64Array,
  lengths: Float64Array,
  second: number,
): IAutoMovieStagingResult<null> {
  const spots: Map<number, { readonly place: readonly number[]; readonly statement: number }> = new Map();
  for (const { point } of ties) spots.set(point, { place: [...places.subarray(3 * point, 3 * point + 3)], statement: -1 });
  for (const [hold, { statement, a, b, directions }] of holds.entries()) {
    if (system.holds[hold] < 0 || directions.length !== 9) continue;
    const [loose, firm] = a.mover < 0 ? [a, b] : [b, a];
    if (firm.mover < 0 || loose.points.length !== 1) continue;
    const { place } = readEnd({ movers, rigids }, firm, places, states, second);
    spots.set(loose.points[0], { place, statement });
  }
  for (const { cord, first, count, start, pieces } of cords) {
    if (cord.stretch !== null) continue;
    let last: number = -1;
    let length: number = 0;
    for (let turn: number = 0; turn < (cord.closed ? 2 * count : count); ++turn) {
      const point: number = first + (turn % count);
      const spot = spots.get(point);
      if (spot && last >= 0) {
        const from = spots.get(last)!;
        const apart: number = Math.sqrt([0, 1, 2].reduce((sum, axis) => sum + (spot.place[axis] - from.place[axis]) ** 2, 0));
        if (apart > length + distance)
          return refuseInfluence(LOOSE, "conflict", [second, apart - length], `at most ${length} metres between both ends`, `At second ${second} what holds points ${last - first} and ${point - first} of cord "${cord.id}" (relations ${from.statement} and ${spot.statement}) is ${apart} metres apart, and the cord between them is ${length} metres long.`, "Bring both ends together, or take a longer cord.");
      }
      if (spot) {
        last = point;
        length = 0;
      }
      length += turn % count < pieces ? lengths[start + (turn % count)] : 0;
    }
  }
  return { success: true, value: null };
}
