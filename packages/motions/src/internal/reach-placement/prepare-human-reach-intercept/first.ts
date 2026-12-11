import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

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
export function first(hand: IArm, lo: number, hi: number): IAutoMovieResult<ICandidate | undefined, IAutoMovieMotionError, null> {
  const count: number = Math.ceil((hi - lo) / STEP);
  let previous: number = lo;
  for (let i: number = 0; i <= count; ++i) {
    const time: number = Math.min(hi, lo + i * STEP);
    const result: ReturnType<IArm["read"]> = hand.read(time);
    if (!result.success) return result;
    const reading: IReading = result.value;
    if (!meets(reading, time)) {
      previous = time;
      continue;
    }
    if (i !== 0) {
      // The boundary between the last miss and this meeting; the
      // bisection returns its missing side, a tolerance short of it.
      let refused: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined;
      const closer: number =
        AutoMovieEngineMath.bracketedBisection(
          (t: number): boolean => {
            if (refused !== undefined) return false;
            const sample: ReturnType<IArm["read"]> = hand.read(t);
            if (!sample.success) {
              refused = sample;
              return false;
            }
            return meets(sample.value, t);
          },
          time,
          previous,
          TOLERANCE,
        ) + TOLERANCE;
      if (refused !== undefined) return refused;
      if (closer < time) {
        const closed: ReturnType<IArm["read"]> = hand.read(closer);
        if (!closed.success) return closed;
        if (meets(closed.value, closer))
          return { ...closed, value: { arm: hand, time: closer, reading: closed.value } };
      }
    }
    return { ...result, value: { arm: hand, time, reading } };
  }
  return { success: true, value: undefined };
}
