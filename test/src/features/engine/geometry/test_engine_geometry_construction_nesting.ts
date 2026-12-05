import { test_engine_geometry_construction_nesting as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_nesting.test";

/**
 * A construction nested to depth three realizes the same solid however its
 * joins are grouped: a beam, a post, a finger and a nail merged one onto the
 * next from the root or from the tip.
 *
 * Scenarios:
 *
 * 1. `merge(merge(merge(beam, post), finger), nail)` and `merge(beam, merge(post,
 *    merge(finger, nail)))` record no diagnostic, and every skin vertex of
 *    each, located by its owner coordinates on the other's surface of the same
 *    name, lands on its own position within 3e-11 (1e-9 of the beam's radius).
 * 2. The right-grouped assembly at 1.001 times the size does not read as the
 *    left-grouped one, so the agreement above is not vacuous.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names equivalent merge trees, bidirectional surface agreement and the scaled negative control.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes left- and right-grouped assemblies and evaluates each side's owned vertices on the corresponding surface of the other.
 * @evidence contracts/development/testing.md#independent-expectations The two join trees describe the same beam, post, finger and nail at the same scale. Every sampled point must agree in the owner's chart. Scaling one tree by 1.001 breaks that correspondence.
 */
export function test_engine_geometry_construction_nesting(): void {
  verify();
}
