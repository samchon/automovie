import { test_sdk_motion_run as verify } from "../../integration/sdk/test_sdk_motion_run";

/**
 * An SDK consumer runs shipped motions through the package entries alone:
 * prepare a body, chain shipped actions and read the performance by time.
 *
 * Scenarios:
 *
 * 1. A trained performer at the origin facing +Z stands 0.5 s, walks to
 *    (0, 0, 2) and stands 0.5 s: the segments are `stand`, `walk`, `stand` in
 *    that order, and the root at the take's end lies within 0.2 m of the goal
 *    on the floor plane.
 * 2. Every pose read at 30 fps is the same in forward, reverse and shuffled
 *    order, the shipped verdict report is clean, and the real-time ratio is
 *    printed.
 * 3. A stand with a sway of -0.01 m is refused by the performance with an
 *    `AutoMovieMotionHumanRefusal` from the installed class, naming its kind,
 *    axis and fix.
 */
export function test_sdk_motion_run(): void {
  verify();
}
