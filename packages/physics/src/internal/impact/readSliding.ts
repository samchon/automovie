import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";

/**
 * Read the friction of a touch that slides. Without one of its own that at rest counts, and so it
 * does for one that is greater, because such a touch would let go and hold in turns.
 *
 * @reference Drake a09e1934c7ef (BSD-3-Clause), multibody/plant/coulomb_friction.h: two
 *   coefficients, of which that in motion is never above that at rest. There a greater one is an
 *   error; https://github.com/RobotLocomotion/drake
 */
export function readSliding(
  { friction, sliding }: Pick<AutoMoviePhysicsImpact.IResponse, "friction" | "sliding">,
): number {
  return Math.min(sliding ?? friction, friction);
}
