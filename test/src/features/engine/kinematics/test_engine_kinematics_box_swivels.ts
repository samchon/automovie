import { test_engine_kinematics_box_swivels as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_box_swivels.test";

/**
 * A chain root turned about a fixed axis by the swivel reads its joint limits
 * as sinusoids of the swivel (Tolani, Goswami and Badler 2000):
 * `boxExcludedSwivels` tests whether a swivel interval is refused in both Euler
 * charts, `hingedSwivelFeasible` returns the complement arcs,
 * `immobileAxisSwivels` the swivels where an immobile axis reads neutral, and
 * `boxLeastSwivels` the least-violation candidates.
 *
 * Fixture: the default basis (flexion x, abduction z, twist y); the rotation by
 * swivel s is s degrees about the twist axis, so the principal chart reads (0,
 * 0, +-s) and the alternate chart flexion 180.
 *
 * Scenarios:
 *
 * 1. Flexion and abduction within 10 and twist within 30: the alternate chart is
 *    refused throughout (flexion 180), the principal past twist 30, so [60,
 *    120] is refused and [-10, 10] is not; the feasible swivels are one arc
 *    from 330 to 390 within 0.05 (the tolerance margin).
 * 2. The same with an immobile twist (null): the neutral swivels are 0 and 180.
 * 3. No constraint: nothing refused, every swivel feasible, no immobile or least
 *    analysis (null).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers two-chart rejection, feasible arcs, immobile neutral points and an unconstrained swivel.
 * @evidence contracts/development/testing.md#behavioral-verification Calls all four box swivel operations on one fixed hinge basis with limited, immobile and absent constraints.
 * @evidence contracts/development/testing.md#independent-expectations Rotation in the fixture is solely about the twist axis, so the principal chart exceeds its 30-degree bound outside the expected arc. The alternate chart has flexion 180. An immobile axis reads neutral at the two half-turn-separated roots.
 */
export function test_engine_kinematics_box_swivels(): void {
  verify();
}
