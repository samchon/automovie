import type { IFlightCase } from "./IFlightCase";
import type { IFlightEstimate } from "./IFlightEstimate";
import type { IFlightSpan } from "./IFlightSpan";
import type { IFlightWay } from "./IFlightWay";
import { PROVED } from "./PROVED";
import { boundDrift } from "./boundDrift";

/**
 * Tell what the drift of a free flight leaves open.
 *
 * Refinement aims for a tenth of the tolerance. The retained path can
 * still be proved inside its full allocated share after that refinement.
 *
 * @param ways The flight.
 * @param drift As `estimateDrift` gives it, a multiple of `distance`.
 * @param observe Take the bounds inside the steps of the kept flight.
 * @returns The bound in units of the tolerance share, and an estimate only where the proof fails.
 */
export function judgeDrift(
  given: Parameters<typeof boundDrift>[0] & Pick<IFlightCase, "near" | "fineness">,
  ways: readonly IFlightWay[],
  drift: number | null,
  observe?: (span: IFlightSpan) => void,
): { readonly bound: number; readonly estimate: IFlightEstimate | null } {
  if (drift === null) {
    // Constant pull proves the centre's parabola, but the rotating
    // offset can still make the first passage ambiguous.
    if (observe && ways.length) {
      const shape = new Float64Array(15);
      given.body.read(ways[0]!.start, shape);
      if (!given.body.firm || shape[0] || shape[1] || shape[2]) {
        const apart = { place: 0, turn: 0, speed: 0, turning: 0 };
        for (const way of ways)
          observe({ way, from: way.start, to: way.end, apart });
      }
    }
    return { bound: 0, estimate: null };
  }
  const { distance, near, fineness = 1 } = given;
  const bound: number = drift * distance <= PROVED * near ? boundDrift(given, ways, observe) : Infinity;
  if (bound * distance <= PROVED * near) return { bound, estimate: null };
  return { bound, estimate: { type: "drift", left: (drift * distance) / near, fineness } };
}
