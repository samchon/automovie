import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/**
 * Read the initial states supplied in `start`, if any.
 *
 * Returns `null` for `"settled"` without initial states, `start.states` for
 * `{ type: "settled", states }`, or `start` directly for a state array.
 */
export function readStartStates(
  start: AutoMoviePhysicsLooseSimulation.IProps["start"],
): readonly AutoMoviePhysicsLooseSimulation.IState[] | null {
  if (start === "settled") return null;
  return "type" in start ? start.states : start;
}
