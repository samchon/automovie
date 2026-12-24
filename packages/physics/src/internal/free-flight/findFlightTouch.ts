import type { IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { boundMove } from "./boundMove";
import { placeMove } from "./placeMove";
import { readGap } from "./readGap";

/** Greatest number of poses for one proof. */
const MOST: number = 65_536;

/**
 * Find the first touch of the body with some solids along its stored curves.
 *
 * It is proven that nothing is met before. Then the second at which the gap is 0 is found
 * by halving between the last pose that is apart and the first that is not.
 *
 * @param among Numbers of the solids with the second from which each is tested.
 * @param to Last second.
 * @param finest Width of time below which no breach is refined.
 */
export function findFlightTouch(
  given: IFlightCase,
  move: AutoMoviePhysicsInfluencePreparing.IMove,
  among: readonly (readonly [solid: number, from: number])[],
  to: number,
  finest: number,
): IAutoMovieStagingResult<IFlightTouch | null> {
  const { solids, links, distance: slack } = given;
  const moves: readonly AutoMoviePhysicsInfluencePreparing.IMove[] = [move, ...solids];
  let first: IFlightTouch | null = null;
  // Earlier begins come first, and what a found touch lies before need not be tested.
  for (const from of [...new Set(among.map(([, second]) => second))].sort((a, b) => a - b)) {
    const last: number = first ? first.second : to;
    if (from >= last) break;
    const own: readonly number[] = among.flatMap(([solid, second]) => (second === from ? [solid] : []));
    const proven = AutoMoviePhysicsClearanceProof.prove({
      bodies: links!, domain: [{ from, to: last }], slack, resolution: Float64Array.of(finest), until: "first", most: MOST,
      pairs: own.map((solid) => ({ type: "apart", a: solid + 1, b: 0, gap: 0 })),
      place: ([second], out): void => {
        for (const [link, one] of moves.entries()) placeMove(one, second, out, 7 * link);
      },
      vary: ([low], [high], out): void => {
        for (const [link, one] of moves.entries()) {
          const [way, turn] = boundMove(one, low, high);
          out.set([way, turn, 0], 3 * link);
        }
      },
      bend: (low, high, out): void => {
        for (const [link, one] of moves.entries()) out.set(boundMove(one, low, high).slice(2), 4 * link);
      },
    });
    if (!proven.success) return proven;
    for (const { type, spans, reason, pair } of proven.value) {
      if (type === "clear") continue;
      if (type !== "below")
        return refuseInfluence("AutoMoviePhysicsFlight.fly", "undecided", own[pair], "a proof that the body meets the solid or passes it",
          `Whether the body meets solid ${own[pair]} is not known: ${reason ?? "the poses were used up"}.`, "Give the solid a simpler shape, or shorten the time.");
      const [span] = spans;
      let [apart, inside]: [number, number] = [span.from[0], span.worst ? span.worst.at[0] : span.to[0]];
      let begin = readGap(given, move, own[pair], apart);
      if (!begin.success) return begin;
      if (begin.value.gap <= 0) {
        // The proof admits a depth of its slack, so the touch lies a little before.
        [apart, inside] = [from, apart];
        begin = readGap(given, move, own[pair], apart);
        if (!begin.success) return begin;
      }
      let touch: IFlightTouch = begin.value;
      if (touch.gap > 0)
        for (;;) {
          const middle: number = (apart + inside) / 2;
          if (middle <= apart || middle >= inside) break;
          const gap = readGap(given, move, own[pair], middle);
          if (!gap.success) return gap;
          if (gap.value.gap > 0) {
            apart = middle;
            touch = gap.value;
          } else inside = middle;
        }
      if (!first || touch.second < first.second) first = touch;
    }
  }
  return { success: true, value: first };
}
