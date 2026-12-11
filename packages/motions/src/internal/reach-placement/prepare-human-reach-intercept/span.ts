import type { IAutoMovieErrorRange, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import type { IArm } from "./IArm";
import type { IFlight } from "./IFlight";
import { STEP } from "./STEP";
import { meets } from "./meets";

/**
 * The seconds of the flight at which some hand could meet the prop, on the
 * bracketing grid; none when no second can.
 */
export function span(
  flight: IFlight,
  arms: readonly IArm[],
): IAutoMovieResult<IAutoMovieErrorRange | null, IAutoMovieMotionError, null> {
  let opening: number | null = null;
  let closing: number | null = null;
  const count: number = Math.ceil((flight.end - flight.start) / STEP);
  for (let i: number = 0; i <= count; ++i) {
    const t: number = Math.min(flight.end, flight.start + i * STEP);
    for (const hand of arms) {
      const sample: ReturnType<IArm["read"]> = hand.read(t);
      if (!sample.success) return sample;
      if (meets(sample.value, t)) {
        if (opening === null) opening = t;
        closing = t;
        break;
      }
    }
  }
  return { success: true, value: opening === null
    ? null
    : { kind: "range", minimum: opening, maximum: closing, unit: "s" } };
}
