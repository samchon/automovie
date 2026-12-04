import { test_motions_authoring_base_route_stance as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_base_route_stance.test";

/**
 * `AutoMovieMotionHumanBase.route` measured from a stated `stance` is the walk
 * the gait law steps from that stance, whatever the act was entered in: an act
 * that stands before it walks (a helped person risen from a chair) times its
 * steps as if it had been entered standing there.
 *
 * On a trained m-average performer, the stance is a quiet stand 1.2 m from the
 * origin facing 90 degrees, and the route a 1.5 m walk from there to a frame
 * turned a further 40 degrees.
 *
 * Scenarios:
 *
 * 1. Measured from the stance, by a performer entered standing at the origin
 *    facing +Z, the route takes the seconds, steps and last footfall it takes
 *    for a performer entered in that stance with no `stance` given, to binary64
 *    rounding.
 * 2. The entry no longer matters: measured from the stance by a performer entered
 *    3 m away facing the other way, the route measures the same.
 */
export function test_motions_authoring_base_route_stance(): Promise<void> {
  return verify();
}
