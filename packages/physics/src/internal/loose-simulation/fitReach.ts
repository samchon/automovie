import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { SETTLED } from "./SETTLED";
import { leavesOf } from "./leavesOf";
import { readEnd } from "./readEnd";
import { readTies } from "./readTies";

/**
 * Give a firm cord that is pulled longer than it is the length that it needs there.
 *
 * What leads does not answer, so no place of the cord between two such holders keeps its
 * length. It is made longer evenly between both, by so much that it could still sag by the
 * tolerance: a line without any slack has no movement across itself.
 *
 * It compares each two neighbouring points of a cord that something led holds in all
 * directions with the length between them. Nothing reaches over a cut.
 *
 * @param seconds The seconds at which it has to reach.
 * @returns Metres of each piece without a pull, the same list when all reach.
 */
export function fitReach(
  one: ILooseCase,
  { system, weave: { chains: { befores, behinds } } }: ILooseSpan,
  { places, rigids: states, lengths }: Pick<ILooseState, "places" | "rigids" | "lengths">,
  seconds: readonly number[],
): Float64Array {
  const { cords, pieces, ties, holds, distance, report } = one;
  let out: Float64Array = lengths;
  function isLed(end: ILooseEnd): boolean {
    return leavesOf(end).every(({ mover }) => mover >= 0);
  }
  for (const second of seconds) {
    const tied: Float64Array = places.slice();
    readTies(one, second, "left", tied, null);
    const spots: Map<number, { readonly place: readonly number[]; readonly statement: number }> = new Map();
    for (const { point } of ties)
      spots.set(point, { place: [...tied.subarray(3 * point, 3 * point + 3)], statement: -1 });
    for (const [hold, { statement, a, b, directions }] of holds.entries()) {
      if (system.holds[hold] < 0 || directions.length !== 9) continue;
      const [loose, firm] = isLed(a) ? [b, a] : [a, b];
      if (!isLed(firm) || loose.points.length !== 1 || loose.site?.offset)
        continue;
      spots.set(loose.points[0], {
        place: readEnd(one, firm, tied, states, second).place,
        statement,
      });
    }
    for (const { cord, first, start, pieces: count } of cords) {
      if (cord.stretch !== null) continue;
      let last: number = -1;
      let leg: number[] = [];
      function meet(point: number): void {
        const spot = spots.get(point);
        if (spot && last >= 0 && last !== point) {
          const from = spots.get(last)!;
          const apart: number = Math.sqrt(
            [0, 1, 2].reduce(
              (sum, axis) => sum + (spot.place[axis] - from.place[axis]) ** 2,
              0,
            ),
          );
          const length: number = leg.reduce(
            (sum, piece) => sum + lengths[piece],
            0,
          );
          if (apart > length + SETTLED * distance) {
            // A shallow arc over `L` that sags by `d` is `8 d² / 3 L` longer than its chord.
            const needed: number = apart +
              (8 *
              distance *
              distance) / (3 *
              apart);
            if (out === lengths) out = lengths.slice();
            for (const piece of leg)
              out[piece] =
              Math.max(out[piece], (lengths[piece] * needed) / length);
          }
          if (
            apart > length + distance &&
            report.once(`reach/${first}/${last}/${point}`)
          )
            report.tell("conflict", [second, apart - length], `at most ${length} metres between both ends`, `At second ${second} what holds points ${last - first} and ${point - first} of cord "${cord.id}" (relations ${from.statement} and ${spot.statement}) is ${apart} metres apart, and the cord between them is ${length} metres long. It is drawn as long as it needs to be there.`, "Bring both ends together, or take a longer cord.");
        }
        if (spot) {
          last = point;
          leg = [];
        }
      }
      const all: readonly number[] = Array.from(
        { length: count },
        (_, piece) => start + piece,
      );
      const begins: readonly number[] = all.filter(
        (piece) => befores[piece] < 0,
      );
      // A ring has no begin, so it is followed twice around from any piece.
      for (const begin of begins.length > 0 ? begins : all.slice(0, 1)) {
        last = -1;
        leg = [];
        for (
          let piece: number = begin, turn: number = 0;
          piece >= 0 && turn < 2 * count;
          piece = behinds[piece], ++turn
        ) {
          meet(pieces[2 * piece]);
          leg.push(piece);
          if (behinds[piece] < 0) meet(pieces[2 * piece + 1]);
        }
      }
    }
  }
  return out;
}
