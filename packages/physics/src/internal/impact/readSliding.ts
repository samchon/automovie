import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";

/**
 * Read the friction of a touch that slides. Without one of its own that at rest counts, and so it
 * does for one that is greater, because such a touch would let go and hold in turns.
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake): two Coulomb friction
 *   coefficients with kinetic friction bounded by static friction
 */
export function readSliding(
  { friction, sliding }: Pick<AutoMoviePhysicsImpact.IResponse, "friction" | "sliding">,
): number {
  return Math.min(sliding ?? friction, friction);
}
