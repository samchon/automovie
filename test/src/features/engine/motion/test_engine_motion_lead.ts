import { test_engine_motion_lead as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_lead.test";

/**
 * `AutoMovieEngineMotionLead.prepare` keeps a led root a distance of path
 * behind its holder, on the holder's own path, facing along it.
 *
 * Scenarios:
 *
 * 1. A holder walking +X at 1 m/s from film 0 to 10, a 2 m station: at 5 s the
 *    root is at x = 3 facing +X; before the holder has walked 2 m it waits at
 *    the start facing the first direction walked; after the window it holds the
 *    last station.
 * 2. A holder on a circle of radius 5 at 0.2 rad/s: the root lies on the circle 2
 *    m of arc behind (within the chord rule's step error), facing the circle's
 *    tangent there.
 * 3. A zero station rides the holder exactly (rigid handles).
 * 4. Reads are pure: a shuffled, repeated order gives the same roots.
 * 5. The outgoing segment owns a turn after a pause at the same arc length.
 */
export function test_engine_motion_lead(): void {
  verify();
}
