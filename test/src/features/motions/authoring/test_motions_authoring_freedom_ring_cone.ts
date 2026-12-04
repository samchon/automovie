import { test_motions_authoring_freedom_ring_cone as verify } from "../../../../../packages/motions/src/authoring/test_motions_authoring_freedom_ring_cone.test";

/**
 * The contact freedoms `ring`, `cone` and the slab's `bias`, read by the one
 * freedom reader every planner uses.
 *
 * Scenarios:
 *
 * 1. Ring: a hand on a steering rim of radius 0.19 m, axis +Z, centre along -Y. A
 *    hand turned 30° about the axis is held as is (the turn is free), and its
 *    contact point goes 30° round the centre (0, -0.19, 0): from (0, 0, 0) to
 *    (-0.19 sin 30°, 0.19 cos 30° - 0.19, 0) in world metres. With `arc` [-20,
 *    20] the same hand is held at 20° and the contact at 20°. A roll about the
 *    rim's tangent is free too. Only the direction to the centre is a held
 *    residual.
 * 2. Cone: a saw's line along +Z may slope 20° to 60° from the site's. A hand
 *    sloped 40° is held as is; one sloped 70° is held at 60°; one sloped 10° is
 *    pushed out to 20°, in the hand's own direction of slope. A hand exactly on
 *    the site's line is pushed 20° about the first direction across it. The
 *    turn about the line is free. The point stays at the site.
 * 3. Slab bias: the fit's axis starts at the bias, and a mirror negates it. Ring
 *    and cone mirror their directions; the arc is negated and reversed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the projected rotation and point, fit axes and mirror bounds.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public contact projections, turn and residual axes, and mirror on typed geometry.
 * @evidence contracts/development/testing.md#independent-expectations Checks the rim against the circle's sine and cosine, the cone against authored angles, and mirrors against component reflection and signed bounds.
 */
export function test_motions_authoring_freedom_ring_cone(): void {
  verify();
}
