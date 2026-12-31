import type { IFlightCase } from "./IFlightCase";
import type { IFlightSpan } from "./IFlightSpan";
import type { IFlightWay } from "./IFlightWay";
import { carryDrift } from "./carryDrift";

/**
 * Bound how far a free flight in steps is away from the one that obeys its forces.
 *
 * The flight that is meant changes its speed by the force over the mass, and its turning by the moment about the centre of mass
 * over the inertia of the attitude and the shape of that second, beside the sway that turns its axis. A shape that changes and
 * unequal inertias give no moment of their own there.
 *
 * Along a step the flight takes one mean pull `p`, and the true forces there are `a(t)`. They leave the line between both ends
 * by no more than `changes` tells. So `d(t)`, the integral of `a - p`, is known but for that. It nearly comes back to 0
 * at the end, which is why the error falls with the square of the step. The turning counts in the same way.
 *
 * The true flight begins the step beside this one, and `varies` bounds by how much the forces differ between both. `encloseDrift`
 * follows from that what they are apart, in the middle of a step too.
 *
 * The rounding of the forces that are read is counted next to their sizes, and that inside of an influence is not.
 *
 * @param ways The movements behind each other from their common begin, without a touch. The pushes between them are counted.
 * @param observe Take the bounds inside each step when the time of an event depends on them.
 * @returns The greatest error of the root at any second, as a multiple of `distance` or `angle`. Infinity where nothing is proved:
 *   without the bounds of an influence or of a shape that moves, and where the forces differ too much for any width to hold.
 */
export function boundDrift(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway" | "distance" | "angle">,
  ways: readonly IFlightWay[],
  observe?: (span: IFlightSpan) => void,
): number {
  // Under its weight alone the steps are the law itself.
  if (!given.outside || ways.length === 0) return 0;
  const none = { place: 0, turn: 0, speed: 0, turning: 0, energy: 0 };
  return carryDrift(given, ways, ways[0]!.start, none, observe)?.most ?? Infinity;
}
