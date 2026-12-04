import { test_motions_compose_swivel_knots as verify } from "../../../../../packages/motions/src/internal/limb-swivel/test_motions_compose_swivel_knots.test";

/**
 * `trajectoryLimbSwivelKnots` trajectories a limb's elbow swivel between the knots its
 * fits were solved at: `rates` lays the minimum-jerk path (Flash and Hogan
 * 1985) through each run of consecutive knots on one branch, at rest at the
 * run's ends, the swivel unwrapped step by step the short way and the forearm
 * twist a second coordinate only where every knot of the run gives one;
 * `between` reads a second between two knots on that path's quintic, keeps the
 * earlier seed where the branch changes, and takes the later one for a limb
 * whose goal begins inside the interval.
 *
 * Scenarios:
 *
 * 1. Knots at 0, 1 and 2 s with swivels 170, −170 and −150 on branch 0: unwrapped
 *    to 170, 190 and 210, at rest at both ends.
 * 2. A twist given at every knot is a second coordinate; one missing at a knot
 *    leaves the swivel alone.
 * 3. A branch change at the third knot ends the run: the second knot rests.
 * 4. Between two knots of a run at rest at both, the middle is the average.
 * 5. Before a branch change, keep the earlier seed. At the later knot, return its
 *    fitted branch or absence. A goal starting inside uses the later seed.
 * 6. A midpoint covered by both feasible arcs retains the earlier arc in its own
 *    winding. Excluding the midpoint from either arc drops the arc.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names short-angle unwrap, optional twist, branch breaks, rest endpoints, limb appearance and the shared feasible arc.
 * @evidence contracts/development/testing.md#behavioral-verification Calls trajectoryLimbSwivelKnots rates and between on typed knot records and synthetic branches, and examines angles, velocities, seeds and feasible arcs.
 * @evidence contracts/development/testing.md#independent-expectations Unwrapping 170, -170 and -150 on one branch yields 170, 190 and 210. The symmetric rest-to-rest interval reaches 40 at midpoint, and 180 retains the earlier arc only if both authored intervals contain it.
 */
export function test_motions_compose_swivel_knots(): void {
  verify();
}
