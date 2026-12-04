import { test_engine_kinematics_resolve_bone_rates as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_resolve_bone_rates.test";

/**
 * Differentiate one three-link rig through native forward kinematics.
 * Differentiating planar circles and translations gives the expected rates.
 *
 * Scenarios:
 *
 * 1. A quarter-turned, translated root gives v=(3-2d,-4,1) at distances d=2,5,10
 *    metres. Removing its spin leaves the common translation rate; explicit
 *    zero declarations give the constant consumer's zero bone rates.
 * 2. A 60-degree Z hinge at the middle origin leaves that pivot fixed and moves
 *    the five-metre distal offset at (-15 sin(theta),15 cos(theta),0).
 * 3. A fixed Z quarter-turn maps a middle bone's body-frame X rate to world Y.
 * 4. Missing rate, missing ancestor and unknown topology decline the analytical
 *    path; empty and ancestor-complete root demand remain valid.
 * 5. Output edits affect neither the declarations nor a subsequent rate query.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers analytical bone rates in world and body frames, declined or empty demand and output ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Calls prepareResolveAutoMovieBoneRates on an explicit three-link rig and declared root or joint derivatives, with forward positions read through native FK.
 * @evidence contracts/development/testing.md#independent-expectations Differentiating planar offsets gives the common translation plus the distance-dependent spin term. The fixed Z90 basis maps a body X rate to world Y. A missing declaration or ancestor leaves an unknown derivative.
 */
export function test_engine_kinematics_resolve_bone_rates(): void {
  verify();
}
