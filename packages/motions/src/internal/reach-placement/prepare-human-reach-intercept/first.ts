import { AutoMovieEngineMath } from "@automovie/engine";

import type { IArm } from "./IArm";
import type { ICandidate } from "./ICandidate";
import type { IReading } from "./IReading";
import { STEP } from "./STEP";
import { TOLERANCE } from "./TOLERANCE";
import { meets } from "./meets";

/**
 * A hand's first meeting between two seconds: the first grid second it meets
 * the prop at, its boundary closed by bisection.
 */
export function first(hand: IArm, lo: number, hi: number): ICandidate | undefined {
  const count: number = Math.ceil((hi - lo) / STEP);
  let previous: number = lo;
  for (let i: number = 0; i <= count; ++i) {
    const time: number = Math.min(hi, lo + i * STEP);
    const reading: IReading = hand.read(time);
    if (!meets(reading, time)) {
      previous = time;
      continue;
    }
    if (i !== 0) {
      // The boundary between the last miss and this meeting; the
      // bisection returns its missing side, a tolerance short of it.
      const closer: number =
        AutoMovieEngineMath.bracketedBisection(
          (t: number): boolean => meets(hand.read(t), t),
          time,
          previous,
          TOLERANCE,
        ) + TOLERANCE;
      if (closer < time) {
        const closed: IReading = hand.read(closer);
        if (meets(closed, closer))
          return { arm: hand, time: closer, reading: closed };
      }
    }
    return { arm: hand, time, reading };
  }
  return undefined;
}
