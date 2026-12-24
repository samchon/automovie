import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { boundMove } from "./boundMove";
import { findBallEntry } from "./findBallEntry";
import { placeMove } from "./placeMove";
import { readGap } from "./readGap";

/** Greatest number of poses for one proof, and for one search without it. */
const MOST: number = 65_536;

/** Seconds between two poses of a search where no proof was found. A picture lasts forty times as long. */
const STEP: number = 1 / 960;

/** Share of the slack below which a gap at the second of a closed form is rounding, so the touch is there. */
const MET: number = 1 / 1_048_576;

/**
 * Find the first touch of the body with some solids along its stored curves.
 *
 * A ball meets the even side of a solid that does not turn, or another ball, at a root of a
 * polynomial, so nothing has to be searched for. Where it comes to an edge, and for every other
 * shape, it is proven that nothing is met before. Then the second at which the gap is 0 is found
 * by halving between the last pose that is apart and the first that is not. Where no proof
 * is found, the touch is looked for pose by pose, and that is told.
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
): IFlightTouch | null {
  const { report, solids, links, distance: slack } = given;
  const moves: readonly AutoMoviePhysicsInfluencePreparing.IMove[] = [
    move,
    ...solids,
  ];
  const read = (solid: number, second: number): IFlightTouch => readGap(
    given,
    move,
    solid,
    second,
  );
  /** Come to the touch between a pose that is apart and a second at which it is not. */
  const approach = (last: IFlightTouch, until: number): IFlightTouch => {
    let [touch, inside]: [IFlightTouch, number] = [last, until];
    for (;;) {
      const middle: number = (touch.second + inside) / 2;
      if (middle <= touch.second || middle >= inside) return touch;
      const now: IFlightTouch = read(last.solid, middle);
      if (now.gap > 0) touch = now;
      else inside = middle;
    }
  };
  const search = (
    solid: number,
    from: number,
    last: number,
    why: string,
  ): IFlightTouch | null => {
    const step: number = Math.max(STEP, (last - from) / MOST);
    report.tell(
      "undecided",
      [solid, step],
      "a proof that the body meets the solid or passes it",
      `Whether the body meets solid ${solid} is not proven: ${why}. It is looked for every ${step} seconds, so a shorter touch may be missed.`,
      "Give the solid a simpler shape, or shorten the time.",
    );
    let before: IFlightTouch = read(solid, from);
    for (let count: number = 1; before.gap > 0 && before.second < last; ++count) {
      const now: IFlightTouch = read(
        solid,
        Math.min(last, from + count * step),
      );
      if (now.gap <= 0) return approach(before, now.second);
      before = now;
    }
    return before.gap > 0 ? null : before;
  };

  let first: IFlightTouch | null = null;
  const open: [solid: number, from: number][] = [];
  for (const [solid, from] of among) {
    if (from >= to) continue;
    const entry: number | null = findBallEntry(given, move, solid, from, to);
    if (entry === null) continue;
    const there: IFlightTouch | null = entry > from ? read(solid, entry) : null;
    if (!there || there.gap > MET * slack) {
      open.push([solid, entry]);
      continue;
    }
    const touch: IFlightTouch = there.gap > 0
      ? there
      : approach(read(solid, from), entry);
    if (!first || touch.second < first.second) first = touch;
  }
  // Earlier begins come first, and what a found touch lies before need not be tested.
  for (
    const from of
    [...new Set(open.map(([, second]) => second))].sort((a, b) => a - b)
  ) {
    const last: number = first ? first.second : to;
    if (from >= last) break;
    const own: readonly number[] = open.flatMap(
      ([solid, second]) => (second === from ? [solid] : []),
    );
    const proven = AutoMoviePhysicsClearanceProof.prove({
      bodies: links!,
      domain: [{ from, to: last }],
      slack,
      resolution: Float64Array.of(finest),
      until: "first",
      most: MOST,
      pairs: own.map((solid) => ({ type: "apart", a: solid + 1, b: 0, gap: 0 })),
      place: ([second], out): void => {
        for (const [link, one] of moves.entries())
          placeMove(one, second, out, 7 * link);
      },
      vary: ([low], [high], out): void => {
        for (const [link, one] of moves.entries()) {
          const [way, turn] = boundMove(one, low, high);
          out.set([way, turn, 0], 3 * link);
        }
      },
      bend: (low, high, out): void => {
        for (const [link, one] of moves.entries())
          out.set(boundMove(one, low, high).slice(2), 4 * link);
      },
    });
    const answers: AutoMoviePhysicsClearanceProof.IAnswer[] | null = proven.success
      ? [...proven.value]
      : null;
    for (const [pair, solid] of own.entries()) {
      const answer: AutoMoviePhysicsClearanceProof.IAnswer | undefined = answers?.find(
        (one) => one.pair === pair,
      );
      let touch: IFlightTouch | null;
      if (answer?.type === "clear") continue;
      if (answer?.type === "below") {
        const [span] = answer.spans;
        const begin: IFlightTouch = read(solid, span.from[0]);
        if (begin.gap > 0)
          touch = approach(begin, span.worst ? span.worst.at[0] : span.to[0]);
        else {
          // The proof admits a depth of its slack, so the touch lies a little before.
          const earlier: IFlightTouch = read(solid, from);
          touch = earlier.gap > 0 ? approach(earlier, span.from[0]) : earlier;
        }
      } else touch =
        search(solid, from, last, answer?.reason ?? (proven.success ? "the poses were used up" : proven.errors[0].reason));
      if (touch && (!first || touch.second < first.second)) first = touch;
    }
  }
  return first;
}
